"""
╔══════════════════════════════════════════════════════════════════════════════╗
║  AI VISION SERVER — YOLOv8 Object Detection + AprilTag Visual Localization  ║
║                                                                              ║
║  Team G42 · ECE · Kalasalingam Academy of Research and Education             ║
║  Autonomous Passenger-Assistance & Luggage Escort Robot                      ║
║                                                                              ║
║  This server runs on your LAPTOP. It:                                        ║
║    1. Pulls live video frames from your PHONE (IP Webcam app over WiFi)      ║
║    2. Runs YOLOv8-nano object detection (persons, luggage, obstacles)        ║
║    3. Runs AprilTag marker detection for visual localization                 ║
║    4. Serves results as a REST API for the ESP32-S3 and MERN dashboard      ║
╚══════════════════════════════════════════════════════════════════════════════╝

Architecture:
  Phone (IP Webcam)  →  This Server (Laptop)  →  ESP32-S3 (Robot)
       MJPEG stream       YOLOv8 + AprilTag        HTTP GET /api/vision
                          Flask REST API            Every 200ms
"""

import cv2
import numpy as np
import threading
import time
import json
import sys
import os
from flask import Flask, jsonify, Response, request
from flask_cors import CORS

# ─── Configuration ────────────────────────────────────────────────────────────

# CHANGE THIS to your phone's IP Webcam URL
# After installing "IP Webcam" on your Android phone and pressing "Start Server",
# the app will display a URL like: http://192.168.43.1:8080
# Use that URL here:
PHONE_CAMERA_URL = "http://192.168.43.1:8080/video"

# If you want to use laptop webcam instead (for testing without phone):
USE_LAPTOP_WEBCAM = False   # Set True to use laptop webcam instead of phone

# Server port (the ESP32-S3 and MERN dashboard will query this)
SERVER_PORT = 5055

# Detection confidence threshold
YOLO_CONFIDENCE = 0.45

# AprilTag configuration
# These are the known positions of AprilTag markers in your station map
# Format: tag_id -> (x_meters, y_meters, zone_name)
APRILTAG_MAP = {
    101: {"x": 0.0,  "y": 0.0,  "zone": "South Gate (Dock)",      "label": "Pillar A"},
    102: {"x": 5.0,  "y": 0.0,  "zone": "Concourse Zone A",       "label": "Pillar B"},
    103: {"x": 10.0, "y": 0.0,  "zone": "Concourse Zone B",       "label": "Pillar C"},
    104: {"x": 10.0, "y": 8.0,  "zone": "FOB Ramp Entry",         "label": "Ramp Base"},
    105: {"x": 15.0, "y": 12.0, "zone": "Foot Overbridge (FOB)",   "label": "FOB Mid"},
    106: {"x": 20.0, "y": 8.0,  "zone": "FOB Ramp Exit",          "label": "Ramp Exit"},
    107: {"x": 25.0, "y": 0.0,  "zone": "Platform 5 Entry",       "label": "P5 Gate"},
    108: {"x": 30.0, "y": 0.0,  "zone": "Platform 5 Coach S3",    "label": "Coach S3"},
}

# AprilTag marker physical size in meters (for distance estimation)
APRILTAG_SIZE_METERS = 0.15   # 15cm × 15cm printed tag

# Camera intrinsic parameters (approximate for typical phone camera)
# You can calibrate these precisely, but these defaults work reasonably well
CAMERA_FOCAL_LENGTH = 800     # Focal length in pixels (approximate)
CAMERA_CENTER_X = 320         # Image center X (640/2)
CAMERA_CENTER_Y = 240         # Image center Y (480/2)

CAMERA_MATRIX = np.array([
    [CAMERA_FOCAL_LENGTH, 0, CAMERA_CENTER_X],
    [0, CAMERA_FOCAL_LENGTH, CAMERA_CENTER_Y],
    [0, 0, 1]
], dtype=np.float64)

DIST_COEFFS = np.zeros(5)  # Assuming no lens distortion


# ─── Global State ─────────────────────────────────────────────────────────────

class VisionState:
    """Thread-safe container for the latest detection results."""
    def __init__(self):
        self.lock = threading.Lock()
        self.frame = None
        self.annotated_frame = None
        self.fps = 0.0
        self.last_update = 0

        # YOLOv8 detections
        self.persons_count = 0
        self.nearest_person_dist = -1       # -1 = no person detected
        self.nearest_person_direction = ""  # "left", "center", "right"
        self.luggage_count = 0
        self.obstacle_alert = False
        self.detections = []

        # AprilTag localization
        self.tags_detected = []
        self.estimated_position = {"x": 0, "y": 0}
        self.estimated_zone = "Unknown"
        self.nearest_tag_id = -1
        self.nearest_tag_distance = -1
        self.nearest_tag_yaw_offset = 0.0

state = VisionState()


# ─── YOLOv8 Object Detection ─────────────────────────────────────────────────

def init_yolo():
    """Load YOLOv8-nano model. Downloads automatically on first run (~6MB)."""
    try:
        from ultralytics import YOLO
        print("[YOLO] Loading YOLOv8-nano model...")
        model = YOLO("yolov8n.pt")  # Nano = fastest, 6.3MB
        print("[YOLO] ✓ Model loaded successfully.")
        return model
    except Exception as e:
        print(f"[YOLO] ✗ Failed to load model: {e}")
        print("[YOLO]   Run: pip install ultralytics")
        return None

def run_yolo_detection(model, frame):
    """Run YOLOv8 inference on a single frame and update global state."""
    if model is None or frame is None:
        return frame

    results = model(frame, conf=YOLO_CONFIDENCE, verbose=False)
    annotated = results[0].plot()  # Frame with bounding boxes drawn

    detections = []
    persons = []
    luggage_count = 0
    frame_h, frame_w = frame.shape[:2]

    for box in results[0].boxes:
        cls_id = int(box.cls)
        cls_name = results[0].names[cls_id]
        conf = float(box.conf)
        x1, y1, x2, y2 = [int(v) for v in box.xyxy[0]]
        cx = (x1 + x2) / 2
        cy = (y1 + y2) / 2
        box_height = y2 - y1

        det = {
            "class": cls_name,
            "confidence": round(conf, 2),
            "bbox": [x1, y1, x2, y2],
            "center_x": int(cx),
            "center_y": int(cy),
        }

        # Estimate rough distance from bounding box height
        # (larger box = closer object)
        if cls_name == "person":
            # Average person height ~1.7m; estimate distance from pixel height
            estimated_dist_m = (1.7 * CAMERA_FOCAL_LENGTH) / max(box_height, 1)
            det["estimated_distance_m"] = round(estimated_dist_m, 2)

            # Direction: left third, center third, right third of frame
            if cx < frame_w * 0.33:
                det["direction"] = "left"
            elif cx > frame_w * 0.66:
                det["direction"] = "right"
            else:
                det["direction"] = "center"

            persons.append(det)

        elif cls_name in ("suitcase", "backpack", "handbag"):
            luggage_count += 1

        detections.append(det)

    # Update global state (thread-safe)
    with state.lock:
        state.detections = detections
        state.persons_count = len(persons)
        state.luggage_count = luggage_count

        if persons:
            nearest = min(persons, key=lambda p: p.get("estimated_distance_m", 999))
            state.nearest_person_dist = nearest.get("estimated_distance_m", -1)
            state.nearest_person_direction = nearest.get("direction", "")
            # Alert if any person is closer than 1.0 meter
            state.obstacle_alert = state.nearest_person_dist < 1.0
        else:
            state.nearest_person_dist = -1
            state.nearest_person_direction = ""
            state.obstacle_alert = False

    return annotated


# ─── AprilTag Visual Localization ─────────────────────────────────────────────

def init_apriltag_detector():
    """Initialize AprilTag detector using pupil-apriltags or OpenCV ArUco."""
    try:
        from pupil_apriltags import Detector
        detector = Detector(
            families="tag36h11",
            nthreads=2,
            quad_decimate=2.0,
            quad_sigma=0.0,
            decode_sharpening=0.25,
        )
        print("[APRILTAG] ✓ pupil-apriltags detector loaded (tag36h11 family).")
        return ("pupil", detector)
    except ImportError:
        print("[APRILTAG] pupil-apriltags not found, falling back to OpenCV ArUco...")

    try:
        aruco_dict = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_APRILTAG_36h11)
        params = cv2.aruco.DetectorParameters()
        detector = cv2.aruco.ArucoDetector(aruco_dict, params)
        print("[APRILTAG] ✓ OpenCV ArUco detector loaded (DICT_APRILTAG_36h11).")
        return ("aruco", detector)
    except Exception:
        print("[APRILTAG] ✗ No AprilTag detector available.")
        print("[APRILTAG]   Run: pip install pupil-apriltags")
        print("[APRILTAG]   Or:  pip install opencv-contrib-python")
        return (None, None)

def run_apriltag_detection(detector_tuple, frame, annotated_frame):
    """Detect AprilTags in the frame and estimate robot position."""
    if detector_tuple[0] is None or frame is None:
        return annotated_frame

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    tags_found = []

    detector_type, detector = detector_tuple

    if detector_type == "pupil":
        # pupil-apriltags detection
        results = detector.detect(
            gray,
            estimate_tag_pose=True,
            camera_params=(CAMERA_FOCAL_LENGTH, CAMERA_FOCAL_LENGTH,
                           CAMERA_CENTER_X, CAMERA_CENTER_Y),
            tag_size=APRILTAG_SIZE_METERS,
        )

        for r in results:
            tag_id = r.tag_id
            corners = r.corners.astype(int)
            center = r.center.astype(int)

            # Pose estimation (translation vector gives distance)
            if r.pose_t is not None:
                tx, ty, tz = r.pose_t.flatten()
                distance_m = float(np.sqrt(tx**2 + ty**2 + tz**2))
                yaw_offset_deg = float(np.degrees(np.arctan2(tx, tz)))
            else:
                distance_m = -1
                yaw_offset_deg = 0

            tag_info = {
                "id": tag_id,
                "distance_m": round(distance_m, 3),
                "yaw_offset_deg": round(yaw_offset_deg, 2),
                "center": [int(center[0]), int(center[1])],
                "known_position": APRILTAG_MAP.get(tag_id, None),
            }
            tags_found.append(tag_info)

            # Draw on annotated frame
            if annotated_frame is not None:
                cv2.polylines(annotated_frame, [corners], True, (0, 255, 0), 3)
                label = f"Tag#{tag_id} {distance_m:.2f}m"
                cv2.putText(annotated_frame, label,
                            (center[0] - 60, center[1] - 15),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

                if tag_id in APRILTAG_MAP:
                    zone = APRILTAG_MAP[tag_id]["label"]
                    cv2.putText(annotated_frame, zone,
                                (center[0] - 40, center[1] + 25),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 200, 255), 2)

    elif detector_type == "aruco":
        # OpenCV ArUco detection
        corners_list, ids, rejected = detector.detectMarkers(gray)

        if ids is not None:
            cv2.aruco.drawDetectedMarkers(annotated_frame, corners_list, ids)

            for i, tag_id in enumerate(ids.flatten()):
                tag_id = int(tag_id)
                corners = corners_list[i][0]
                center = corners.mean(axis=0).astype(int)

                # Estimate pose using solvePnP
                obj_points = np.array([
                    [-APRILTAG_SIZE_METERS/2,  APRILTAG_SIZE_METERS/2, 0],
                    [ APRILTAG_SIZE_METERS/2,  APRILTAG_SIZE_METERS/2, 0],
                    [ APRILTAG_SIZE_METERS/2, -APRILTAG_SIZE_METERS/2, 0],
                    [-APRILTAG_SIZE_METERS/2, -APRILTAG_SIZE_METERS/2, 0],
                ], dtype=np.float64)

                img_points = corners.astype(np.float64)
                success, rvec, tvec = cv2.solvePnP(
                    obj_points, img_points, CAMERA_MATRIX, DIST_COEFFS
                )

                if success:
                    tx, ty, tz = tvec.flatten()
                    distance_m = float(np.sqrt(tx**2 + ty**2 + tz**2))
                    yaw_offset_deg = float(np.degrees(np.arctan2(tx, tz)))
                else:
                    distance_m = -1
                    yaw_offset_deg = 0

                tag_info = {
                    "id": tag_id,
                    "distance_m": round(distance_m, 3),
                    "yaw_offset_deg": round(yaw_offset_deg, 2),
                    "center": [int(center[0]), int(center[1])],
                    "known_position": APRILTAG_MAP.get(tag_id, None),
                }
                tags_found.append(tag_info)

                label = f"Tag#{tag_id} {distance_m:.2f}m"
                cv2.putText(annotated_frame, label,
                            (int(center[0]) - 60, int(center[1]) - 15),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

    # Estimate robot position from detected tags
    estimated_pos = {"x": 0, "y": 0}
    estimated_zone = "Unknown"
    nearest_tag_id = -1
    nearest_tag_distance = -1
    nearest_tag_yaw = 0.0

    if tags_found:
        # Find nearest visible tag
        valid_tags = [t for t in tags_found if t["distance_m"] > 0 and t["known_position"]]
        if valid_tags:
            nearest = min(valid_tags, key=lambda t: t["distance_m"])
            nearest_tag_id = nearest["id"]
            nearest_tag_distance = nearest["distance_m"]
            nearest_tag_yaw = nearest["yaw_offset_deg"]

            # Simple position estimation: use nearest tag's known position
            pos = nearest["known_position"]
            estimated_pos = {"x": pos["x"], "y": pos["y"]}
            estimated_zone = pos.get("zone", APRILTAG_MAP.get(nearest_tag_id, {}).get("zone", "Unknown"))

            # Weighted average position if multiple tags visible
            if len(valid_tags) > 1:
                total_weight = 0
                wx, wy = 0, 0
                for t in valid_tags:
                    if t["known_position"]:
                        weight = 1.0 / max(t["distance_m"], 0.01)
                        wx += t["known_position"]["x"] * weight
                        wy += t["known_position"]["y"] * weight
                        total_weight += weight
                if total_weight > 0:
                    estimated_pos = {
                        "x": round(wx / total_weight, 2),
                        "y": round(wy / total_weight, 2),
                    }

    # Update global state (thread-safe)
    with state.lock:
        state.tags_detected = tags_found
        state.estimated_position = estimated_pos
        state.estimated_zone = estimated_zone
        state.nearest_tag_id = nearest_tag_id
        state.nearest_tag_distance = nearest_tag_distance
        state.nearest_tag_yaw_offset = nearest_tag_yaw

    return annotated_frame


# ─── Main Vision Processing Loop ─────────────────────────────────────────────

def vision_loop(yolo_model, apriltag_detector):
    """Continuously pull frames from the phone camera and run AI inference."""
    print(f"\n{'='*60}")

    if USE_LAPTOP_WEBCAM:
        print("[CAM] Using LAPTOP WEBCAM (device 0)...")
        cap = cv2.VideoCapture(0)
    else:
        print(f"[CAM] Connecting to phone camera at:")
        print(f"      {PHONE_CAMERA_URL}")
        cap = cv2.VideoCapture(PHONE_CAMERA_URL)

    if not cap.isOpened():
        print("[CAM] ✗ FAILED to open camera stream!")
        print("[CAM]   Make sure:")
        print("[CAM]   1. 'IP Webcam' app is running on your phone")
        print("[CAM]   2. Phone and laptop are on the SAME WiFi network")
        print(f"[CAM]   3. URL is correct: {PHONE_CAMERA_URL}")
        print("[CAM]   4. Try opening the URL in your laptop browser first")
        return

    print("[CAM] ✓ Camera stream connected!")
    print(f"{'='*60}\n")

    frame_count = 0
    fps_start = time.time()

    while True:
        ret, frame = cap.read()
        if not ret:
            print("[CAM] Frame grab failed — retrying...")
            time.sleep(0.5)
            if USE_LAPTOP_WEBCAM:
                cap = cv2.VideoCapture(0)
            else:
                cap = cv2.VideoCapture(PHONE_CAMERA_URL)
            continue

        # Resize for faster processing (640×480 is good balance)
        frame = cv2.resize(frame, (640, 480))

        # Run YOLOv8 object detection
        annotated = run_yolo_detection(yolo_model, frame)

        # Run AprilTag localization on the same frame
        annotated = run_apriltag_detection(apriltag_detector, frame, annotated)

        # Update frame in state
        with state.lock:
            state.frame = frame.copy()
            state.annotated_frame = annotated.copy() if annotated is not None else frame.copy()

        # Calculate FPS
        frame_count += 1
        elapsed = time.time() - fps_start
        if elapsed >= 1.0:
            with state.lock:
                state.fps = round(frame_count / elapsed, 1)
            frame_count = 0
            fps_start = time.time()

        state.last_update = time.time()

        # Small sleep to prevent CPU overload
        time.sleep(0.03)  # ~30 FPS max capture rate


# ─── Flask REST API Server ────────────────────────────────────────────────────

app = Flask(__name__)
CORS(app)  # Allow MERN dashboard to call this API


@app.route("/")
def index():
    """Health check."""
    return jsonify({
        "service": "RailBot AI Vision Server",
        "status": "running",
        "fps": state.fps,
        "endpoints": [
            "/api/vision        — Full detection + localization results (for ESP32-S3)",
            "/api/detections     — YOLOv8 object detections only",
            "/api/localization   — AprilTag position estimation only",
            "/api/video_feed     — Live annotated MJPEG video stream",
            "/api/frame          — Single annotated JPEG frame",
        ]
    })


@app.route("/api/vision")
def api_vision():
    """
    Combined endpoint: returns BOTH object detection AND AprilTag localization.
    The ESP32-S3 calls this every 200ms via HTTP GET.
    """
    with state.lock:
        return jsonify({
            "fps": state.fps,
            "timestamp": time.time(),

            # Object Detection (YOLOv8)
            "persons": state.persons_count,
            "nearest_person_m": state.nearest_person_dist,
            "nearest_person_dir": state.nearest_person_direction,
            "luggage_visible": state.luggage_count,
            "obstacle_alert": state.obstacle_alert,

            # AprilTag Localization
            "tags_count": len(state.tags_detected),
            "nearest_tag_id": state.nearest_tag_id,
            "nearest_tag_m": state.nearest_tag_distance,
            "tag_yaw_offset": state.nearest_tag_yaw_offset,
            "position": state.estimated_position,
            "zone": state.estimated_zone,

            # Detailed arrays
            "all_detections": state.detections[:10],
            "all_tags": state.tags_detected,
        })


@app.route("/api/detections")
def api_detections():
    """YOLOv8 object detections only."""
    with state.lock:
        return jsonify({
            "persons": state.persons_count,
            "nearest_person_m": state.nearest_person_dist,
            "nearest_person_dir": state.nearest_person_direction,
            "luggage_visible": state.luggage_count,
            "obstacle_alert": state.obstacle_alert,
            "detections": state.detections[:10],
        })


@app.route("/api/localization")
def api_localization():
    """AprilTag visual localization only."""
    with state.lock:
        return jsonify({
            "tags_count": len(state.tags_detected),
            "nearest_tag_id": state.nearest_tag_id,
            "nearest_tag_m": state.nearest_tag_distance,
            "tag_yaw_offset": state.nearest_tag_yaw_offset,
            "position": state.estimated_position,
            "zone": state.estimated_zone,
            "tags": state.tags_detected,
        })


def generate_mjpeg():
    """Generator for MJPEG video stream."""
    while True:
        with state.lock:
            frame = state.annotated_frame
        if frame is not None:
            _, jpeg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n" + jpeg.tobytes() + b"\r\n"
            )
        time.sleep(0.05)


@app.route("/api/video_feed")
def video_feed():
    """Live annotated MJPEG stream — embed in dashboard <img> tag."""
    return Response(
        generate_mjpeg(),
        mimetype="multipart/x-mixed-replace; boundary=frame",
    )


@app.route("/api/frame")
def single_frame():
    """Single annotated JPEG frame."""
    with state.lock:
        frame = state.annotated_frame
    if frame is None:
        return "No frame available", 503
    _, jpeg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return Response(jpeg.tobytes(), mimetype="image/jpeg")


# ─── Entry Point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print()
    print("╔══════════════════════════════════════════════════════════════╗")
    print("║     RAILBOT AI VISION SERVER — YOLOv8 + AprilTag           ║")
    print("║     Team G42 · ECE · KARE                                  ║")
    print("╚══════════════════════════════════════════════════════════════╝")
    print()

    # Initialize AI models
    yolo_model = init_yolo()
    apriltag_detector = init_apriltag_detector()

    if yolo_model is None and apriltag_detector[0] is None:
        print("\n[ERROR] No AI models loaded. Install dependencies:")
        print("  pip install -r requirements.txt")
        sys.exit(1)

    # Start vision processing thread
    vision_thread = threading.Thread(
        target=vision_loop,
        args=(yolo_model, apriltag_detector),
        daemon=True,
    )
    vision_thread.start()

    # Start Flask API server
    print(f"\n[SERVER] Starting REST API on http://0.0.0.0:{SERVER_PORT}")
    print(f"[SERVER] ESP32-S3 should query: http://<laptop-ip>:{SERVER_PORT}/api/vision")
    print(f"[SERVER] Dashboard video feed:   http://localhost:{SERVER_PORT}/api/video_feed")
    print()

    app.run(host="0.0.0.0", port=SERVER_PORT, debug=False, threaded=True)

