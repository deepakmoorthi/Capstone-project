# 🤖📱 AI VISION MODULE — Phone Camera + YOLOv8 + AprilTag Localization
## Step-by-Step Setup & Integration Guide
### Team G42 · ECE · Kalasalingam Academy of Research and Education

---

## 📑 Contents
1. [System Architecture](#1-system-architecture)
2. [Phone Setup (IP Webcam App)](#2-phone-setup-ip-webcam-app)
3. [Laptop Setup (Python AI Server)](#3-laptop-setup-python-ai-server)
4. [Printing AprilTag Markers](#4-printing-apriltag-markers)
5. [Connecting ESP32-S3 to the AI Server](#5-connecting-esp32-s3-to-the-ai-server)
6. [Dashboard Live Camera with AI Overlay](#6-dashboard-live-camera-with-ai-overlay)
7. [Testing & Verification](#7-testing--verification)

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        COMPLETE AI VISION PIPELINE                     │
│                                                                         │
│  ┌────────────┐    WiFi MJPEG    ┌──────────────────────────┐           │
│  │   MOBILE   │ ───────────────► │  LAPTOP (Python Server)  │           │
│  │   PHONE    │   Video Stream   │                          │           │
│  │            │                  │  • YOLOv8-nano (6.3 MB)  │           │
│  │  IP Webcam │                  │    Person Detection       │           │
│  │  App       │                  │    Luggage Detection      │           │
│  │            │                  │    Obstacle Alerting      │           │
│  │  Camera    │                  │                          │           │
│  │  facing    │                  │  • AprilTag Detector      │           │
│  │  FORWARD   │                  │    Tag36h11 Family        │           │
│  │  on robot  │                  │    Pose + Distance Est.   │           │
│  └────────────┘                  │    Multi-Tag Trilateration│           │
│                                  │                          │           │
│                                  │  Flask REST API :5055     │           │
│                                  └─────┬────────────┬───────┘           │
│                                        │            │                   │
│                              HTTP GET  │            │  MJPEG Stream     │
│                              /api/vision            │  /api/video_feed  │
│                                        │            │                   │
│                                        ▼            ▼                   │
│                               ┌────────────┐  ┌──────────────┐         │
│                               │  ESP32-S3  │  │ MERN Web     │         │
│                               │  LilyGO    │  │ Dashboard    │         │
│                               │            │  │ (React)      │         │
│                               │  Adjusts:  │  │              │         │
│                               │  • Speed   │  │  Shows:      │         │
│                               │  • Path    │  │  • Live Feed │         │
│                               │  • Alerts  │  │  • Boxes     │         │
│                               └─────┬──────┘  │  • Tag Pos   │         │
│                                     │ UART2   └──────────────┘         │
│                                     ▼                                   │
│                               ┌────────────┐                           │
│                               │   STM32    │                           │
│                               │   Motors   │                           │
│                               └────────────┘                           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Phone Setup (IP Webcam App)

### Step 1: Install the App
1. Open **Google Play Store** on your Android phone.
2. Search for **"IP Webcam"** by Pavel Khlebovich.
3. Install it (free version is sufficient).

### Step 2: Configure the App
1. Open **IP Webcam**.
2. Scroll down and configure:
   - **Video preferences → Resolution**: Select **640×480** (balanced speed/quality).
   - **Video preferences → Quality**: Set to **60%** (reduces bandwidth, faster streaming).
   - **Video preferences → FPS limit**: Set to **15** or **20** FPS.
   - **Audio mode**: Select **Disabled** (we don't need audio).
3. Scroll to the bottom and tap **"Start server"**.
4. The app will display a URL like:
   ```
   http://192.168.43.1:8080
   ```
5. **Note down this IP address** — you'll need it in the next step.

### Step 3: Verify the Stream
1. On your **laptop browser**, open: `http://192.168.43.1:8080/video`
2. You should see a live video feed from the phone camera.
3. If it works in the browser, it will work with the AI server.

> [!IMPORTANT]
> Both the phone and the laptop **must be on the same WiFi network**.
> **Easiest method:** Turn on **Mobile Hotspot** on the phone, and connect the laptop to that hotspot. The IP is typically `192.168.43.1`.

### Step 4: Mount the Phone on the Robot
- Use a **car phone mount clip** or **rubber bands + cardboard bracket**.
- Position: **Phone camera facing forward** (same direction the robot drives).
- Phone screen faces **upward** (passenger can see it).
- Plug in a **USB power cable** to keep the phone charged during operation.

---

## 3. Laptop Setup (Python AI Server)

### Step 1: Install Python Dependencies
Open a terminal/PowerShell and run:
```powershell
cd c:\Users\deepakmoorthi\OneDrive\Pictures\project_cap2\project_cap_esplilygo\ai_vision_server
pip install -r requirements.txt
```

This installs:
- **ultralytics** — YOLOv8 object detection framework
- **opencv-contrib-python** — Computer vision + ArUco/AprilTag support
- **pupil-apriltags** — High-performance AprilTag detector
- **flask** + **flask-cors** — REST API web server

### Step 2: Configure the Phone Camera URL
Open `ai_vision_server.py` and update line 29:
```python
# CHANGE THIS to your phone's IP Webcam URL:
PHONE_CAMERA_URL = "http://192.168.43.1:8080/video"
```

Replace `192.168.43.1` with the actual IP shown in the IP Webcam app.

### Step 3: Start the AI Server
```powershell
cd ai_vision_server
python ai_vision_server.py
```

You should see:
```
╔══════════════════════════════════════════════════════════════╗
║     RAILBOT AI VISION SERVER — YOLOv8 + AprilTag           ║
║     Team G42 · ECE · KARE                                  ║
╚══════════════════════════════════════════════════════════════╝

[YOLO] Loading YOLOv8-nano model...
[YOLO] ✓ Model loaded successfully.
[APRILTAG] ✓ pupil-apriltags detector loaded (tag36h11 family).
[CAM] Connecting to phone camera at:
      http://192.168.43.1:8080/video
[CAM] ✓ Camera stream connected!

[SERVER] Starting REST API on http://0.0.0.0:5055
[SERVER] ESP32-S3 should query: http://<laptop-ip>:5055/api/vision
[SERVER] Dashboard video feed:   http://localhost:5055/api/video_feed
```

### Step 4: Test the API
Open in browser: `http://localhost:5055/api/vision`

You'll see JSON like:
```json
{
  "fps": 12.5,
  "persons": 1,
  "nearest_person_m": 2.34,
  "nearest_person_dir": "center",
  "luggage_visible": 1,
  "obstacle_alert": false,
  "tags_count": 2,
  "nearest_tag_id": 103,
  "nearest_tag_m": 1.85,
  "tag_yaw_offset": 3.2,
  "position": {"x": 10.0, "y": 0.0},
  "zone": "Concourse Zone B"
}
```

---

## 4. Printing AprilTag Markers

Print these **AprilTag tag36h11** markers on **A4 paper** (each 15cm × 15cm). Stick them on station pillars, walls, or signboards at the robot's eye height (~50cm from ground).

### Marker Placement Map
```
Station Map (Top View):

  South Gate (Dock)                                    Platform 5
  ┌──────┐                                            ┌──────┐
  │Tag101│──── Concourse ────── FOB ─────── Ramp ────│Tag108│
  └──────┘  ┌──────┐ ┌──────┐                        └──────┘
            │Tag102│ │Tag103│  ┌──────┐ ┌──────┐ ┌──────┐
            └──────┘ └──────┘  │Tag104│ │Tag105│ │Tag106│
                               └──────┘ └──────┘ └──────┘
                                                   ┌──────┐
                                                   │Tag107│
                                                   └──────┘
```

### How to Generate Printable Tags
1. Visit: https://chev.me/arucogen/
2. Select Dictionary: **AprilTag 36h11**
3. Enter Marker ID: **101** (then 102, 103, etc.)
4. Set Marker Size: **150 mm** (15 cm)
5. Click **Generate** and **Print** each tag.

### Tag ID Assignments (Configured in the Server)
| Tag ID | Location | Coordinates (meters) |
|---|---|---|
| **101** | South Gate (Dock) | X: 0.0, Y: 0.0 |
| **102** | Concourse Zone A | X: 5.0, Y: 0.0 |
| **103** | Concourse Zone B | X: 10.0, Y: 0.0 |
| **104** | FOB Ramp Entry | X: 10.0, Y: 8.0 |
| **105** | Foot Overbridge Mid | X: 15.0, Y: 12.0 |
| **106** | FOB Ramp Exit | X: 20.0, Y: 8.0 |
| **107** | Platform 5 Entry | X: 25.0, Y: 0.0 |
| **108** | Platform 5 Coach S3 | X: 30.0, Y: 0.0 |

> [!TIP]
> You can customize these positions in `ai_vision_server.py` by editing the `APRILTAG_MAP` dictionary (line 38).

---

## 5. Connecting ESP32-S3 to the AI Server

The ESP32-S3 (LilyGO) makes HTTP GET requests to the AI server every 200ms to get detection results.

### Add to `navigation_manager.ino`:

```cpp
#include <HTTPClient.h>
#include <ArduinoJson.h>

// AI Vision Server running on your laptop
const char* AI_SERVER_URL = "http://192.168.43.100:5055/api/vision";
// ^^^ Change to your laptop's IP address on the same WiFi network

unsigned long lastVisionQuery = 0;
const unsigned long VISION_INTERVAL = 250;  // Query every 250ms

// Latest AI results
int   ai_persons        = 0;
float ai_nearest_person = -1;
bool  ai_obstacle_alert = false;
int   ai_nearest_tag    = -1;
float ai_tag_distance   = -1;
float ai_tag_yaw        = 0;
float ai_pos_x          = 0;
float ai_pos_y          = 0;
String ai_zone          = "Unknown";

void queryAIVisionServer() {
    if (WiFi.status() != WL_CONNECTED) return;
    if (millis() - lastVisionQuery < VISION_INTERVAL) return;
    lastVisionQuery = millis();

    HTTPClient http;
    http.begin(AI_SERVER_URL);
    http.setTimeout(200);

    int httpCode = http.GET();
    if (httpCode == 200) {
        String payload = http.getString();

        StaticJsonDocument<1024> doc;
        DeserializationError err = deserializeJson(doc, payload);

        if (!err) {
            ai_persons        = doc["persons"] | 0;
            ai_nearest_person = doc["nearest_person_m"] | -1.0f;
            ai_obstacle_alert = doc["obstacle_alert"] | false;
            ai_nearest_tag    = doc["nearest_tag_id"] | -1;
            ai_tag_distance   = doc["nearest_tag_m"] | -1.0f;
            ai_tag_yaw        = doc["tag_yaw_offset"] | 0.0f;
            ai_pos_x          = doc["position"]["x"] | 0.0f;
            ai_pos_y          = doc["position"]["y"] | 0.0f;
            ai_zone           = doc["zone"] | "Unknown";

            // If AI detects a person very close, reduce motor speed
            if (ai_obstacle_alert && ai_nearest_person > 0 && ai_nearest_person < 1.0) {
                // Slow down to 30% speed
                sendMotorCommand(currentLeftPWM * 0.3, currentRightPWM * 0.3);
            }

            // Use AprilTag position to correct BLE-based localization
            if (ai_nearest_tag > 0 && ai_tag_distance > 0 && ai_tag_distance < 3.0) {
                // Update the robot's internal position estimate
                correctedPosX = ai_pos_x;
                correctedPosY = ai_pos_y;
                currentZone   = ai_zone;
            }
        }
    }
    http.end();
}
```

Then call `queryAIVisionServer()` in your main loop:
```cpp
void loop() {
    // ... existing BLE scan, UART, telemetry code ...

    queryAIVisionServer();  // Add this line

    // ... rest of loop ...
}
```

---

## 6. Dashboard Live Camera with AI Overlay

The MERN dashboard can embed the annotated live video feed directly. The AI server already draws YOLOv8 bounding boxes and AprilTag markers onto the video.

### Update `CameraFeedPage.jsx`:
Replace the SVG station view with the real AI-annotated camera feed:

```jsx
{/* Replace the SVG block with this real video feed: */}
<img
  src="http://localhost:5055/api/video_feed"
  alt="AI Vision Feed — YOLOv8 + AprilTag"
  style={{
    width: '100%',
    height: '500px',
    objectFit: 'cover',
    borderRadius: '8px',
    background: '#0F172A',
  }}
/>
```

---

## 7. Testing & Verification

### Test 1: YOLOv8 Person Detection
1. Start the AI server on your laptop.
2. Stand in front of the phone camera (mounted on robot).
3. Open `http://localhost:5055/api/video_feed` in your browser.
4. You should see **green bounding boxes** around detected persons with labels like `person 0.87`.
5. Check `http://localhost:5055/api/vision` — the JSON should show `"persons": 1`.

### Test 2: AprilTag Localization
1. Print AprilTag #101 (tag36h11 family) on A4 paper.
2. Hold it in front of the phone camera at ~1–2 meter distance.
3. In the video feed, you should see a **green quadrilateral** drawn around the tag with a label `Tag#101 1.85m`.
4. Check `http://localhost:5055/api/localization` — the JSON should show the tag ID, distance, and estimated position.

### Test 3: ESP32-S3 Integration
1. Flash the updated `navigation_manager.ino` to the LilyGO.
2. Open Arduino Serial Monitor at 115200 baud.
3. You should see logs like:
   ```
   [AI] Persons: 1 | Nearest: 2.34m (center)
   [AI] Tag#103 detected at 1.85m | Zone: Concourse Zone B
   [AI] Position: X=10.0 Y=0.0
   ```

### Test 4: Full Demo Walkthrough
1. Place AprilTag markers at known positions along the robot's route.
2. Start a dispatch from the MERN dashboard.
3. As the robot moves, the phone camera:
   - **Detects persons** ahead → robot slows down automatically.
   - **Reads AprilTags** on pillars → corrects its position estimate.
   - **Dashboard shows** live annotated video with bounding boxes and tag markers.

---

## 📂 File Structure After Setup
```
ai_vision_server/
├── ai_vision_server.py     ← Main Python server (runs on laptop)
├── requirements.txt        ← Python dependencies
└── yolov8n.pt             ← Auto-downloaded on first run (6.3 MB)
```

