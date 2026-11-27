# Step‑by‑Step Connect & Upload Guide (ESP32‑S3 LilyGo & STM32) 

**Purpose** – Provide concrete, ordered instructions for wiring power, configuring the Android phone as a Wi‑Fi hotspot, flashing firmware to both micro‑controllers, and testing the end‑to‑end AI‑vision loop described in the Mobile‑AI Vision Integration Guide.

---

## 1. Materials
| Item | Suggested Model |
|------|-----------------|
| Android phone | Any Android 8+ with ≥4 GB RAM (GPU preferred) |
| Battery pack | 12.3 V Li‑ion/Li‑poly (the one you currently have) |
| DC‑DC buck converter | Adjustable LM2596 module (12 V → 5 V) |
| 3.3 V regulator | AMS1117‑3.3 or a second buck (5 V → 3.3 V) |
| ESP32‑S3 LilyGo board | `LilyGo TTGO T‑Display‑S3` (or compatible) |
| STM32 board | The project’s STM32‑F4 (as in `embedded/stm32_firmware`) |
| USB‑C cable / power bank | To keep the phone powered during operation |
| Jumper wires / breadboard | For provisional wiring |
| Computer with Arduino IDE (or VS Code + PlatformIO) | To compile & upload sketches |

---

## 2. Power‑Regulation Wiring (Fixing the 12.3 V Battery Output)
1. **Measure battery voltage** – you observed **12.3 V**. This exceeds the safe input of both ESP32‑S3 (max 5 V) and STM32 (3.3 V). → **Never connect the battery directly** to the boards.
2. **Connect the battery (+) to the VIN of an LM2596 buck converter** and the battery (‑) to the GND of the converter.
3. **Adjust the potentiometer** on the LM2596 until the output reads **5.0 V** (use a multimeter).
4. **Feed the 5 V line** to:
   - The VIN pin of the ESP32‑S3 (or its 5 V header).
   - The input of a 3.3 V LDO (AMS1117‑3.3). Connect the LDO output to the STM32 VDD pin.
5. **Common ground** – Tie the battery‑ground, buck‑ground, ESP32‑S3 GND, and STM32 GND together.
6. **Decoupling** – Place a 0.1 µF ceramic capacitor within 5 mm of each VCC pin on both boards.

> **Result:** The battery now supplies a stable 5 V for ESP32‑S3 and a regulated 3.3 V for STM32, eliminating over‑voltage risk.

---

## 3. Android Phone Setup (Wi‑Fi Hotspot & AI Server)
1. Install **Termux** from Play Store.
2. Follow the **Mobile‑AI Vision Integration Guide** (see `MOBILE_AI_VISION_INTEGRATION_GUIDE.md`) to:
   - Install Python, create a virtual environment, and install `requirements.txt`.
   - Place `ai_vision_server/app.py` and `yolov8n.pt` in the same folder.
   - Start the Flask server (`python app.py &`).
3. Enable the **Wi‑Fi hotspot**:
   - SSID: `RobotPhoneAP`
   - Password: `robot2023` (or any 8‑char string).
   - Record the **hotspot IP** (usually `192.168.43.1`).
4. Keep the phone **plugged into a charger** (or a power bank) and acquire a **wake lock** (`termux-wake-lock`) to prevent sleep.

---

## 4. Flashing the ESP32‑S3 LilyGo (Navigation Manager)
1. **Open Arduino IDE** (or VS Code + PlatformIO).
2. **Board setup** – Select **"ESP32S3 Dev Module"** (or the specific LilyGo board). Ensure the **Arduino core for ESP32** is installed (via Boards Manager).
3. **Copy the sketch** – Open `embedded/esp32s3_lilygo/navigation_manager/navigation_manager.ino`.
4. **Update Wi‑Fi credentials** in the sketch:
   ```cpp
   const char* ssid = "RobotPhoneAP";   // hotspot SSID
   const char* password = "robot2023"; // hotspot password
   const char* phoneIP = "192.168.43.1"; // static hotspot IP
   ```
5. **Add the HTTP client code** – see the snippet added in the guide (the sketch already contains it after this edit).
6. **Connect the board** to the PC via USB‑C.
7. **Select the correct COM port** and click **Upload**.
8. **Open Serial Monitor (115200)** – you should see Wi‑Fi connection logs and periodic JSON payloads from `/detect` and `/loc`.

---

## 5. Flashing the STM32 Firmware (Power‑Only Board)
1. Open **STM32CubeIDE** (or your preferred tool).
2. Load the project located at `embedded/stm32_firmware/` – the main `.c` files are already present.
3. **No AI changes are required**; ensure the firmware compiles.
4. Connect the STM32 board via **ST‑Link**.
5. Build and **Program** the device.
6. Verify with a simple **printf** over UART to confirm the board runs.

---

## 6. End‑to‑End Test
1. Power the battery → buck converter → both boards.
2. Turn on the phone hotspot and start the Flask AI server.
3. Verify ESP32‑S3 prints JSON detections and changes motor PWM (you can watch the PWM value in Serial output).
4. On a laptop/PC linked to the same hotspot, open `http://192.168.43.1:5000/stream` – you should see the live camera feed.
5. In the robot‑dashboard web UI, add an `<img src="http://192.168.43.1:5000/stream">` component (or use the existing `CameraFeedPage.jsx`). The feed should appear.
6. Move a person or an AprilTag in front of the phone camera:
   - **Person detected** → ESP32 reduces motor speed (see `setMotorSpeed`).
   - **Tag detected** → ESP32 prints tag ID and centre coordinates; you can later incorporate pose correction.
7. If any step fails, consult the **Troubleshooting** table in `MOBILE_AI_VISION_INTEGRATION_GUIDE.md`.

---

## 7. Quick Checklist (Copy‑Paste for Your Notebook)
```
[ ] Battery → LM2596 (12 V→5 V) → 3.3 V LDO
[ ] Common ground for all modules
[ ] Phone: install Termux, set up venv, run `app.py`
[ ] Phone hotspot SSID/Password set, note IP
[ ] ESP32‑S3 sketch updated with Wi‑Fi credentials
[ ] ESP32‑S3 flashed, Serial shows JSON
[ ] STM32 firmware flashed
[ ] Dashboard displays MJPEG stream
[ ] Verify motor PWM reacts to person detection
```

---

**All file paths are relative to the repository root.** Adjust `phoneIP` if your hotspot uses a different subnet (e.g., `192.168.4.1`).

---

*Created on $(Get-Date -Format "yyyy‑MM‑dd") – keep this guide alongside the other documentation files.*
