# 🚀 FILE 7: Step-by-Step Guide — Unique Features & Dedicated Customer App
## Autonomous Passenger-Assistance Robot (Team G42 — ECE KARE)

This guide gives you the exact step-by-step actions to run and test all **6 new unique features** plus the **dedicated Customer App (`customer-app/`)**.

---

## 📋 Overview of New Features Added

| # | Feature | Where It Runs | Extra Hardware Needed? |
|---|---|---|---|
| 1 | **Wheelchair / Elderly Detection → Speed Adaptation** | Phone (`app.py`) + ESP32-S3 | ❌ None (uses phone camera) |
| 2 | **Indoor SLAM-Lite (24×24 Occupancy Grid)** | ESP32-S3 + Ops Dashboard | ❌ None (uses 4× HC-SR04 + IMU) |
| 3 | **Battery Health & Remaining Time Estimation** | Ops Dashboard Only (`BatteryHealthPanel.jsx`) | ❌ None (dashboard-only model) |
| 4 | **Multilingual Real-Time TTS (EN / HI / TA)** | Phone (`app.py`) + Customer App + Dashboard | ❌ None |
| 5 | **Follow-Me Mode (Person Tracking)** | Phone (`app.py`) + ESP32-S3 | ❌ None |
| 6 | **QR-Code Ticket Scanning** | Phone (`app.py`) + Customer App | ❌ None |
| 7 | **Dedicated Customer App (`customer-app/`)** | Standalone Mobile Web App (Port `5174`) | 📱 Any phone / browser |

---

## STEP 1: Update & Start the Phone AI Vision Server (`ai_vision_server/`)

1. Open **Termux** on your Android phone.
2. Activate your virtual environment and install the new packages (`pyttsx3`, `gTTS`, `pyzbar`):
   ```bash
   source ~/ai_vision_venv/bin/activate
   cd ~/project_cap_esplilygo/ai_vision_server
   pip install -r requirements.txt
   ```
3. Make sure your phone **Wi-Fi Hotspot** is ON:
   - **SSID:** `RobotPhoneAP`
   - **Password:** `robot2023`
   - **Hotspot IP:** `192.168.43.1`
4. Start the upgraded Flask AI server:
   ```bash
   termux-wake-lock
   python app.py
   ```
5. Verify in a browser on your laptop (connected to `RobotPhoneAP`):
   - `http://192.168.43.1:5000/status` → returns JSON with `recommended_pwm`, `follow_me`, `wheelchair_detected`, `last_ticket`.
   - `http://192.168.43.1:5000/stream` → live MJPEG camera feed with bounding boxes & HUD.

---

## STEP 2: Upload Updated ESP32-S3 Firmware (`navigation_manager.ino`)

The updated firmware in `embedded/esp32s3_lilygo/navigation_manager/navigation_manager.ino` now includes:
- `pollPhoneAIVision()` — fetches `/detect` every 300 ms
- **Wheelchair Speed Adaptation** — automatically drops motor PWM from `550` (`SPEED_NORMAL`) to `330` (`SPEED_ADAPTED`, 40% reduction)
- **Follow-Me Mode** — press **LEFT button (`GPIO0`)** on the LilyGO (or toggle from Customer App) to enter `STATE_FOLLOW_ME`
- **Indoor SLAM-Lite** — updates `slamGrid[24][24]` (576 bytes) from 4× HC-SR04 + IMU yaw + AprilTag `/loc` anchors, and publishes to MQTT topic `railbot/slam`

**Upload Steps:**
1. Open `embedded/esp32s3_lilygo/navigation_manager/navigation_manager.ino` in **Arduino IDE 2.x**.
2. Confirm `WIFI_SSID` = `"RobotPhoneAP"`, `WIFI_PASS` = `"robot2023"`, and `PHONE_AI_URL` = `"http://192.168.43.1:5000"`.
3. Connect LilyGO T-Display-S3 via **USB-C** (disconnect battery power first!).
4. Select **Board: `ESP32S3 Dev Module`**, **PSRAM: `OPI PSRAM`**, **USB CDC On Boot: `Enabled`**.
5. Click **Upload** and open **Serial Monitor (115200 baud)** to verify Wi-Fi + AI polling logs.

---

## STEP 3: Start the MERN Backend Server (`server/`)

1. Open a terminal in `server/`:
   ```bash
   cd server
   npm install
   npm start
   ```
2. The backend runs on `http://localhost:5000` (with MongoDB or automatic in-memory fallback) and now serves:
   - `/api/tickets`
   - `/api/ai-status`
   - `/api/slam`
   - `/api/customer/request`

---

## STEP 4: Start the Operator & Technician Dashboard (`robot-dashboard/`)

1. Open a second terminal in `robot-dashboard/`:
   ```bash
   cd robot-dashboard
   npm install
   npm run dev
   ```
2. Open `http://localhost:5173` in your browser.
3. Explore the new panels in the left sidebar:
   - **🧭 Indoor SLAM-Lite**: Watch the 24×24 occupancy grid build walls and free corridors in real time.
   - **🔋 Battery Health**: View **Dashboard-Only** State of Charge (SoC%), **Estimated Remaining Runtime (hrs/mins)**, total current draw, 3S3P cell group balance, and projected discharge curve.
   - **📷 Live Camera & AI**: Toggle **Live Phone MJPEG ON**, test **Wheelchair Adapt (60% PWM)**, toggle **Follow-Me**, and broadcast **Multilingual TTS (English / हिंदी / தமிழ்)**.

---

## STEP 5: Launch the Dedicated Customer App (`customer-app/`)

1. Open a third terminal in `customer-app/`:
   ```bash
   cd customer-app
   npm install
   npm run dev
   ```
2. Open **`http://localhost:5174`** on your phone (connected to the same Wi-Fi/hotspot) or laptop browser.
3. **How a Passenger Uses It:**
   - **Language Bar**: Tap `English`, `हिंदी`, or `தமிழ்` at the top — all UI text and TTS voice announcements switch instantly.
   - **QR Ticket Tab**: Tap **QR Ticket** → open the camera to scan an IRCTC QR code, paste QR text, or tap a quick sample ticket to auto-fill Train #, Platform, and Coach.
   - **Wheelchair / Elderly Priority**: Toggle **ON (60%)** to force gentle 40%-reduced speed and accessible ramp routing.
   - **Follow-Me Mode**: Toggle **ACTIVE** so the robot tracks and follows the passenger at ~1.5 m.
   - **Request Robot Assistance**: Tap the main gradient button to dispatch Unit `#RB-01` and switch to **Live Track** with ETA and Emergency Stop.

---

## STEP 6: Quick Demo Script for Evaluators / Viva

Run through this 2-minute live demo sequence:
1. Open **Customer App (`:5174`)**, switch language to **हिंदी** or **தமிழ்**, and tap **Play Voice Announcement**.
2. Scan/load Train `#12626` (Platform 5, Coach S3) in **QR Ticket**.
3. Toggle **Wheelchair Priority ON** and tap **Request Robot Assistance**.
4. Switch to **Ops Dashboard (`:5173`)**:
   - Show **Indoor SLAM-Lite** mapping the corridor walls.
   - Show **Battery Health** displaying remaining runtime (`e.g. 2h 45m`) and 3S cell balance.
   - Show **Live Camera & AI** with Wheelchair 60% speed adaptation & Follow-Me tracking.
