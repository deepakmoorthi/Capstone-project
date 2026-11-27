/**
 * =============================================================================
 * STANDARD ESP32 + 3.5" RPi TOUCH DISPLAY (480x320 ILI9486)
 * Autonomous Passenger-Assistance Robot — Navigation Manager (Test Build)
 * =============================================================================
 * Completely isolated from the LilyGO ESP32-S3 build.
 *
 * Features Included:
 *   1. 480x320 Landscape Touchscreen GUI (START / FOLLOW-ME / E-STOP)
 *   2. Partial screen updates (fast & flicker-free at 20 MHz SPI)
 *   3. BLE iBeacon RSSI Scanning + 1D Kalman Filter
 *   4. A* Accessible Shortest-Path Planner
 *   5. STM32 UART2 Full-Duplex Bridge (GPIO16=RX2, GPIO17=TX2)
 *   6. Phone AI Vision Integration (Wheelchair 60% Speed Adapt, Follow-Me, QR)
 *   7. Indoor SLAM-Lite (24x24 Occupancy Grid) + MQTT Telemetry
 *   8. DFPlayer Mini Voice (GPIO25=RX1, GPIO26=TX1) + Multilingual Phone TTS
 * =============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <NimBLEDevice.h>
#include <ArduinoJson.h>
#include <TFT_eSPI.h>
#include <PubSubClient.h>

// ======================== CONFIGURATION ======================================
#define WIFI_SSID       "RobotPhoneAP"
#define WIFI_PASS       "robot2023"
#define PHONE_AI_URL    "http://192.168.43.1:5000"
#define MQTT_BROKER     "broker.hivemq.com"
#define MQTT_PORT       1883
#define MQTT_TOPIC      "railbot/telemetry"
#define MQTT_SLAM_TOPIC "railbot/slam"

// UART2 -> STM32 Nucleo (3.3V direct)
#define STM32_UART_RX   16
#define STM32_UART_TX   17
#define STM32_BAUD      115200

// UART1 -> DFPlayer Mini
#define DFPLAYER_RX     25
#define DFPLAYER_TX     26
#define DFPLAYER_BAUD   9600

// Physical Backup Buttons (ESP32 pins with internal pull-up)
#define BTN_LEFT        32  // Toggle Follow-Me
#define BTN_RIGHT       33  // Start Journey

// Speed Parameters (0-999 PWM sent to STM32)
#define SPEED_NORMAL    550
#define SPEED_ADAPTED   330  // 40% reduction for Wheelchair / Elderly detection
#define SPEED_STOP      0

// ======================== STATION GRAPH ======================================
#define MAX_NODES 8
#define MAX_EDGES 10

struct StationNode { const char* id; float x, y; const char* label; };
struct StationEdge { uint8_t from, to; float dist_m; bool accessible; };

const StationNode NODES[MAX_NODES] = {
  {"ENTRANCE",     0.0f,  0.0f,  "Station Entrance"},
  {"MAIN_HALL",   10.5f,  5.0f,  "Main Concourse"},
  {"TICKET_CTR",  10.5f, 15.0f,  "Ticket Counter"},
  {"ELEVATOR",    22.0f,  5.0f,  "Elevator Lobby"},
  {"RAMP_TOP",    22.0f, 15.0f,  "Overbridge Ramp"},
  {"PLATFORM_5",  35.0f, 15.0f,  "Platform 5"},
  {"COACH_S3",    42.0f, 15.0f,  "Coach S3 Stop"},
  {"RESTROOM",    10.5f, -5.0f,  "Restrooms"},
};

const StationEdge EDGES[MAX_EDGES] = {
  {0, 1, 12.0f, true}, {1, 2, 10.5f, true}, {1, 3, 12.0f, true},
  {1, 7,  5.5f, true}, {3, 4, 10.5f, true}, {4, 5, 14.0f, true},
  {5, 6,  8.0f, true}, {1, 0, 12.0f, true}, {3, 1, 12.0f, true},
  {6, 5,  8.0f, true},
};

// ======================== KALMAN & BEACONS ===================================
struct KalmanFilter {
  float estimate = -70.0f, error_cov = 1.0f, Q = 0.5f, R = 5.0f;
  float update(float m) {
    float kg = error_cov / (error_cov + R);
    estimate = estimate + kg * (m - estimate);
    error_cov = (1.0f - kg) * error_cov + Q;
    return estimate;
  }
};

struct BeaconInfo {
  const char* name; uint8_t minor, node_idx;
  KalmanFilter kalman; float last_rssi; unsigned long last_seen_ms;
};

BeaconInfo BEACONS[3] = {
  {"RailBot-Beacon-B01", 1, 0, {}, -100.0f, 0},
  {"RailBot-Beacon-B02", 2, 3, {}, -100.0f, 0},
  {"RailBot-Beacon-B03", 3, 5, {}, -100.0f, 0},
};
uint8_t current_zone_idx = 0;

// ======================== GLOBAL OBJECTS =====================================
TFT_eSPI tft = TFT_eSPI();
HardwareSerial stm32Serial(2);
HardwareSerial dfSerial(1);
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

struct RobotState {
  float frontDist_cm = 400.0f, backDist_cm = 400.0f;
  float leftDist_cm = 400.0f, rightDist_cm = 400.0f;
  float yawAngle_deg = 0.0f, lugWeight_g = 0.0f;
  uint8_t emergencyStop = 0;
  int16_t leftPWM = 0, rightPWM = 0;
  String state = "IDLE";
  uint8_t planned_path[MAX_NODES];
  uint8_t path_len = 0, path_step = 0;
  bool wheelchairMode = false;
  int16_t activeSpeedPWM = SPEED_NORMAL;
  bool followMeActive = false;
  int16_t followLM = 0, followRM = 0;
  String activeLang = "en";
  String lastTicketPNR = "";
  float slamPoseX = 12.0f, slamPoseY = 12.0f;
};
RobotState robot;

String selectedTrain = "12626";
String selectedCoach = "S3";
uint8_t currentNodeIdx = 0;

enum NavState { STATE_IDLE, STATE_LOAD, STATE_PLAN, STATE_NAVIGATE, STATE_ARRIVE, STATE_RETURN, STATE_FOLLOW_ME, STATE_ESTOP };
NavState navState = STATE_IDLE;

// ======================== SLAM-LITE (24x24 GRID) =============================
#define SLAM_SIZE 24
uint8_t slamGrid[SLAM_SIZE][SLAM_SIZE];

void initSlamGrid() {
  memset(slamGrid, 0, sizeof(slamGrid));
  slamGrid[12][12] = 1;
}

void markSlamRay(float rx, float ry, float ang, float distCm) {
  float cells = min(distCm / 50.0f, 8.0f);
  for (int s = 0; s < (int)cells; s++) {
    int gx = round(rx + cos(ang) * s), gy = round(ry + sin(ang) * s);
    if (gx >= 0 && gx < SLAM_SIZE && gy >= 0 && gy < SLAM_SIZE) slamGrid[gy][gx] = 1;
  }
  if (distCm < 350.0f) {
    int ox = round(rx + cos(ang) * cells), oy = round(ry + sin(ang) * cells);
    if (ox >= 0 && ox < SLAM_SIZE && oy >= 0 && oy < SLAM_SIZE) slamGrid[oy][ox] = 2;
  }
}

void updateSlamGrid() {
  float yawRad = robot.yawAngle_deg * DEG_TO_RAD;
  float avgSpd = (robot.leftPWM + robot.rightPWM) / 2.0f;
  if (fabs(avgSpd) > 50.0f) {
    float step = (avgSpd / (float)SPEED_NORMAL) * 0.08f;
    robot.slamPoseX = constrain(robot.slamPoseX + cos(yawRad) * step, 1.0f, (float)(SLAM_SIZE - 2));
    robot.slamPoseY = constrain(robot.slamPoseY + sin(yawRad) * step, 1.0f, (float)(SLAM_SIZE - 2));
  }
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad, robot.frontDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad - HALF_PI, robot.leftDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad + HALF_PI, robot.rightDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad + PI, robot.backDist_cm);
}

// ======================== STM32 UART BRIDGE ==================================
void sendMotorCommand(int16_t leftPWM, int16_t rightPWM) {
  StaticJsonDocument<64> doc;
  doc["lm"] = leftPWM; doc["rm"] = rightPWM;
  String cmd; serializeJson(doc, cmd); cmd += "\n";
  stm32Serial.print(cmd);
  robot.leftPWM = leftPWM; robot.rightPWM = rightPWM;
}

void haltMotors() { sendMotorCommand(0, 0); }

String stm32RxBuf = "";
unsigned long lastSTM32RxMs = 0;

void readSTM32() {
  while (stm32Serial.available()) {
    char c = stm32Serial.read();
    if (c == '\n') {
      stm32RxBuf.trim();
      if (stm32RxBuf.startsWith("{") && stm32RxBuf.endsWith("}")) {
        StaticJsonDocument<256> doc;
        if (!deserializeJson(doc, stm32RxBuf)) {
          robot.frontDist_cm  = doc["f"] | 400.0f;
          robot.backDist_cm   = doc["b"] | 400.0f;
          robot.leftDist_cm   = doc["l"] | 400.0f;
          robot.rightDist_cm  = doc["r"] | 400.0f;
          robot.yawAngle_deg  = doc["yaw"] | 0.0f;
          robot.lugWeight_g   = doc["wt"] | 0.0f;
          robot.emergencyStop = doc["es"] | 0;
          lastSTM32RxMs = millis();
        }
      }
      stm32RxBuf = "";
    } else {
      stm32RxBuf += c;
    }
  }
  if (millis() - lastSTM32RxMs > 500 && lastSTM32RxMs > 0) haltMotors();
}

// ======================== 480x320 LANDSCAPE TOUCH UI =========================
void drawStaticLayout() {
  tft.fillScreen(TFT_BLACK);
  // Top Header (Pink-Magenta accent)
  tft.fillRect(0, 0, 480, 42, 0xEC1D);
  tft.setTextColor(TFT_WHITE, 0xEC1D);
  tft.setTextSize(2);
  tft.setCursor(14, 13);
  tft.print("IRCTC RAILBOT  |  ESP32 3.5\"");

  // Left Card: Journey & AI Info
  tft.drawRoundRect(10, 52, 225, 168, 8, TFT_CYAN);
  // Right Card: Live Sensors
  tft.drawRoundRect(245, 52, 225, 168, 8, TFT_PURPLE);

  // Touch Buttons at Bottom
  tft.fillRoundRect(10,  232, 145, 75, 10, TFT_DARKGREEN);
  tft.drawRoundRect(10,  232, 145, 75, 10, TFT_WHITE);
  tft.setTextColor(TFT_WHITE, TFT_DARKGREEN); tft.setTextSize(2);
  tft.setCursor(32, 261); tft.print("START");

  tft.fillRoundRect(167, 232, 146, 75, 10, TFT_PURPLE);
  tft.drawRoundRect(167, 232, 146, 75, 10, TFT_WHITE);
  tft.setTextColor(TFT_WHITE, TFT_PURPLE);
  tft.setCursor(184, 261); tft.print("FOLLOW-ME");

  tft.fillRoundRect(325, 232, 145, 75, 10, TFT_RED);
  tft.drawRoundRect(325, 232, 145, 75, 10, TFT_WHITE);
  tft.setTextColor(TFT_WHITE, TFT_RED);
  tft.setCursor(356, 261); tft.print("E-STOP");
}

void updateDynamicCards() {
  // Partial redraw inside left card (no full-screen flicker!)
  tft.fillRect(16, 58, 212, 156, TFT_BLACK);
  tft.setTextSize(2);
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setCursor(20, 64); tft.print("Train: " + selectedTrain + " " + selectedCoach);

  tft.setTextColor(TFT_GREEN, TFT_BLACK);
  tft.setCursor(20, 92); tft.print("State: " + robot.state);

  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(20, 120); tft.print("Zone: " + String(NODES[current_zone_idx].id).substring(0, 10));

  tft.setTextColor(robot.wheelchairMode ? TFT_MAGENTA : TFT_CYAN, TFT_BLACK);
  tft.setCursor(20, 150);
  tft.print(robot.wheelchairMode ? "WC ADAPT: 60%" : "Speed: 100%");

  tft.setTextColor(TFT_LIGHTGREY, TFT_BLACK);
  tft.setCursor(20, 180); tft.printf("PWM: %d / %d", robot.leftPWM, robot.rightPWM);

  // Partial redraw inside right card
  tft.fillRect(251, 58, 212, 156, TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(256, 64);  tft.printf("Front: %3d cm", (int)robot.frontDist_cm);
  tft.setCursor(256, 92);  tft.printf("L:%3d  R:%3d", (int)robot.leftDist_cm, (int)robot.rightDist_cm);
  tft.setCursor(256, 120); tft.printf("Back : %3d cm", (int)robot.backDist_cm);
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setCursor(256, 150); tft.printf("Wt: %.1f kg", robot.lugWeight_g / 1000.0f);
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.setCursor(256, 180); tft.printf("Yaw: %.0f deg", robot.yawAngle_deg);
}

// ======================== PHONE AI & TTS CLIENT ==============================
void triggerPhoneTTS(const String& eventName) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(500);
  http.begin(String(PHONE_AI_URL) + "/tts");
  http.addHeader("Content-Type", "application/json");
  StaticJsonDocument<192> doc;
  doc["event"] = eventName; doc["lang"] = robot.activeLang;
  doc["train"] = selectedTrain; doc["coach"] = selectedCoach;
  String body; serializeJson(doc, body);
  http.POST(body); http.end();
}

void pollPhoneAIVision() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(450);
  http.begin(String(PHONE_AI_URL) + "/detect");
  if (http.GET() == HTTP_CODE_OK) {
    StaticJsonDocument<1536> doc;
    if (!deserializeJson(doc, http.getString())) {
      robot.wheelchairMode = (doc["wheelchair_detected"] | false) || (doc["elderly_detected"] | false);
      robot.activeSpeedPWM = robot.wheelchairMode ? SPEED_ADAPTED : SPEED_NORMAL;
      JsonObject fm = doc["follow_me"];
      if (!fm.isNull()) {
        robot.followLM = fm["target_lm"] | 0;
        robot.followRM = fm["target_rm"] | 0;
      }
      JsonObject ticket = doc["last_ticket"];
      if (!ticket.isNull()) {
        String pnr = ticket["pnr"] | "";
        if (pnr.length() > 0 && pnr != robot.lastTicketPNR) {
          robot.lastTicketPNR = pnr;
          selectedTrain = String((const char*)(ticket["train_no"] | "12626"));
          selectedCoach = String((const char*)(ticket["coach"] | "S3"));
          triggerPhoneTTS("ticket_scanned");
        }
      }
    }
  }
  http.end();
}

// ======================== BLE & A* ===========================================
class ScanCallbacks : public NimBLEScanCallbacks {
  void onResult(const NimBLEAdvertisedDevice* device) override {
    if (!device->haveName()) return;
    std::string name = device->getName();
    for (int i = 0; i < 3; i++) {
      if (name == BEACONS[i].name) {
        BEACONS[i].last_rssi = BEACONS[i].kalman.update((float)device->getRSSI());
        BEACONS[i].last_seen_ms = millis();
        break;
      }
    }
  }
};
ScanCallbacks bleCallbacks;

void updateCurrentZone() {
  unsigned long now = millis();
  int best = 0; float bestRSSI = -999.0f;
  for (int i = 0; i < 3; i++) {
    if ((now - BEACONS[i].last_seen_ms) < 10000 && BEACONS[i].last_rssi > bestRSSI) {
      bestRSSI = BEACONS[i].last_rssi; best = i;
    }
  }
  current_zone_idx = BEACONS[best].node_idx;
}

float nodeDistance(uint8_t a, uint8_t b) {
  return sqrt(sq(NODES[a].x - NODES[b].x) + sq(NODES[a].y - NODES[b].y));
}

bool findPath(uint8_t start_idx, uint8_t goal_idx, uint8_t* out_path, uint8_t& out_len) {
  float g[MAX_NODES], f[MAX_NODES]; uint8_t parent[MAX_NODES];
  bool open[MAX_NODES] = {}, closed[MAX_NODES] = {};
  for (int i = 0; i < MAX_NODES; i++) { g[i] = 1e9; f[i] = 1e9; parent[i] = 255; }
  g[start_idx] = 0; f[start_idx] = nodeDistance(start_idx, goal_idx); open[start_idx] = true;
  for (int iter = 0; iter < 100; iter++) {
    uint8_t cur = 255; float low = 1e9;
    for (int i = 0; i < MAX_NODES; i++) if (open[i] && f[i] < low) { low = f[i]; cur = i; }
    if (cur == 255) break;
    if (cur == goal_idx) {
      uint8_t tmp[MAX_NODES]; uint8_t n = 0;
      for (uint8_t c = cur; c != 255 && n < MAX_NODES; c = parent[c], n++) tmp[n] = c;
      out_len = n;
      for (int i = 0; i < n; i++) out_path[i] = tmp[n - 1 - i];
      return true;
    }
    open[cur] = false; closed[cur] = true;
    for (int e = 0; e < MAX_EDGES; e++) {
      if (EDGES[e].from != cur && EDGES[e].to != cur) continue;
      uint8_t nbr = (EDGES[e].from == cur) ? EDGES[e].to : EDGES[e].from;
      if (closed[nbr]) continue;
      float tg = g[cur] + EDGES[e].dist_m;
      if (tg < g[nbr]) { parent[nbr] = cur; g[nbr] = tg; f[nbr] = tg + nodeDistance(nbr, goal_idx); open[nbr] = true; }
    }
  }
  return false;
}

// ======================== MQTT ===============================================
void publishTelemetry() {
  if (!mqttClient.connected()) return;
  StaticJsonDocument<384> doc;
  doc["f"] = robot.frontDist_cm; doc["b"] = robot.backDist_cm;
  doc["l"] = robot.leftDist_cm;  doc["r"] = robot.rightDist_cm;
  doc["yaw"] = robot.yawAngle_deg; doc["wt"] = robot.lugWeight_g;
  doc["es"] = robot.emergencyStop; doc["zone"] = NODES[current_zone_idx].id;
  doc["state"] = robot.state; doc["wc"] = robot.wheelchairMode ? 1 : 0;
  doc["fm"] = robot.followMeActive ? 1 : 0; doc["pwm"] = robot.activeSpeedPWM;
  String out; serializeJson(doc, out);
  mqttClient.publish(MQTT_TOPIC, out.c_str());
}

// ======================== ACTIONS ============================================
void startJourneyAction() {
  navState = STATE_PLAN; robot.state = "PLAN";
  uint8_t path[MAX_NODES]; uint8_t plen = 0;
  if (findPath(currentNodeIdx, 6, path, plen) && plen > 0) {
    for (int i = 0; i < plen; i++) robot.planned_path[i] = path[i];
    robot.path_len = plen; robot.path_step = 1;
    navState = STATE_NAVIGATE; robot.state = "NAVIGATE";
    triggerPhoneTTS("welcome");
  } else {
    navState = STATE_IDLE; robot.state = "IDLE";
  }
}

void toggleFollowMeAction() {
  robot.followMeActive = !robot.followMeActive;
  if (robot.followMeActive) {
    navState = STATE_FOLLOW_ME; robot.state = "FOLLOW_ME";
    triggerPhoneTTS("follow_me_on");
  } else {
    haltMotors(); navState = STATE_IDLE; robot.state = "IDLE";
  }
}

void triggerEStopAction() {
  haltMotors();
  robot.followMeActive = false;
  navState = STATE_ESTOP; robot.state = "ESTOP";
  triggerPhoneTTS("obstacle");
}

// ======================== SETUP & LOOP =======================================
unsigned long lastDisplayUpdate = 0, lastAiPoll = 0, lastSlamUpdate = 0, lastMqttPub = 0;

void setup() {
  Serial.begin(115200);
  tft.init();
  tft.setRotation(1);  // Landscape 480x320
  uint16_t calData[5] = { 300, 3600, 300, 3600, 7 };
  tft.setTouch(calData);
  drawStaticLayout();

  pinMode(BTN_LEFT,  INPUT_PULLUP);
  pinMode(BTN_RIGHT, INPUT_PULLUP);

  stm32Serial.begin(STM32_BAUD, SERIAL_8N1, STM32_UART_RX, STM32_UART_TX);
  dfSerial.begin(DFPLAYER_BAUD, SERIAL_8N1, DFPLAYER_RX, DFPLAYER_TX);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  int wt = 0;
  while (WiFi.status() != WL_CONNECTED && wt++ < 15) { delay(400); Serial.print("."); }
  if (WiFi.status() == WL_CONNECTED) {
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.connect("railbot-esp32-35in");
  }

  NimBLEDevice::init("RailBot-ESP32-35");
  NimBLEScan* pScan = NimBLEDevice::getScan();
  pScan->setScanCallbacks(&bleCallbacks, true);
  pScan->setInterval(100); pScan->setWindow(99); pScan->start(0, false, false);

  initSlamGrid();
  haltMotors();
  updateDynamicCards();
}

void loop() {
  readSTM32();
  updateCurrentZone();

  if (millis() - lastAiPoll > 350) { pollPhoneAIVision(); lastAiPoll = millis(); }
  if (millis() - lastSlamUpdate > 450) { updateSlamGrid(); lastSlamUpdate = millis(); }

  mqttClient.loop();
  if (millis() - lastMqttPub > 2000) { publishTelemetry(); lastMqttPub = millis(); }
  if (millis() - lastDisplayUpdate > 500) { updateDynamicCards(); lastDisplayUpdate = millis(); }

  // Touch & Physical Button Input
  uint16_t tx = 0, ty = 0;
  bool touched = tft.getTouch(&tx, &ty);
  if ((touched && tx >= 10 && tx <= 155 && ty >= 232 && ty <= 307) || !digitalRead(BTN_RIGHT)) {
    delay(250);
    if (navState == STATE_IDLE || navState == STATE_ESTOP) startJourneyAction();
  } else if ((touched && tx >= 167 && tx <= 313 && ty >= 232 && ty <= 307) || !digitalRead(BTN_LEFT)) {
    delay(250);
    toggleFollowMeAction();
  } else if (touched && tx >= 325 && tx <= 470 && ty >= 232 && ty <= 307) {
    delay(250);
    triggerEStopAction();
  }

  // Motion State Machine
  if (navState == STATE_NAVIGATE) {
    if (robot.emergencyStop || robot.frontDist_cm < 25.0f) {
      haltMotors();
    } else if (robot.path_step < robot.path_len) {
      sendMotorCommand(robot.activeSpeedPWM, robot.activeSpeedPWM);
    } else {
      haltMotors(); navState = STATE_IDLE; robot.state = "IDLE";
      triggerPhoneTTS("arrived");
    }
  } else if (navState == STATE_FOLLOW_ME) {
    if (robot.emergencyStop || robot.frontDist_cm < 35.0f) haltMotors();
    else sendMotorCommand(robot.followLM, robot.followRM);
  }

  delay(40);
}
