# Mobile‑Based AI Vision Integration Guide

**Purpose**: Use your Android phone as a lightweight co‑processor to run YOLOv8 object detection (Item 1) and AprilTag/ArUco visual localisation (Item 5) for the robot. The phone streams video and serves detection results over Wi‑Fi, which the ESP32‑S3 LilyGo board consumes to adjust motor control and localisation.

---

## 1. Prerequisites

| Item | Requirement |
|------|-------------|
| Phone | Android 8 or newer, at least 4 GB RAM. Prefer a device with a dedicated GPU (e.g., Snapdragon 845+). |
| Termux (or Pydroid 3) | Install from Play Store. |
| Python 3.10+ | Managed inside Termux via `pkg install python`. |
| Wi‑Fi hotspot | Phone will act as hotspot; ESP32 connects to it. |
| Power | Phone must stay powered (USB‑C charger or power bank). |
| Packages | `ultralytics`, `flask`, `flask-cors`, `opencv-python`, `pupil‑apriltags`, `numpy`, `requests`. |

## 2. Install Termux & Set Up Environment

```bash
# 1️⃣ Install Termux from Play Store (or F‑Droid) and open it.
# 2️⃣ Update package repos
pkg update -y && pkg upgrade -y

# 3️⃣ Install essential tools
pkg install -y python git clang make libjpeg-turbo

# 4️⃣ (Optional) Install vim / nano for editing
pkg install -y vim

# 5️⃣ Create a virtual environment
python -m venv ~/ai_vision_venv
source ~/ai_vision_venv/bin/activate
```

## 3. Pull the AI‑Vision Server Code

```bash
# From Termux terminal
git clone https://github.com/your‑org/your‑repo.git  # replace with your repo URL
cd your-repo/ai_vision_server
pip install -r requirements.txt
```
> **NOTE**: If you already have the folder locally (it exists in the project workspace), you can copy it to the phone via USB or cloud sync and skip the `git clone` step.

## 4. Create & Run the Flask Server (`app.py`)

Place the following script in `ai_vision_server/app.py` (already present in the repo; you may edit if needed):

```python
from flask import Flask, jsonify, Response
from flask_cors import CORS
import cv2
import numpy as np
from ultralytics import YOLO
from pupil_apriltags import Detector

app = Flask(__name__)
CORS(app)

# Load models once at startup
yolo_model = YOLO('yolov8n.pt')  # nano model (~15 FPS on phone)
# AprilTag detector – uses default tag families
apriltag_detector = Detector(families='tag36h11')

# OpenCV video capture – 0 is the rear camera on most phones
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError('Cannot open camera')

@app.route('/detect')
def detect():
    ret, frame = cap.read()
    if not ret:
        return jsonify(error='no frame')
    results = yolo_model(frame)[0]
    boxes = []
    for r in results.boxes:
        cls = int(r.cls)
        conf = float(r.conf)
        xyxy = r.xyxy.tolist()[0]
        boxes.append({
            'class_id': cls,
            'confidence': conf,
            'bbox': xyxy
        })
    return jsonify(boxes=boxes)

@app.route('/loc')
def locate():
    ret, frame = cap.read()
    if not ret:
        return jsonify(error='no frame')
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    detections = apriltag_detector.detect(gray)
    tags = []
    for d in detections:
        tags.append({
            'id': d.tag_id,
            'center': d.center.tolist(),
            'corners': d.corners.tolist()
        })
    return jsonify(tags=tags)

# MJPEG stream for dashboard preview
def gen_mjpeg():
    while True:
        ret, frame = cap.read()
        if not ret:
            continue
        _, jpeg = cv2.imencode('.jpg', frame)
        frame_bytes = jpeg.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')

@app.route('/stream')
def stream():
    return Response(gen_mjpeg(), mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    # Use 0.0.0.0 to bind to all interfaces (phone hotspot IP)
    app.run(host='0.0.0.0', port=5000, debug=False)
```

Run the server:

```bash
cd ~/your-repo/ai_vision_server
source ~/ai_vision_venv/bin/activate
python app.py &
```
The `&` backgrounds the process; Termux will keep it alive as long as the session remains open. To keep it running after closing the terminal, install `tmux` (`pkg install tmux`) and start the server inside a tmux session.

## 5. Configure the Phone Hotspot

1. Open **Settings → Network & Internet → Hotspot & tethering**.
2. Enable **Wi‑Fi hotspot**.
3. Set **SSID** to `RobotPhoneAP` and **Password** to a strong 8‑character string.
4. Note the **IP address** displayed (usually `192.168.43.1`).
5. Keep the hotspot **ON** while the robot is powered.

## 6. ESP32‑S3 LilyGo – Wi‑Fi & HTTP Client

Edit `embedded/esp32s3_lilygo/navigation_manager/navigation_manager.ino` (or create a new sketch) to include the following logic (excerpt):

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "RobotPhoneAP";          // hotspot SSID
const char* password = "yourPass";          // match hotspot password
const char* phoneIP = "192.168.43.1";       // static IP of phone hotspot

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print('.');
  }
  Serial.println("\nWiFi connected, IP: " + WiFi.localIP().toString());
}

void loop() {
  // 1️⃣ YOLO detection
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(String("http://") + phoneIP + ":5000/detect");
    int httpCode = http.GET();
    if (httpCode == HTTP_CODE_OK) {
      String payload = http.getString();
      StaticJsonDocument<1024> doc; // adjust size if needed
      DeserializationError err = deserializeJson(doc, payload);
      if (!err) {
        JsonArray boxes = doc["boxes"]; // array of detections
        // Example: if a person (class_id 0) is seen, reduce speed
        for (JsonObject box : boxes) {
          int cls = box["class_id"];
          if (cls == 0) { // assuming class 0 == person
            setMotorSpeed(150); // slow down
          }
        }
      }
    }
    http.end();
  }

  // 2️⃣ AprilTag localisation
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(String("http://") + phoneIP + ":5000/loc");
    int httpCode = http.GET();
    if (httpCode == HTTP_CODE_OK) {
      String payload = http.getString();
      StaticJsonDocument<1024> doc;
      deserializeJson(doc, payload);
      JsonArray tags = doc["tags"];
      for (JsonObject tag : tags) {
        // Use tag["id"] and tag["center"] for pose correction
        // Example stub:
        int id = tag["id"];
        Serial.printf("Tag %d detected at %s\n", id, tag["center"].as<const char*>());
      }
    }
    http.end();
  }

  delay(200); // 5 Hz polling – tweak as needed
}
```
> **Tip**: Use `ArduinoJson`'s `StaticJsonDocument` to keep memory usage < 2 KB.

Upload the sketch via Arduino IDE (or VS Code + PlatformIO) to the **ESP32‑S3 LilyGo** board.

## 7. STM32 Board – Power‑Only (no AI)

The STM32 firmware does not need to talk to the phone for AI, but it still requires a stable supply:

| Component | Recommended Voltage |
|-----------|----------------------|
| STM32 core | 3.3 V (via onboard regulator) |
| Motor driver (if separate) | 5 V–12 V (depends on motor) |
| Sensors (e.g., IMU) | 3.3 V |

### Power‑Connection Steps
1. **Battery Set** – Your battery pack outputs **12.3 V**.
2. **Buck Converter** – Use a **DC‑DC buck module** (e.g., LM2596) to step down to **5 V** for the ESP32‑S3 and **3.3 V** for the STM32. Connect the battery + to VIN of the buck, and ground to GND.
3. **Voltage‑Regulator for STM32** – Feed the buck‑converter’s **5 V** into a **3.3 V linear regulator** (e.g., AMS1117‑3.3) or a second buck stage if you need higher efficiency.
4. **Decoupling Capacitors** – Place 0.1 µF ceramic caps near each IC’s V‑CC and GND pins.
5. **Common Ground** – Ensure the battery, buck, ESP32‑S3, and STM32 share a common ground.

If you need a **single‑step** solution, a **5 V‑output buck‑converter** plus a **3.3 V LDO** is simplest and keeps the current draw low.

## 8. Verifying the Integration

1. **Phone** – With the server running, open a browser on any computer on the same hotspot and visit `http://192.168.43.1:5000/stream`. You should see a live MJPEG feed.
2. **ESP32‑S3** – Open Serial Monitor (115200). You should see Wi‑Fi connection logs, followed by JSON payloads (`boxes` and `tags`). Motor speed changes will be printed if a person is detected.
3. **Dashboard** – In your web dashboard (`robot-dashboard`), add an `<img>` tag pointing to the stream URL or embed a small React component that fetches `/detect` periodically.

---

## 9. Troubleshooting

| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| No Wi‑Fi on ESP32 | Wrong SSID/PASS or hotspot turned off | Re‑check hotspot settings, ensure ESP32 power is stable |
| HTTP 404 /timeout | Phone IP changed (some Android versions randomise) | Set a **static IP** for the hotspot (use a root app like `Wifi Assistant`) or script to read the IP from `adb shell ip addr` and update the sketch |
| High latency (>500 ms) | Phone CPU throttling | Keep phone plugged in, disable battery‑saving for Termux, enable `wakelock` (`termux-wake-lock`) |
| Battery voltage too high for ESP32 | Directly feeding 12 V into ESP32 | Use buck converter as described; do **not** connect battery directly |
| YOLO model fails to load | Missing `yolov8n.pt` file | Download from Ultralytics (`yolo model export yolov8n.pt`) and place in the same folder as `app.py` |

---

## 10. Next Steps (Optional Enhancements)
- **Quantise the YOLO model** (`onnxruntime` + `int8`) to improve FPS.
- **Edge‑TPU** (Coral) for even faster inference if the phone is a bottleneck.
- **TLS / Authentication** – secure the HTTP endpoints with a simple token header.
- **OTA Update** – let the ESP32 download new firmware over the hotspot.

---

*All paths are relative to the repository root. Adjust the `phoneIP` constant if your hotspot uses a different subnet (e.g., `192.168.4.1`).*
