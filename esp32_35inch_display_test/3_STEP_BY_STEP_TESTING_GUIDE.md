# 🧪 Step-by-Step Testing Guide — Standard ESP32 + 3.5" RPi Display

Follow these **4 test stages in exact order**. Do not jump to Stage 4 until Stages 1 and 2 pass cleanly!

---

## Stage 1: Desk Test — Display & Touch Only (5 Minutes)
**Goal:** Verify your 9 SPI jumper wires and `TFT_eSPI` configuration work before adding Wi-Fi, BLE, or motors.

1. Connect **ONLY** the 3.5" RPi Display to the Standard ESP32 using `1_COMPLETE_CONNECTIONS_AND_WIRING.md`.
2. Plug the ESP32 into your laptop via USB (no battery, no STM32 connected yet).
3. Open `esp32_35inch_display_test/display_only_test/display_only_test.ino` in Arduino IDE.
4. Set **Board:** `ESP32 Dev Module`, **Partition Scheme:** `Huge APP (3MB No OTA/1MB SPIFFS)`.
5. Click **Upload**.
6. **Expected Result:**
   - The 480×320 screen turns dark slate/black with a pink-violet RailBot header bar.
   - Three big touch buttons appear: **`START`**, **`FOLLOW-ME`**, and **`E-STOP`**.
   - Tap anywhere on the screen with your finger or stylus → a glowing dot appears and Serial Monitor (115200) prints `Touch X=..., Y=...`.

> **If screen stays white:** Check the 9 wires (`MOSI=23, MISO=19, SCLK=18, CS=5, DC=27, RST=4`) and verify `User_Setup_Select.h` selects `Setup5_RPi_ILI9486.h`.

---

## Stage 2: Upload Full Robot Navigation Code (ESP32)
1. Open `esp32_35inch_display_test/esp32_35inch_navigation/esp32_35inch_navigation.ino`.
2. Edit lines 27–29 with your Phone Hotspot / Wi-Fi credentials:
   ```cpp
   #define WIFI_SSID     "RobotPhoneAP"
   #define WIFI_PASS     "robot2023"
   #define PHONE_AI_URL  "http://192.168.43.1:5000"
   ```
3. Click **Upload**.
4. Open Serial Monitor at `115200` baud:
   - You should see `[WiFi] Connected!`, `[BLE] NimBLE scan started`, and the big 480×320 dashboard appear on your 3.5" LCD.

---

## Stage 3: Connect STM32 + Phone AI Server (No Motors / Wheels Off Ground)
1. Unplug USB from ESP32.
2. Wire the UART2 bridge (`STM32 PA2 → ESP32 GPIO16`, `ESP32 GPIO17 → STM32 PA3`, `GND ↔ GND`).
3. Start your Android phone Hotspot (`RobotPhoneAP`) and run `python app.py` in `ai_vision_server/`.
4. Calibrate your Buck Converter to **5.10 V** (verify with multimeter!) and power the STM32 + ESP32 + Display.
5. **Expected Result on 3.5" LCD:**
   - Front / Left / Right / Rear ultrasonic values (`F:`, `L:`, `R:`, `B:`) update live every 500 ms.
   - Luggage weight (`Wt:`) and IMU `Yaw:` update live.
   - Hold a wheelchair image or wave in front of the phone camera → **`WC ADAPT: 60%`** badge turns amber/pink!
   - Tap **`FOLLOW-ME`** button on the 3.5" screen (or press GPIO32 button) → status changes to **`FOLLOW_ME`**.

---

## Stage 4: Full Chassis Drive Test
1. Lift the robot slightly or test in an open room with hand near the Emergency Stop switch (`PC13`).
2. Tap **`START`** on the 3.5" touchscreen (or press GPIO33 button).
3. Put ≥ 1.5 kg weight on the luggage tray → Robot plans A* route and drives safely!
4. Place your hand < 25 cm in front of the Front HC-SR04 sensor → Robot halts immediately and screen flashes `OBSTACLE!`.
