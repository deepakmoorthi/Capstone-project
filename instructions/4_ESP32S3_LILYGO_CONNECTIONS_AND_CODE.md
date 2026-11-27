# 📱 FILE 4: ESP32-S3 LilyGO T-Display-S3 Connections, Setup & Complete Navigation Code
## Autonomous Passenger-Assistance Robot — Navigation Brain
### Capstone Project — Team G42 (ECE Kalasalingam Academy of Research and Education)

---

## 📌 Executive Summary

This document is the complete, authoritative guide for the **LilyGO T-Display-S3** (ESP32-S3 based board with built-in 1.9" color TFT display) which replaces the Raspberry Pi 4 as the high-level autonomy compute node. The ESP32-S3 is a powerful, cost-effective, single-board microcontroller that handles:

1. **Onboard TFT GUI**: 170×320 color ST7789 display with real-time navigation status, telemetry, and passenger input.
2. **BLE iBeacon Scanning**: NimBLE-based BLE 5.0 scanning of ESP32 iBeacons, filtered through a 1D Kalman filter for zone estimation.
3. **Lightweight A\* Path Planning**: Graph-based shortest-path routing implemented directly on the ESP32-S3 MCU.
4. **STM32 Serial Bridge**: Full-duplex UART2 JSON communication to the STM32 Nucleo (GPIO17/18).
5. **Voice Guidance**: DFPlayer Mini module plays pre-recorded multilingual MP3 prompts through a speaker.
6. **WiFi MQTT Telemetry**: Real-time fleet data streamed to the station supervisor web dashboard.
7. **Passenger Input**: Onboard side buttons (GPIO0 / GPIO14) for simple menu navigation.

> [!IMPORTANT]
> The LilyGO T-Display-S3 runs on **3.3V logic** throughout. All connections to the STM32 (also 3.3V) are **direct** — no level shifters required. This greatly simplifies wiring compared to the previous Raspberry Pi 4 setup.

---

## 1. LilyGO T-Display-S3 Board Overview

```
        ┌────────────────────────────────────────────────────────┐
        │             LilyGO T-Display-S3 (Top View)             │
        │                                                        │
        │  [USB-C Port]    [1.9" ST7789 TFT 170×320]            │
        │  (5V Power In /   (Onboard — driven by TFT_eSPI)       │
        │   Programming)                                         │
        │                                                        │
        │  [BTN_LEFT / BOOT]  [BTN_RIGHT]                        │
        │      GPIO0              GPIO14                         │
        │                                                        │
        │  Left GPIO Header (3.3V logic):                        │
        │    3.3V, GND, GPIO3, GPIO4, GPIO5, GPIO6, GPIO7        │
        │    GPIO8, GPIO9, GPIO10, GPIO11, GPIO12, GPIO13        │
        │                                                        │
        │  Right GPIO Header (3.3V logic):                       │
        │    5V, GND, GPIO15, GPIO16, GPIO17, GPIO18, GPIO21     │
        │    GPIO43, GPIO44, GPIO1, GPIO2                        │
        └────────────────────────────────────────────────────────┘
```

### Key Specifications
| Feature | Specification |
|---|---|
| **MCU** | Xtensa LX7 Dual-Core @ 240 MHz |
| **RAM** | 512 KB SRAM + 2 MB PSRAM |
| **Flash** | 16 MB |
| **Display** | 1.9" ST7789 TFT, 170×320, 65K colors |
| **BLE** | Bluetooth 5.0 LE (onboard antenna) |
| **WiFi** | 802.11 b/g/n 2.4 GHz (onboard antenna) |
| **GPIO Voltage** | **3.3V logic (NOT 5V tolerant!)** |
| **Power Input** | USB-C 5V or GPIO 5V pin |
| **Operating Current** | ~80–240 mA depending on WiFi/BLE activity |

---

## 2. Complete Hardware Connections

### 2.1 System Connection Diagram

```
                ┌─────────────────────────────────────────────────────────┐
                │            LilyGO T-Display-S3 (ESP32-S3)              │
                │                                                         │
   [STM32 TX] ──► GPIO18 (UART2_RX)   GPIO17 (UART2_TX) ──► [STM32 RX]  │
   [DFPlayer]──► GPIO44 (UART1_RX)   GPIO43 (UART1_TX) ──► [DFPlayer]   │
   [I2C Rsv] ──► GPIO6  (SDA)         GPIO7  (SCL) ──► [I2C Reserved]   │
                │                                                         │
                │   Onboard: ST7789 TFT 170×320 (SPI — no ext. wiring)   │
                │   Onboard: BLE 5.0 + WiFi 2.4GHz antenna                │
                │   Onboard: GPIO0 (BTN_LEFT) / GPIO14 (BTN_RIGHT)        │
                │                                                         │
                │   5V ──► DC-DC Buck OUT+                                │
                │   GND──► Common Ground Bus                              │
                └─────────────────────────────────────────────────────────┘
```

### 2.2 Power Supply to LilyGO T-Display-S3

| LilyGO Pin | Connects To | Notes |
|---|---|---|
| **5V (GPIO header)** | DC-DC Buck Converter `OUT+` (5.10V) | Alternative to USB-C power |
| **GND** | Common Ground Busbar | Share with STM32 & all sensors |
| **USB-C Port** | 5V USB charger / PC (for programming) | Main programming interface |

> [!TIP]
> Power the LilyGO via the **5V GPIO header pin** from the same DC-DC buck converter that powers the STM32. This keeps the robot battery-powered and untethered during operation.

---

### 2.3 UART2 — STM32 Nucleo Serial Bridge (Primary Connection)

This is the most critical connection: full-duplex JSON command/telemetry bridge.

| LilyGO GPIO | Direction | STM32 Nucleo Pin | Morpho Header | Signal |
|---|---|---|---|---|
| **GPIO17** | LilyGO TX → STM32 RX | **PA3** | CN10 Pin 37 | Motor commands & heartbeat |
| **GPIO18** | STM32 TX → LilyGO RX | **PA2** | CN10 Pin 35 | Sensor telemetry JSON |
| **GND** | Common | **GND** | CN7 Pin 20 | Shared ground (MANDATORY) |

```
  ┌─────────────────────────────────────────────────────────────────┐
  │             UART2 JSON BRIDGE (3.3V — DIRECT, NO DIVIDER)       │
  │                                                                 │
  │  LilyGO GPIO17 (TX) ──────────────────► STM32 PA3 (USART2_RX) │
  │  LilyGO GPIO18 (RX) ◄────────────────── STM32 PA2 (USART2_TX) │
  │  LilyGO GND         ───────────────────  STM32 GND             │
  │                                                                 │
  │  Protocol: JSON strings @ 115200 bps, 8-N-1                    │
  │                                                                 │
  │  LilyGO → STM32 (Motor Command):                               │
  │    {"lm":550,"rm":550}\n    (left PWM, right PWM: 0 to ±999)   │
  │                                                                 │
  │  STM32 → LilyGO (Sensor Telemetry @ 40 Hz):                    │
  │    {"f":124.5,"b":180.2,"l":85.0,"r":92.3,"yaw":0.00,          │
  │     "wt":2350,"es":0}\n                                         │
  └─────────────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> Both the LilyGO ESP32-S3 and STM32 Nucleo operate at **3.3V logic**. Connect TX to RX directly with Dupont wires — **no voltage dividers, no level shifters needed**.

---

### 2.4 DFPlayer Mini — Voice Guidance Module

The DFPlayer Mini is a standalone MP3 player module. Store pre-recorded multilingual prompts on a microSD card.

#### Wiring DFPlayer Mini to LilyGO:

| DFPlayer Pin | Connects To | Notes |
|---|---|---|
| **VCC** | 5V rail | 5V power (from buck converter) |
| **GND** | Common GND | Ground |
| **RX** | LilyGO **GPIO43** (UART1_TX) | Receives play commands |
| **TX** | LilyGO **GPIO44** (UART1_RX) | Optional ACK/status |
| **SPK_1** | Speaker (+) terminal | Direct to 3W speaker |
| **SPK_2** | Speaker (−) terminal | Direct to 3W speaker |

> [!NOTE]
> The DFPlayer Mini has a built-in 3W mono amplifier. Connect a 3Ω–8Ω speaker directly to `SPK_1` and `SPK_2` without an external PAM8403 amplifier. This simplifies the wiring compared to the previous Raspberry Pi setup.

```
  DFPlayer Mini:
  ┌──────────────────────────────────────────────┐
  │  VCC ──► 5V Rail                             │
  │  GND ──► Common GND                          │
  │  RX  ──► LilyGO GPIO43 (UART1_TX)            │
  │  TX  ──► LilyGO GPIO44 (UART1_RX) [optional] │
  │  SPK_1 ──► 3W Speaker (+)                    │
  │  SPK_2 ──► 3W Speaker (−)                    │
  └──────────────────────────────────────────────┘
```

#### microSD Card Track Layout (FAT32 formatted):
```
  microSD Root:
  └── mp3/
      ├── 0001.mp3  — "Welcome! Please place luggage on the tray."
      ├── 0002.mp3  — "Luggage detected. Starting navigation."
      ├── 0003.mp3  — "Route planned. Commencing navigation."
      ├── 0004.mp3  — "Obstacle detected. Pausing for safety."
      ├── 0005.mp3  — "We have arrived at your coach. Please collect luggage."
      ├── 0006.mp3  — "Thank you. Returning to entrance dock."
      ├── 0007.mp3  — "Overload warning! Please reduce luggage weight."
      ├── 0008.mp3  — "Passing Main Concourse Hall."
      ├── 0009.mp3  — "Passing Elevator Lobby."
      └── 0010.mp3  — "Passing Platform 5."
```

---

### 2.5 Onboard TFT Display (No External Wiring Needed)

The LilyGO T-Display-S3 has the ST7789 TFT display **built directly onto the PCB** — no SPI wiring, no extra connections. The display is driven by the TFT_eSPI library configured for this board.

**Configure `User_Setup_Select.h` in TFT_eSPI library:**
```cpp
// In Arduino/libraries/TFT_eSPI/User_Setup_Select.h:
// Comment out the default setup and uncomment:
#include <User_Setups/Setup206_LilyGo_T_Display_S3.h>
```

---

### 2.6 Onboard Buttons (Passenger Input)

| Button | GPIO | Function in RailBot |
|---|---|---|
| **BTN_LEFT** (BOOT) | GPIO0 | Menu scroll left / Cancel |
| **BTN_RIGHT** | GPIO14 | Confirm / Start Journey |

Wired internally to the board — **no external connections required**.

---

### 2.7 Complete External Wiring Summary

```
══════════════════════════════════════════════════════════════════
   LILYGO T-DISPLAY-S3  ──  EXTERNAL WIRE CONNECTIONS ONLY
══════════════════════════════════════════════════════════════════

  5V      ──► DC-DC Buck OUT+ (5.10V)
  GND     ──► Common Ground Busbar

  GPIO17  ──► STM32 PA3 / CN10-37  (UART2 TX → STM32 RX)
  GPIO18  ◄── STM32 PA2 / CN10-35  (UART2 RX ← STM32 TX)

  GPIO43  ──► DFPlayer Mini RX     (UART1 TX → DFPlayer)
  GPIO44  ◄── DFPlayer Mini TX     (UART1 RX ← DFPlayer, optional)

══════════════════════════════════════════════════════════════════
   THAT'S ALL! Only 6 external wires needed.
   BLE scanning, TFT display, buttons, WiFi — all onboard.
══════════════════════════════════════════════════════════════════
```

---

## 3. Arduino IDE Setup for LilyGO T-Display-S3

### Step 1: Install ESP32-S3 Board Support

1. Open **Arduino IDE 2.x**.
2. Go to **File → Preferences**.
3. Add this URL to **Additional Boards Manager URLs**:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Go to **Tools → Board → Boards Manager**.
5. Search **`esp32`** and install **ESP32 by Espressif Systems** (version 2.0.14 or later).

### Step 2: Select the Correct Board

```
Tools → Board → ESP32 Arduino → LilyGo T-Display-S3
  — OR —
Tools → Board → ESP32 Arduino → ESP32S3 Dev Module
  (then set Flash Size: 16MB, PSRAM: OPI PSRAM)
```

**Required Tool Settings:**
| Setting | Value |
|---|---|
| Board | LilyGo T-Display-S3 / ESP32S3 Dev Module |
| Upload Speed | 921600 |
| CPU Frequency | 240 MHz |
| Flash Mode | QIO 80MHz |
| Flash Size | 16MB (128Mb) |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |
| PSRAM | OPI PSRAM |
| Port | COMx (device manager to find correct port) |

### Step 3: Install Required Libraries

Go to **Tools → Manage Libraries** and install:

| Library Name | Version | Purpose |
|---|---|---|
| **TFT_eSPI** | ≥2.5.43 | ST7789 TFT display driver |
| **ArduinoJson** | ≥6.21.0 | JSON parsing (STM32 telemetry) |
| **NimBLE-Arduino** | ≥1.4.1 | BLE 5.0 iBeacon scanning |
| **PubSubClient** | ≥2.8.0 | MQTT telemetry publishing |
| **DFRobotDFPlayerMini** | ≥1.0.6 | DFPlayer MP3 voice module |

### Step 4: Configure TFT_eSPI for LilyGO T-Display-S3

After installing TFT_eSPI, edit:
`C:\Users\<User>\Documents\Arduino\libraries\TFT_eSPI\User_Setup_Select.h`

```cpp
// Comment out the default:
// #include <User_Setup.h>

// Uncomment this line:
#include <User_Setups/Setup206_LilyGo_T_Display_S3.h>
```

> [!WARNING]
> If `Setup206_LilyGo_T_Display_S3.h` does not exist in your TFT_eSPI version, manually configure `User_Setup.h`:
> ```cpp
> #define ST7789_DRIVER
> #define TFT_WIDTH  170
> #define TFT_HEIGHT 320
> #define TFT_MISO   -1
> #define TFT_MOSI   38
> #define TFT_SCLK   40
> #define TFT_CS     12
> #define TFT_DC     11
> #define TFT_RST    13
> #define TFT_BL     15
> #define TFT_BACKLIGHT_ON HIGH
> ```

---

## 4. ESP32-S3 iBeacon Navigation Code

The complete production Arduino code is saved at:
```
embedded/esp32s3_lilygo/navigation_manager.ino
```

### Key Code Sections Summary

| Section | Function |
|---|---|
| `KalmanFilter` struct | 1D Kalman filter for RSSI noise suppression |
| `findPath()` | Lightweight A* algorithm on `NODES[]` and `EDGES[]` graphs |
| `readSTM32()` | Reads JSON telemetry from STM32 over UART2 |
| `sendMotorCommand()` | Sends `{"lm":X,"rm":Y}` to STM32 over UART2 |
| `displayTelemetry()` | Renders live sensor data on TFT display |
| `AdvertisedDeviceCallbacks` | NimBLE callback — captures RSSI from each beacon |
| `startJourney()` | Main journey state machine controller |
| `executeNavigationStep()` | Drives one waypoint, checks obstacles, advances path |
| `publishTelemetry()` | Sends JSON telemetry to MQTT broker |
| `speakTrack()` | Plays MP3 track number via DFPlayer Mini |

---

## 5. ESP32 iBeacon Station Nodes Code (Unchanged)

The 3× **ESP32-WROOM-32** iBeacon transmitters deployed at station landmarks remain exactly the same as before. Flash each with the **Arduino IDE** (board: *ESP32 Dev Module*):

```cpp
/**
 * =============================================================================
 * RailBot ESP32 iBeacon Transmitter (Station Landmark Node)
 * Hardware: ESP32-WROOM-32D Development Board
 * Flash using Arduino IDE → Tools → Board: "ESP32 Dev Module"
 * =============================================================================
 * CHANGE BEACON_MINOR for each beacon:
 *   1 = Station Entrance (B01)
 *   2 = Elevator Lobby   (B02)
 *   3 = Platform 5       (B03)
 * =============================================================================
 */

#include "sys/time.h"
#include <BLEBeacon.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>

#define BEACON_UUID   "fda50693-a4e2-4fb1-afcf-c6eb07647825"
#define BEACON_MAJOR  1
#define BEACON_MINOR  1    // ← CHANGE THIS: 1=Entrance, 2=Elevator, 3=Platform5
#define BEACON_NAME   "RailBot-Beacon-B01"  // ← CHANGE to B02 / B03
#define TX_POWER_MEASURED -59

BLEAdvertising *pAdvertising;

void setBeacon() {
  BLEBeacon oBeacon = BLEBeacon();
  oBeacon.setManufacturerId(0x4C00);
  BLEUUID bleUUID = BLEUUID(BEACON_UUID);
  bleUUID = bleUUID.to128();
  oBeacon.setProximityUUID(bleUUID);
  oBeacon.setMajor(BEACON_MAJOR);
  oBeacon.setMinor(BEACON_MINOR);
  oBeacon.setSignalPower(TX_POWER_MEASURED);
  BLEAdvertisementData oData, oScan;
  oData.setFlags(0x04);
  std::string sData = "";
  sData += (char)26; sData += (char)0xFF;
  sData += oBeacon.getData();
  oData.addData(sData);
  oScan.setName(BEACON_NAME);
  pAdvertising->setAdvertisementData(oData);
  pAdvertising->setScanResponseData(oScan);
  pAdvertising->setAdvertisementType(ADV_TYPE_NONCONN_IND);
}

void setup() {
  Serial.begin(115200);
  BLEDevice::init(BEACON_NAME);
  pAdvertising = BLEDevice::getAdvertising();
  setBeacon();
  pAdvertising->start();
  Serial.println("RailBot iBeacon active!");
}

void loop() { delay(5000); }
```

---

## 6. Voice Audio File Preparation

### Recording / Generating MP3 Audio Files

You can generate the MP3 audio files using free online TTS tools:

1. **Online TTS (English):** Visit [ttsmp3.com](https://ttsmp3.com) or [ttsfree.com](https://ttsfree.com)
2. **Hindi prompts:** Use Google Translate TTS or any Hindi TTS engine
3. **Save files** in `128kbps MP3` format, rename sequentially:

| File Name | English Script | Hindi Script |
|---|---|---|
| `0001.mp3` | "Welcome! Please place your luggage on the platform tray." | "कृपया अपना सामान ऊपर रखें।" |
| `0002.mp3` | "Luggage detected. Starting your journey now." | "सामान मिला। यात्रा शुरू हो रही है।" |
| `0003.mp3` | "Route planned via accessible path. Commencing navigation." | "रास्ता तैयार है। नेविगेशन शुरू।" |
| `0004.mp3` | "Obstacle detected on pathway. Pausing for safety." | "रास्ते में बाधा है। रुक रहे हैं।" |
| `0005.mp3` | "We have arrived at your coach. Please collect your luggage." | "आपका कोच आ गया। सामान उठा लें।" |
| `0006.mp3` | "Thank you for using RailBot. Returning to entrance dock." | "RailBot का धन्यवाद। वापस जा रहे हैं।" |
| `0007.mp3` | "Overload warning! Please reduce luggage weight." | "अधिक वजन! सामान कम करें।" |
| `0008.mp3` | "Passing Main Concourse Hall." | "मुख्य हॉल से गुजर रहे हैं।" |
| `0009.mp3` | "Passing Elevator Lobby." | "लिफ्ट लॉबी से गुजर रहे हैं।" |
| `0010.mp3` | "Arriving at Platform 5." | "प्लेटफॉर्म 5 पर पहुँच रहे हैं।" |

### Copying to microSD:
1. Format microSD card as **FAT32** (max 32GB).
2. Create a folder named exactly **`mp3`** in the root.
3. Copy all 10 files into the `mp3/` folder.
4. Insert microSD into the DFPlayer Mini module's slot.

---

## 7. Subsystem Verification & Testing

### Test 1: TFT Display (Standalone)
```cpp
// Quick TFT test — paste in Arduino IDE
#include <TFT_eSPI.h>
TFT_eSPI tft = TFT_eSPI();
void setup() {
  tft.init(); tft.setRotation(0); tft.fillScreen(TFT_BLUE);
  tft.setTextColor(TFT_WHITE); tft.setTextSize(2);
  tft.setCursor(10, 50); tft.print("TFT OK!");
}
void loop() {}
```
**Expected:** Blue screen with white "TFT OK!" text.

### Test 2: STM32 Serial Bridge
```cpp
// Add to loop() temporarily to test UART2:
void loop() {
  stm32Serial.println("PING");
  if (stm32Serial.available()) {
    Serial.println(stm32Serial.readStringUntil('\n'));
  }
  delay(1000);
}
```
**Expected:** STM32 responds with JSON telemetry lines on Serial Monitor.

### Test 3: BLE Beacon Detection
```cpp
// In Arduino Serial Monitor after flashing full code:
// You should see lines like:
// [BLE] RailBot-Beacon-B01: raw=-67dBm filtered=-66.2dBm dist≈2.1m
// [BLE] RailBot-Beacon-B02: raw=-75dBm filtered=-74.5dBm dist≈4.8m
```
**Expected:** At least one beacon visible if ESP32 beacons are powered and flashed.

### Test 4: DFPlayer Mini Voice
```cpp
// Add this to setup() temporarily:
delay(2000);
dfPlayer.play(1);  // Should play track 0001.mp3
```
**Expected:** "Welcome! Please place your luggage..." plays from speaker.

### Test 5: Button Input
```cpp
// In loop():
if (!digitalRead(14)) Serial.println("RIGHT BUTTON PRESSED");
if (!digitalRead(0))  Serial.println("LEFT BUTTON PRESSED");
```
**Expected:** Serial Monitor shows button press messages.

### Test 6: WiFi + MQTT
```cpp
// In Serial Monitor after WiFi connects:
// [WiFi] Connected! IP: 192.168.1.xxx
// [MQTT] Publishing telemetry...
```
**Expected:** Messages visible on HiveMQ MQTT explorer at topic `railbot/telemetry`.

---

## 8. Programming & Flashing Steps

1. **Connect** LilyGO T-Display-S3 to your PC via **USB-C cable**.
2. **Open Arduino IDE 2.x**.
3. **Open** `embedded/esp32s3_lilygo/navigation_manager.ino`.
4. **Update WiFi credentials** at the top:
   ```cpp
   #define WIFI_SSID  "YourNetworkSSID"
   #define WIFI_PASS  "YourPassword"
   ```
5. **Select Board:** `Tools → Board → LilyGo T-Display-S3` (or `ESP32S3 Dev Module`).
6. **Select Port:** `Tools → Port → COMx` (the LilyGO USB-C port).
7. **Click Upload** (right arrow button, or `Ctrl+U`).
8. **Watch Serial Monitor** at **115200 baud** for boot messages.

> [!TIP]
> If upload fails, hold the **BOOT (BTN_LEFT/GPIO0)** button while clicking Upload to force the ESP32-S3 into bootloader mode.

---

## 9. Auto-Start on Power-Up

The ESP32-S3 runs the Arduino `setup()` and `loop()` functions automatically every time power is applied — **no additional configuration needed** for auto-start. Unlike Raspberry Pi systemd services, the ESP32 is an embedded MCU that boots directly into your code.

**Startup Sequence:**
1. Power on → TFT shows splash screen "RailBot v2.0"
2. WiFi connects (5–10 seconds)
3. BLE scanning starts
4. UART2 to STM32 initialized
5. DFPlayer Mini initialized
6. Display shows: "Press RIGHT to start..."
7. Press RIGHT button → Journey begins

---

## 10. Architecture Comparison: Raspberry Pi 4 vs LilyGO T-Display-S3

| Feature | Raspberry Pi 4 (Old) | LilyGO T-Display-S3 (New) |
|---|---|---|
| **Processor** | Quad-core ARM Cortex-A72 @ 1.5 GHz | Dual-core LX7 @ 240 MHz |
| **RAM** | 4 GB | 512 KB + 2 MB PSRAM |
| **OS** | Linux (Raspberry Pi OS) | Bare-metal Arduino (no OS) |
| **Display** | External 3.5" SPI TFT (26-pin header) | **Built-in 1.9" ST7789 TFT** |
| **BLE** | Bluetooth 5.0 (Linux `bleak` library) | **Onboard BLE 5.0 (NimBLE)** |
| **WiFi** | Onboard (Linux NetworkManager) | **Onboard WiFi 2.4GHz** |
| **Voice** | PAM8403 amp + pyttsx3/gTTS pipeline | **DFPlayer Mini + 3W speaker** |
| **Path Planning** | Python `networkx` A* | **Lightweight A* in C++ on MCU** |
| **Camera** | OV5647 CSI + OpenCV AprilTag | *(Removed — STM32 handles all sensors)* |
| **Power** | 5V 3A via USB-C | **5V via GPIO header pin** |
| **Boot Time** | ~45–60 seconds (Linux boot) | **< 2 seconds** |
| **Cost** | ₹6,800 | **₹1,200–₹1,800** |
| **Wiring** | Complex (26-pin display, CSI ribbon) | **6 external wires only** |
| **Programming** | Python scripts + systemd service | **Arduino IDE (.ino file)** |
