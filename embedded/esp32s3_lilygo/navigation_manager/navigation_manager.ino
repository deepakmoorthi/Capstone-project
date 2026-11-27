/**
 * =============================================================================
 * ESP32-S3 LilyGO T-Display-S3 — Navigation Manager (navigation_manager.ino)
 * STM32-Based Autonomous Passenger-Assistance Robot
 * =============================================================================
 * Hardware: LilyGO T-Display-S3 (ESP32-S3, 170×320 Color TFT Display)
 * IDE: Arduino IDE 2.x with ESP32-S3 Board Support Package
 *
 * Responsibilities:
 *   1. BLE iBeacon RSSI Scanning → 1D Kalman Filter → Zone Estimation
 *   2. Graph-Based A* Path Planning (lightweight station graph)
 *   3. Full-Duplex UART2 Bridge to STM32 (Motor PWM & Sensor Telemetry)
 *   4. TFT Display GUI via TFT_eSPI (170×320 ST7789 — onboard LilyGO screen)
 *   5. Multilingual Voice Guidance via I2S DFPlayer Mini (MP3 audio files)
 *   6. WiFi MQTT Telemetry to Station Supervisor Dashboard
 *   7. Touch Button (onboard LilyGO side buttons) for passenger input
 *
 * PIN MAP (LilyGO T-Display-S3):
 *   UART2 to STM32:  TX=GPIO17, RX=GPIO18  (3.3V logic — direct, no divider)
 *   I2S DFPlayer:    TX=GPIO43 (UART0 TX to DFPlayer RX)
 *   MPU-6050 IMU:    SDA=GPIO6, SCL=GPIO7  (I2C — onboard or external)
 *   Onboard Display: Handled internally by TFT_eSPI (ST7789, 170×320)
 *   Onboard Buttons: GPIO0 (BTN_LEFT), GPIO14 (BTN_RIGHT)
 *   WiFi:            Onboard 2.4 GHz antenna (BLE + WiFi on same chip)
 *
 * Libraries Required (install via Arduino Library Manager):
 *   - TFT_eSPI           (configure for LilyGO T-Display-S3 / ST7789)
 *   - ArduinoJson        (v6.x)
 *   - NimBLE-Arduino     (BLE scanning — lighter than ESP32 BLE stack)
 *   - PubSubClient       (MQTT)
 *   - DFRobotDFPlayerMini (voice audio via DFPlayer Mini)
 *   - Wire               (I2C — built in)
 * =============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <NimBLEDevice.h>
#include <ArduinoJson.h>
#include <TFT_eSPI.h>
#include <PubSubClient.h>
#include <DFRobotDFPlayerMini.h>
#include <Wire.h>

// ======================== CONFIGURATION ======================================
#define WIFI_SSID       "deepak"       // Phone Hotspot or Station WiFi SSID
#define WIFI_PASS       "123456789"          // WiFi / Hotspot Password
#define PHONE_AI_URL    "http://192.168.43.1:5000"  // Android Phone Flask AI Server
#define MQTT_BROKER     "broker.hivemq.com"
#define MQTT_PORT       1883
#define MQTT_TOPIC      "railbot/telemetry"
#define MQTT_SLAM_TOPIC "railbot/slam"
#define STATION_UUID    "FDA50693-A4E2-4FB1-AFCF-C6EB07647825"

// UART2 — Bridge to STM32 Nucleo (3.3V logic, direct connection)
#define STM32_UART_TX   17
#define STM32_UART_RX   18
#define STM32_BAUD      115200

// DFPlayer Mini (MP3 voice guidance) — wired to UART1
#define DFPLAYER_TX     43     // ESP32-S3 TX → DFPlayer RX
#define DFPLAYER_RX     44     // ESP32-S3 RX ← DFPlayer TX (optional)
#define DFPLAYER_BAUD   9600

// MPU-6050 IMU (I2C)
#define IMU_SDA         6
#define IMU_SCL         7
#define MPU6050_ADDR    0x68

// Onboard Buttons (LilyGO T-Display-S3)
#define BTN_LEFT        0      // GPIO0 — Boot/Left button
#define BTN_RIGHT       14     // GPIO14 — Right button

// Speed parameters (motor PWM 0–999 sent to STM32)
#define SPEED_MAX       700
#define SPEED_NORMAL    550
#define SPEED_ADAPTED   330    // 40% speed reduction for Wheelchair / Elderly detection
#define SPEED_TURN      350
#define SPEED_STOP      0

// ======================== STATION GRAPH (Lightweight A* on ESP32-S3) ========
#define MAX_NODES       8
#define MAX_EDGES       10

struct StationNode {
  const char* id;
  float x, y;
  const char* label;
};

struct StationEdge {
  uint8_t from, to;
  float dist_m;
  bool accessible;
};

const StationNode NODES[MAX_NODES] = {
  {"ENTRANCE",       0.0f,  0.0f,  "Station Entrance"},
  {"MAIN_HALL",     10.5f,  5.0f,  "Main Concourse Hall"},
  {"TICKET_CTR",   10.5f, 15.0f,  "Ticket Counter"},
  {"ELEVATOR",     22.0f,  5.0f,  "Elevator Lobby"},
  {"RAMP_TOP",     22.0f, 15.0f,  "Overbridge Ramp"},
  {"PLATFORM_5",   35.0f, 15.0f,  "Platform 5"},
  {"COACH_S3",     42.0f, 15.0f,  "Coach S3 Stop"},
  {"RESTROOM",     10.5f, -5.0f,  "Restrooms"},
};

// Accessible edges only (stairs excluded)
const StationEdge EDGES[MAX_EDGES] = {
  {0, 1, 12.0f, true},   // ENTRANCE → MAIN_HALL
  {1, 2, 10.5f, true},   // MAIN_HALL → TICKET_CTR
  {1, 3, 12.0f, true},   // MAIN_HALL → ELEVATOR
  {1, 7,  5.5f, true},   // MAIN_HALL → RESTROOM
  {3, 4, 10.5f, true},   // ELEVATOR → RAMP_TOP
  {4, 5, 14.0f, true},   // RAMP_TOP → PLATFORM_5
  {5, 6,  8.0f, true},   // PLATFORM_5 → COACH_S3
  // Reverse edges
  {1, 0, 12.0f, true},
  {3, 1, 12.0f, true},
  {6, 5,  8.0f, true},
};

// ======================== 1D KALMAN FILTER ===================================
struct KalmanFilter {
  float estimate = -70.0f;
  float error_cov = 1.0f;
  float Q = 0.5f;   // Process noise
  float R = 5.0f;   // Measurement noise

  float update(float measurement) {
    float Kg = error_cov / (error_cov + R);
    estimate = estimate + Kg * (measurement - estimate);
    error_cov = (1.0f - Kg) * error_cov + Q;
    return estimate;
  }

  float rssiToDistance(float filtered_rssi, float tx_power = -59.0f, float n = 2.5f) {
    return pow(10.0f, (tx_power - filtered_rssi) / (10.0f * n));
  }
};

// ======================== BLE BEACON DATABASE ================================
struct BeaconInfo {
  const char* name;
  uint8_t minor;
  uint8_t node_idx;        // Index into NODES[]
  KalmanFilter kalman;
  float last_rssi;
  unsigned long last_seen_ms;
};

BeaconInfo BEACONS[3] = {
  {"RailBot-Beacon-B01", 1, 0, {}, -100.0f, 0},  // ENTRANCE
  {"RailBot-Beacon-B02", 2, 3, {}, -100.0f, 0},  // ELEVATOR LOBBY
  {"RailBot-Beacon-B03", 3, 5, {}, -100.0f, 0},  // PLATFORM_5
};
uint8_t current_zone_idx = 0;  // Index into NODES[] for current zone

// ======================== TRAIN DATABASE =====================================
struct TrainInfo {
  const char* train_no;
  const char* name;
  uint8_t platform;
  const char* coach_s3_node;
};

const TrainInfo TRAINS[] = {
  {"12626", "Kerala Express",   5, "COACH_S3"},
  {"22119", "Chennai Rajdhani", 3, "PLATFORM_5"},
  {"17229", "Sabari Express",   7, "PLATFORM_5"},
};
#define NUM_TRAINS 3

// ======================== GLOBAL OBJECTS =====================================
TFT_eSPI tft = TFT_eSPI();
HardwareSerial stm32Serial(2);     // UART2 → STM32 Nucleo
HardwareSerial dfSerial(1);        // UART1 → DFPlayer Mini
DFRobotDFPlayerMini dfPlayer;
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

// ======================== ROBOT STATE ========================================
struct RobotState {
  float frontDist_cm = 400.0f;
  float backDist_cm  = 400.0f;
  float leftDist_cm  = 400.0f;
  float rightDist_cm = 400.0f;
  float yawAngle_deg = 0.0f;
  float lugWeight_g  = 0.0f;
  uint8_t emergencyStop = 0;
  int16_t leftPWM = 0;
  int16_t rightPWM = 0;
  String state = "IDLE";
  uint8_t current_node_idx = 0;
  uint8_t planned_path[MAX_NODES];
  uint8_t path_len = 0;
  uint8_t path_step = 0;
  // AI Vision & Unique Features
  bool wheelchairMode = false;
  int16_t activeSpeedPWM = SPEED_NORMAL;
  bool followMeActive = false;
  int16_t followLM = 0;
  int16_t followRM = 0;
  String activeLang = "en";  // "en" | "hi" | "ta"
  String lastTicketPNR = "";
  float slamPoseX = 12.0f;   // Grid cell X (0..23)
  float slamPoseY = 12.0f;   // Grid cell Y (0..23)
};
RobotState robot;

// ======================== INDOOR SLAM-LITE (24x24 Occupancy Grid) ============
// 0 = unknown, 1 = free, 2 = occupied wall/obstacle (0.5m per cell)
#define SLAM_SIZE 24
uint8_t slamGrid[SLAM_SIZE][SLAM_SIZE];

void initSlamGrid() {
  memset(slamGrid, 0, sizeof(slamGrid));
  slamGrid[12][12] = 1;
}

void markSlamRay(float rx, float ry, float angleRad, float distCm) {
  float distCells = min(distCm / 50.0f, 8.0f);  // 50cm per cell, max 4m range
  int steps = (int)distCells;
  for (int s = 0; s < steps; s++) {
    int gx = (int)round(rx + cos(angleRad) * s);
    int gy = (int)round(ry + sin(angleRad) * s);
    if (gx >= 0 && gx < SLAM_SIZE && gy >= 0 && gy < SLAM_SIZE) {
      slamGrid[gy][gx] = 1;  // Free cell
    }
  }
  if (distCm < 350.0f) {
    int ox = (int)round(rx + cos(angleRad) * distCells);
    int oy = (int)round(ry + sin(angleRad) * distCells);
    if (ox >= 0 && ox < SLAM_SIZE && oy >= 0 && oy < SLAM_SIZE) {
      slamGrid[oy][ox] = 2;  // Occupied obstacle cell
    }
  }
}

void updateSlamGrid() {
  float yawRad = robot.yawAngle_deg * DEG_TO_RAD;
  // Estimate odometry step from motor PWM
  float avgSpeed = (robot.leftPWM + robot.rightPWM) / 2.0f;
  if (fabs(avgSpeed) > 50.0f) {
    float stepCells = (avgSpeed / (float)SPEED_NORMAL) * 0.08f;
    robot.slamPoseX = constrain(robot.slamPoseX + cos(yawRad) * stepCells, 1.0f, (float)(SLAM_SIZE - 2));
    robot.slamPoseY = constrain(robot.slamPoseY + sin(yawRad) * stepCells, 1.0f, (float)(SLAM_SIZE - 2));
  }
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad, robot.frontDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad - HALF_PI, robot.leftDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad + HALF_PI, robot.rightDist_cm);
  markSlamRay(robot.slamPoseX, robot.slamPoseY, yawRad + PI, robot.backDist_cm);
}

// ======================== STM32 COMMUNICATION ================================
void sendMotorCommand(int16_t leftPWM, int16_t rightPWM) {
  StaticJsonDocument<64> doc;
  doc["lm"] = leftPWM;
  doc["rm"] = rightPWM;
  String cmd;
  serializeJson(doc, cmd);
  cmd += "\n";
  stm32Serial.print(cmd);
  robot.leftPWM = leftPWM;
  robot.rightPWM = rightPWM;
}

void haltMotors() {
  sendMotorCommand(0, 0);
}

bool parseSTM32Telemetry(const String& line) {
  if (!line.startsWith("{") || !line.endsWith("}")) return false;
  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, line);
  if (err) return false;
  robot.frontDist_cm  = doc["f"] | 400.0f;
  robot.backDist_cm   = doc["b"] | 400.0f;
  robot.leftDist_cm   = doc["l"] | 400.0f;
  robot.rightDist_cm  = doc["r"] | 400.0f;
  robot.yawAngle_deg  = doc["yaw"] | 0.0f;
  robot.lugWeight_g   = doc["wt"] | 0.0f;
  robot.emergencyStop = doc["es"] | 0;
  return true;
}

// STM32 serial receive buffer
String stm32RxBuf = "";
unsigned long lastSTM32RxMs = 0;

void readSTM32() {
  while (stm32Serial.available()) {
    char c = stm32Serial.read();
    if (c == '\n') {
      stm32RxBuf.trim();
      if (stm32RxBuf.length() > 2) {
        parseSTM32Telemetry(stm32RxBuf);
        lastSTM32RxMs = millis();
      }
      stm32RxBuf = "";
    } else {
      stm32RxBuf += c;
    }
  }
  // Safety watchdog: halt if STM32 silent > 500ms
  if (millis() - lastSTM32RxMs > 500 && lastSTM32RxMs > 0) {
    haltMotors();
  }
}

// ======================== PROFESSIONAL DEVICE UI (170x320 ST7789) ==========
#define UI_BG        0x0841  // Deep Slate
#define UI_CARD      0x10A3  // Card Slate
#define UI_PINK      0xEC1D  // RailBot Coral-Magenta
#define UI_VIOLET    0x7A7F  // Accent Violet
#define UI_TEAL      0x07FF  // Cyan-Teal
#define UI_GREEN     0x07E8  // Emerald

void drawHeaderBar() {
  tft.fillRect(0, 0, 170, 28, UI_PINK);
  tft.setTextColor(TFT_WHITE, UI_PINK);
  tft.setTextSize(1);
  tft.setCursor(8, 10);
  tft.print("RAILBOT #01");

  // WiFi indicator pill
  bool wifiOk = (WiFi.status() == WL_CONNECTED);
  tft.fillRoundRect(102, 6, 62, 16, 4, wifiOk ? UI_GREEN : TFT_RED);
  tft.setTextColor(wifiOk ? TFT_BLACK : TFT_WHITE, wifiOk ? UI_GREEN : TFT_RED);
  tft.setCursor(108, 10);
  tft.print(wifiOk ? "WIFI OK" : "NO WIFI");
}

void drawBottomButtons() {
  tft.fillRoundRect(4, 282, 78, 32, 6, UI_VIOLET);
  tft.setTextColor(TFT_WHITE, UI_VIOLET);
  tft.setTextSize(1);
  tft.setCursor(10, 294);
  tft.print("L:FOLLOW");

  tft.fillRoundRect(88, 282, 78, 32, 6, UI_GREEN);
  tft.setTextColor(TFT_BLACK, UI_GREEN);
  tft.setCursor(96, 294);
  tft.print("R:START");
}

void displaySplash() {
  tft.fillScreen(UI_BG);
  drawHeaderBar();

  // Route & State Card
  tft.fillRoundRect(6, 34, 158, 76, 8, UI_CARD);
  tft.fillRect(6, 34, 4, 76, UI_PINK);
  tft.setTextColor(UI_TEAL, UI_CARD);
  tft.setTextSize(1);
  tft.setCursor(16, 42);
  tft.print("TRAIN #12626  COACH S3");
  tft.setTextColor(TFT_WHITE, UI_CARD);
  tft.setTextSize(2);
  tft.setCursor(16, 60);
  tft.print("READY");
  tft.setTextSize(1);
  tft.setTextColor(TFT_LIGHTGREY, UI_CARD);
  tft.setCursor(16, 88);
  tft.print("Zone: Entrance");

  // Sensor Card frame
  tft.fillRoundRect(6, 116, 158, 100, 8, UI_CARD);
  tft.fillRect(6, 116, 4, 100, UI_TEAL);

  // AI Mode Card frame
  tft.fillRoundRect(6, 222, 158, 52, 8, UI_CARD);
  tft.fillRect(6, 222, 4, 52, UI_VIOLET);

  drawBottomButtons();
}

void displayHome(const String& trainNo, const String& coachId) {
  tft.fillRoundRect(6, 34, 158, 76, 8, UI_CARD);
  tft.fillRect(6, 34, 4, 76, UI_PINK);
  tft.setTextColor(UI_TEAL, UI_CARD);
  tft.setTextSize(1);
  tft.setCursor(16, 42);
  tft.print("TRAIN #" + trainNo + "  " + coachId);
  tft.setTextColor(TFT_YELLOW, UI_CARD);
  tft.setTextSize(2);
  tft.setCursor(16, 60);
  tft.print(robot.state);
  tft.setTextSize(1);
  tft.setTextColor(TFT_GREEN, UI_CARD);
  tft.setCursor(16, 88);
  tft.print(NODES[current_zone_idx].label);
}

void displayNavigation(uint8_t step, uint8_t total, const String& nextNode) {
  tft.fillRoundRect(6, 34, 158, 76, 8, UI_CARD);
  tft.fillRect(6, 34, 4, 76, UI_GREEN);
  tft.setTextColor(UI_GREEN, UI_CARD);
  tft.setTextSize(1);
  tft.setCursor(16, 42);
  tft.printf("WAYPOINT %d / %d", step, total);
  tft.setTextColor(TFT_WHITE, UI_CARD);
  tft.setTextSize(2);
  tft.setCursor(16, 60);
  tft.print("NAVIGATE");
  tft.setTextSize(1);
  tft.setTextColor(UI_TEAL, UI_CARD);
  tft.setCursor(16, 88);
  tft.print("Next: " + nextNode.substring(0, 14));
}

void displayTelemetry() {
  drawHeaderBar();

  // Update Sensor Card content
  tft.fillRect(14, 122, 146, 88, UI_CARD);
  tft.setTextSize(1);
  uint16_t fCol = (robot.frontDist_cm < 30) ? TFT_RED : (robot.frontDist_cm < 70 ? TFT_YELLOW : UI_GREEN);
  tft.setTextColor(fCol, UI_CARD);
  tft.setCursor(16, 126);
  tft.printf("FRONT: %3d cm", (int)robot.frontDist_cm);

  tft.setTextColor(TFT_WHITE, UI_CARD);
  tft.setCursor(16, 144);
  tft.printf("L:%3d cm   R:%3d cm", (int)robot.leftDist_cm, (int)robot.rightDist_cm);
  tft.setCursor(16, 162);
  tft.printf("BACK : %3d cm", (int)robot.backDist_cm);

  tft.setTextColor(TFT_YELLOW, UI_CARD);
  tft.setCursor(16, 182);
  tft.printf("LOAD: %.1f kg", robot.lugWeight_g / 1000.0f);
  tft.setTextColor(UI_TEAL, UI_CARD);
  tft.setCursor(16, 198);
  tft.printf("YAW : %.0f deg", robot.yawAngle_deg);

  // Update AI & Speed Card
  tft.fillRect(14, 228, 146, 40, UI_CARD);
  tft.setTextColor(robot.wheelchairMode ? UI_PINK : UI_GREEN, UI_CARD);
  tft.setCursor(16, 232);
  tft.print(robot.wheelchairMode ? "WC ADAPT: 60% PWM" : "SPEED: 100% NORMAL");
  tft.setTextColor(robot.followMeActive ? UI_TEAL : TFT_LIGHTGREY, UI_CARD);
  tft.setCursor(16, 250);
  tft.print(robot.followMeActive ? "FOLLOW-ME: ACTIVE" : "MODE: AUTONOMOUS");

  if (robot.emergencyStop) {
    tft.fillRect(0, 280, 170, 40, TFT_RED);
    tft.setTextColor(TFT_WHITE, TFT_RED);
    tft.setTextSize(2);
    tft.setCursor(18, 292);
    tft.print("!! E-STOP !!");
  }
}

void displayStatus(const String& status, uint16_t color = TFT_WHITE) {
  tft.fillRect(14, 250, 146, 18, UI_CARD);
  tft.setTextColor(color, UI_CARD);
  tft.setTextSize(1);
  tft.setCursor(16, 252);
  tft.print(status.substring(0, 22));
}

// ======================== VOICE GUIDANCE (DFPlayer Mini MP3 Tracks) ==========
// Tracks stored on microSD card in /mp3/ folder:
//   0001.mp3 — "Welcome! Please place luggage on tray."
//   0002.mp3 — "Luggage detected. Starting navigation."
//   0003.mp3 — "Route planned. Commencing navigation."
//   0004.mp3 — "Obstacle detected. Pausing."
//   0005.mp3 — "We have arrived at your coach. Please collect luggage."
//   0006.mp3 — "Thank you. Returning to entrance."
//   0007.mp3 — "Overload warning! Please reduce luggage."
//   0008.mp3 — "Passing Main Concourse Hall."
//   0009.mp3 — "Passing Elevator Lobby."
//   0010.mp3 — "Passing Platform 5."

void speakTrack(uint8_t track) {
  dfPlayer.play(track);
  Serial.printf("[Voice] Playing track %d\n", track);
}

// ======================== BLE SCANNING (NimBLE v2.x) =========================
class ScanCallbacks : public NimBLEScanCallbacks {
  void onResult(const NimBLEAdvertisedDevice* device) override {
    if (!device->haveName()) return;
    std::string name = device->getName();
    for (int i = 0; i < 3; i++) {
      if (name == BEACONS[i].name) {
        float rssi = (float)device->getRSSI();
        BEACONS[i].last_rssi = BEACONS[i].kalman.update(rssi);
        BEACONS[i].last_seen_ms = millis();
        Serial.printf("[BLE] %s: raw=%.0fdBm filtered=%.1fdBm dist≈%.1fm\n",
          BEACONS[i].name, rssi, BEACONS[i].last_rssi,
          BEACONS[i].kalman.rssiToDistance(BEACONS[i].last_rssi));
        break;
      }
    }
  }
};

NimBLEScan* pScan;
ScanCallbacks bleCallbacks;

void startBLEScan() {
  NimBLEDevice::init("RailBot-ESP32S3");
  pScan = NimBLEDevice::getScan();
  pScan->setScanCallbacks(&bleCallbacks, true);
  pScan->setInterval(100);
  pScan->setWindow(99);
  pScan->setActiveScan(false);
  pScan->start(0, false, false);  // Continuous scan (duration=0, isContinue=false, restart=false)
}

void updateCurrentZone() {
  unsigned long now = millis();
  int best = 0;
  float bestRSSI = -999.0f;
  for (int i = 0; i < 3; i++) {
    if ((now - BEACONS[i].last_seen_ms) < 10000) {  // Seen within 10s
      if (BEACONS[i].last_rssi > bestRSSI) {
        bestRSSI = BEACONS[i].last_rssi;
        best = i;
      }
    }
  }
  current_zone_idx = BEACONS[best].node_idx;
}

// ======================== LIGHTWEIGHT A* PATH PLANNING =======================
// Priority queue node for A*
struct AStarNode {
  uint8_t idx;
  float f_cost;
};

float nodeDistance(uint8_t a, uint8_t b) {
  float dx = NODES[a].x - NODES[b].x;
  float dy = NODES[a].y - NODES[b].y;
  return sqrt(dx*dx + dy*dy);
}

bool findPath(uint8_t start_idx, uint8_t goal_idx,
              uint8_t* out_path, uint8_t& out_len) {
  float g[MAX_NODES], f[MAX_NODES];
  uint8_t parent[MAX_NODES];
  bool open[MAX_NODES] = {}, closed[MAX_NODES] = {};

  for (int i = 0; i < MAX_NODES; i++) {
    g[i] = 1e9; f[i] = 1e9; parent[i] = 255;
  }
  g[start_idx] = 0;
  f[start_idx] = nodeDistance(start_idx, goal_idx);
  open[start_idx] = true;

  for (int iter = 0; iter < 100; iter++) {
    // Pick lowest f in open set
    uint8_t current = 255;
    float lowest = 1e9;
    for (int i = 0; i < MAX_NODES; i++) {
      if (open[i] && f[i] < lowest) { lowest = f[i]; current = i; }
    }
    if (current == 255) break;
    if (current == goal_idx) {
      // Reconstruct path
      out_len = 0;
      uint8_t tmp[MAX_NODES]; uint8_t n = 0;
      for (uint8_t c = current; c != 255 && n < MAX_NODES; c = parent[c], n++)
        tmp[n] = c;
      out_len = n;
      for (int i = 0; i < n; i++) out_path[i] = tmp[n-1-i];
      return true;
    }
    open[current] = false; closed[current] = true;
    // Expand neighbours
    for (int e = 0; e < MAX_EDGES; e++) {
      if (EDGES[e].from != current && EDGES[e].to != current) continue;
      uint8_t nbr = (EDGES[e].from == current) ? EDGES[e].to : EDGES[e].from;
      if (closed[nbr]) continue;
      float tentG = g[current] + EDGES[e].dist_m;
      if (tentG < g[nbr]) {
        parent[nbr] = current;
        g[nbr] = tentG;
        f[nbr] = tentG + nodeDistance(nbr, goal_idx);
        open[nbr] = true;
      }
    }
  }
  return false;
}

// ======================== MQTT TELEMETRY =====================================
void connectMQTT() {
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  if (!mqttClient.connected()) {
    mqttClient.connect("railbot-esp32s3");
  }
}

void publishTelemetry() {
  if (!mqttClient.connected()) return;
  StaticJsonDocument<384> doc;
  doc["f"]     = robot.frontDist_cm;
  doc["b"]     = robot.backDist_cm;
  doc["l"]     = robot.leftDist_cm;
  doc["r"]     = robot.rightDist_cm;
  doc["yaw"]   = robot.yawAngle_deg;
  doc["wt"]    = robot.lugWeight_g;
  doc["es"]    = robot.emergencyStop;
  doc["zone"]  = NODES[current_zone_idx].id;
  doc["state"] = robot.state;
  doc["wc"]    = robot.wheelchairMode ? 1 : 0;
  doc["fm"]    = robot.followMeActive ? 1 : 0;
  doc["pwm"]   = robot.activeSpeedPWM;
  doc["sx"]    = robot.slamPoseX;
  doc["sy"]    = robot.slamPoseY;
  doc["ts"]    = millis();
  String payload;
  serializeJson(doc, payload);
  mqttClient.publish(MQTT_TOPIC, payload.c_str());
}

void publishSlamMap() {
  if (!mqttClient.connected()) return;
  StaticJsonDocument<768> doc;
  doc["x"] = robot.slamPoseX;
  doc["y"] = robot.slamPoseY;
  doc["yaw"] = robot.yawAngle_deg;
  JsonArray obs = doc.createNestedArray("obs");
  int count = 0;
  for (int y = 0; y < SLAM_SIZE && count < 40; y++) {
    for (int x = 0; x < SLAM_SIZE && count < 40; x++) {
      if (slamGrid[y][x] == 2) {
        obs.add(y * SLAM_SIZE + x);
        count++;
      }
    }
  }
  String payload;
  serializeJson(doc, payload);
  mqttClient.publish(MQTT_SLAM_TOPIC, payload.c_str());
}

// ======================== PHONE AI VISION & TTS CLIENT =======================
String selectedTrain = "12626";
String selectedCoach = "S3";

void triggerPhoneTTS(const String& eventName, const String& trainNo = "12626", const String& coach = "S3") {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(600);
  http.begin(String(PHONE_AI_URL) + "/tts");
  http.addHeader("Content-Type", "application/json");
  StaticJsonDocument<192> doc;
  doc["event"] = eventName;
  doc["lang"]  = robot.activeLang;
  doc["train"] = trainNo;
  doc["coach"] = coach;
  String body;
  serializeJson(doc, body);
  http.POST(body);
  http.end();
}

void pollPhoneAIVision() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(500);
  http.begin(String(PHONE_AI_URL) + "/detect");
  int code = http.GET();
  if (code == HTTP_CODE_OK) {
    String payload = http.getString();
    StaticJsonDocument<1536> doc;
    DeserializationError err = deserializeJson(doc, payload);
    if (!err) {
      bool wc = doc["wheelchair_detected"] | false;
      bool el = doc["elderly_detected"] | false;
      robot.wheelchairMode = (wc || el);
      robot.activeSpeedPWM = robot.wheelchairMode ? SPEED_ADAPTED : SPEED_NORMAL;

      // Follow-Me tracking values
      JsonObject fm = doc["follow_me"];
      if (!fm.isNull()) {
        robot.followLM = fm["target_lm"] | 0;
        robot.followRM = fm["target_rm"] | 0;
      }

      // Auto-load QR-scanned ticket if new
      JsonObject ticket = doc["last_ticket"];
      if (!ticket.isNull()) {
        String pnr = ticket["pnr"] | "";
        if (pnr.length() > 0 && pnr != robot.lastTicketPNR) {
          robot.lastTicketPNR = pnr;
          selectedTrain = String((const char*)(ticket["train_no"] | "12626"));
          selectedCoach = String((const char*)(ticket["coach"] | "S3"));
          displayStatus("QR Ticket: " + selectedTrain + " " + selectedCoach, TFT_GREEN);
          triggerPhoneTTS("ticket_scanned", selectedTrain, selectedCoach);
        }
      }
    }
  }
  http.end();
}

void pollAprilTagPose() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(400);
  http.begin(String(PHONE_AI_URL) + "/loc");
  if (http.GET() == HTTP_CODE_OK) {
    StaticJsonDocument<768> doc;
    if (!deserializeJson(doc, http.getString())) {
      JsonArray tags = doc["tags"];
      if (tags.size() > 0) {
        int tagId = tags[0]["id"] | -1;
        // Anchor SLAM pose to known AprilTag landmarks
        if (tagId == 101) { robot.slamPoseX = 4.0f; robot.slamPoseY = 12.0f; }
        else if (tagId == 104) { robot.slamPoseX = 12.0f; robot.slamPoseY = 12.0f; }
        else if (tagId == 105) { robot.slamPoseX = 20.0f; robot.slamPoseY = 12.0f; }
      }
    }
  }
  http.end();
}

// ======================== NAVIGATION STATE MACHINE ===========================
enum NavState { STATE_IDLE, STATE_LOAD, STATE_PLAN, STATE_NAVIGATE,
                STATE_ARRIVE, STATE_RETURN, STATE_FOLLOW_ME };
NavState navState = STATE_IDLE;

uint8_t currentNodeIdx = 0;   // ENTRANCE

unsigned long lastDisplayUpdate = 0;
unsigned long lastMqttPublish   = 0;

void startJourney() {
  Serial.println("[Journey] Starting journey...");
  navState = STATE_LOAD;
  robot.state = "LOAD";
  displayStatus("Waiting for luggage...", TFT_YELLOW);
  speakTrack(1);  // "Welcome! Place luggage."

  // Wait for luggage (up to 60s)
  unsigned long t = millis();
  while (millis() - t < 60000) {
    readSTM32();
    delay(200);
    if (robot.lugWeight_g > 1500.0f) {
      Serial.printf("[Journey] Luggage: %.0fg\n", robot.lugWeight_g);
      speakTrack(2);  // "Luggage detected."
      displayStatus("Luggage OK! Planning...", TFT_GREEN);
      break;
    }
  }
  if (robot.lugWeight_g < 1500.0f) {
    displayStatus("No luggage detected.", TFT_RED);
    navState = STATE_IDLE;
    return;
  }

  // Find goal node index
  navState = STATE_PLAN;
  robot.state = "PLAN";
  uint8_t goal_idx = 6;  // Default COACH_S3
  for (int t = 0; t < NUM_TRAINS; t++) {
    if (selectedTrain == TRAINS[t].train_no) {
      for (int n = 0; n < MAX_NODES; n++) {
        if (String(NODES[n].id) == TRAINS[t].coach_s3_node) {
          goal_idx = n; break;
        }
      }
      break;
    }
  }

  // Run A*
  uint8_t path[MAX_NODES]; uint8_t plen = 0;
  bool found = findPath(currentNodeIdx, goal_idx, path, plen);
  if (!found || plen == 0) {
    displayStatus("No accessible route!", TFT_RED);
    navState = STATE_IDLE;
    return;
  }
  for (int i = 0; i < plen; i++) robot.planned_path[i] = path[i];
  robot.path_len = plen;
  robot.path_step = 1;

  Serial.print("[A*] Path: ");
  for (int i = 0; i < plen; i++) {
    Serial.print(NODES[path[i]].id); Serial.print(" -> ");
  }
  Serial.println("DONE");

  speakTrack(3);  // "Route planned."
  displayStatus("Navigating...", TFT_CYAN);
  navState = STATE_NAVIGATE;
  robot.state = "NAVIGATE";
}

void executeNavigationStep() {
  if (robot.path_step >= robot.path_len) {
    // Arrived
    navState = STATE_ARRIVE;
    robot.state = "ARRIVE";
    haltMotors();
    speakTrack(5);  // "Arrived at coach."
    displayStatus("ARRIVED! Collect luggage.", TFT_GREEN);

    // Wait for luggage removal
    unsigned long t = millis();
    while (millis() - t < 60000) {
      readSTM32();
      if (robot.lugWeight_g < 500.0f) break;
      delay(300);
    }

    speakTrack(6);  // "Thank you. Returning."
    displayStatus("Returning to dock...", TFT_YELLOW);
    navState = STATE_RETURN;
    robot.state = "RETURN";
    sendMotorCommand(-SPEED_NORMAL, -SPEED_NORMAL);
    delay(5000);
    haltMotors();
    currentNodeIdx = 0;  // Back to ENTRANCE
    navState = STATE_IDLE;
    robot.state = "IDLE";
    displayStatus("IDLE — Ready for next.", TFT_WHITE);
    return;
  }

  uint8_t next = robot.planned_path[robot.path_step];
  displayNavigation(robot.path_step, robot.path_len - 1, String(NODES[next].label));

  // Obstacle check before moving
  readSTM32();
  if (robot.emergencyStop || robot.frontDist_cm < 25.0f) {
    haltMotors();
    speakTrack(4);  // "Obstacle detected."
    displayStatus("OBSTACLE! Waiting...", TFT_RED);
    while (robot.frontDist_cm < 60.0f) {
      readSTM32(); delay(300);
    }
    displayStatus("Path clear. Resuming.", TFT_GREEN);
  }

  // Drive forward toward next waypoint (speed adapted if Wheelchair/Elderly detected)
  int16_t drivePWM = robot.activeSpeedPWM;
  sendMotorCommand(drivePWM, drivePWM);
  Serial.printf("[Nav] Moving to %s (PWM=%d, WC=%d)\n", NODES[next].label, drivePWM, robot.wheelchairMode);

  // Simulate transit (5s per waypoint — replace with encoder/odometry)
  unsigned long driveStart = millis();
  while (millis() - driveStart < 5000) {
    readSTM32();
    displayTelemetry();
    if (robot.emergencyStop || robot.frontDist_cm < 25.0f) {
      haltMotors();
      speakTrack(4);
      while (robot.frontDist_cm < 60.0f) { readSTM32(); delay(300); }
    }
    delay(100);
  }
  haltMotors();
  delay(500);

  currentNodeIdx = next;
  robot.path_step++;

  // Announce zone
  if (next == 1) speakTrack(8);       // "Main Concourse Hall"
  else if (next == 3) speakTrack(9);  // "Elevator Lobby"
  else if (next == 5) speakTrack(10); // "Platform 5"
}

// ======================== BUTTON INPUT =======================================
bool btnRightPressed() {
  return !digitalRead(BTN_RIGHT);
}

bool btnLeftPressed() {
  return !digitalRead(BTN_LEFT);
}

// ======================== SETUP ==============================================
void setup() {
  Serial.begin(115200);
  Serial.println("RailBot ESP32-S3 LilyGO — Booting...");

  // LCD Power Enable (GPIO 15 MUST be HIGH on battery) + TFT Display
  pinMode(15, OUTPUT);
  digitalWrite(15, HIGH);
  delay(50);
  tft.init();
  tft.setRotation(0);  // Portrait (170×320) — adjust to 1 for landscape if needed
  tft.fillScreen(TFT_BLACK);
  displaySplash();

  // Button inputs
  pinMode(BTN_LEFT,  INPUT_PULLUP);
  pinMode(BTN_RIGHT, INPUT_PULLUP);

  // UART2 → STM32 Nucleo (GPIO17=TX, GPIO18=RX)
  stm32Serial.begin(STM32_BAUD, SERIAL_8N1, STM32_UART_RX, STM32_UART_TX);
  Serial.println("[Init] STM32 UART2 ready @ 115200 baud");

  // UART1 → DFPlayer Mini
  dfSerial.begin(DFPLAYER_BAUD, SERIAL_8N1, DFPLAYER_RX, DFPLAYER_TX);
  if (dfPlayer.begin(dfSerial)) {
    dfPlayer.volume(25);  // 0–30
    Serial.println("[Init] DFPlayer Mini ready");
  } else {
    Serial.println("[Init] DFPlayer Mini not found — voice disabled");
  }

  // I2C (MPU-6050 reserved; handled by STM32 in this architecture)
  Wire.begin(IMU_SDA, IMU_SCL);

  // WiFi
  Serial.print("[WiFi] Connecting to ");
  Serial.print(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  int wt = 0;
  while (WiFi.status() != WL_CONNECTED && wt++ < 20) {
    delay(500); Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WiFi] Connected! IP: %s\n", WiFi.localIP().toString().c_str());
    drawHeaderBar();
    connectMQTT();
  } else {
    Serial.println("\n[WiFi] Not connected — MQTT disabled");
  }

  // BLE Scan
  startBLEScan();
  Serial.println("[BLE] NimBLE scan started — listening for beacons");

  // Initial halt & SLAM grid init
  initSlamGrid();
  haltMotors();
  Serial.println("[Init] RailBot Ready — Waiting for passenger input");
}

unsigned long lastAiPoll = 0;
unsigned long lastSlamUpdate = 0;

// ======================== MAIN LOOP ==========================================
void loop() {
  // 1. Read STM32 telemetry continuously
  readSTM32();

  // 2. Update BLE zone
  updateCurrentZone();

  // 3. Poll Phone AI Vision (YOLOv8, Wheelchair, Follow-Me, QR) every 300ms
  if (millis() - lastAiPoll > 300) {
    pollPhoneAIVision();
    lastAiPoll = millis();
  }

  // 4. Update Indoor SLAM-Lite occupancy grid every 400ms
  if (millis() - lastSlamUpdate > 400) {
    updateSlamGrid();
    pollAprilTagPose();
    lastSlamUpdate = millis();
  }

  // 5. MQTT keepalive & telemetry + SLAM publish (every 2s)
  mqttClient.loop();
  if (millis() - lastMqttPublish > 2000) {
    publishTelemetry();
    publishSlamMap();
    lastMqttPublish = millis();
  }

  // 6. Update TFT telemetry section (every 500ms)
  if (millis() - lastDisplayUpdate > 500) {
    displayTelemetry();
    lastDisplayUpdate = millis();
  }

  // 7. Overload alarm relay
  if (robot.lugWeight_g > 35000.0f) {
    displayStatus("OVERLOAD! Reduce load!", TFT_RED);
    speakTrack(7);
    delay(3000);
  }

  // 8. LEFT Button toggles Follow-Me Mode
  if (btnLeftPressed()) {
    delay(300);
    robot.followMeActive = !robot.followMeActive;
    if (robot.followMeActive) {
      navState = STATE_FOLLOW_ME;
      robot.state = "FOLLOW_ME";
      displayStatus("FOLLOW-ME ACTIVE", TFT_MAGENTA);
      triggerPhoneTTS("follow_me_on");
    } else {
      haltMotors();
      navState = STATE_IDLE;
      robot.state = "IDLE";
      displayStatus("Follow-Me Stopped", TFT_WHITE);
    }
  }

  // 9. State machine
  switch (navState) {
    case STATE_IDLE:
      if (btnRightPressed()) {
        delay(300);  // Debounce
        displayHome(selectedTrain, selectedCoach);
        delay(1000);
        startJourney();
      }
      break;

    case STATE_NAVIGATE:
      executeNavigationStep();
      break;

    case STATE_FOLLOW_ME:
      if (robot.emergencyStop || robot.frontDist_cm < 35.0f) {
        haltMotors();
        displayStatus("FOLLOW: Too Close!", TFT_YELLOW);
      } else {
        sendMotorCommand(robot.followLM, robot.followRM);
      }
      break;

    default:
      break;
  }

  delay(50);
}

