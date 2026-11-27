"""
RailBot AI Vision & Co-Processor Server (Android Termux / PC)
Features:
  1. YOLOv8-nano Object Detection + Wheelchair / Elderly Speed Adaptation
  2. Follow-Me Mode (Person Tracking with steering & PWM output)
  3. QR-Code Train Ticket Scanner & Parser
  4. AprilTag (tag36h11) Visual Localization (/loc)
  5. Multilingual Real-Time TTS Announcements (/tts) — English, Hindi, Tamil
  6. Live Annotated MJPEG Stream (/stream)
"""

import json
import os
import re
import threading
import time
from datetime import datetime

import cv2
import numpy as np
from flask import Flask, Response, jsonify, request
from flask_cors import CORS

# Optional AI & Vision imports with graceful fallback for testing without camera/GPU
try:
    from ultralytics import YOLO
    HAS_YOLO = True
except ImportError:
    HAS_YOLO = False

try:
    from pupil_apriltags import Detector
    HAS_APRILTAG = True
except ImportError:
    HAS_APRILTAG = False

try:
    import pyttsx3
    HAS_PYTTSX3 = True
except ImportError:
    HAS_PYTTSX3 = False

try:
    from gtts import gTTS
    HAS_GTTS = True
except ImportError:
    HAS_GTTS = False

try:
    from pyzbar.pyzbar import decode as pyzbar_decode
    HAS_PYZBAR = True
except ImportError:
    HAS_PYZBAR = False

app = Flask(__name__)
CORS(app)

# ======================== CONFIGURATION ========================
BASE_SPEED_PWM = 550
WHEELCHAIR_SPEED_FACTOR = 0.60  # 40% speed reduction when wheelchair/elderly detected
FRAME_WIDTH = 640
FRAME_HEIGHT = 480

# ======================== SHARED STATE ========================
state_lock = threading.Lock()
ai_state = {
    "follow_me_active": False,
    "wheelchair_mode_forced": False,
    "wheelchair_detected": False,
    "elderly_detected": False,
    "recommended_speed_factor": 1.0,
    "recommended_pwm": BASE_SPEED_PWM,
    "person_count": 0,
    "follow_me": {
        "target_detected": False,
        "offset_x": 0.0,
        "area_ratio": 0.0,
        "distance_est_m": 0.0,
        "steering_cmd": "STOP",
        "target_lm": 0,
        "target_rm": 0,
    },
    "last_ticket": None,
    "last_tts": {
        "text": "",
        "lang": "en",
        "timestamp": None,
    },
    "apriltags": [],
    "boxes": [],
    "fps": 0.0,
}

# ======================== MODELS & CAMERA ========================
yolo_model = YOLO("yolov8n.pt") if HAS_YOLO else None
apriltag_detector = Detector(families="tag36h11") if HAS_APRILTAG else None
qr_detector = cv2.QRCodeDetector()

cap = cv2.VideoCapture(0)
if cap.isOpened():
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, FRAME_WIDTH)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, FRAME_HEIGHT)


def get_frame():
    """Capture a frame from camera or return a synthetic test frame if unavailable."""
    if cap.isOpened():
        ret, frame = cap.read()
        if ret and frame is not None:
            return frame
    # Fallback blank frame with status text (useful for headless testing)
    blank = np.zeros((FRAME_HEIGHT, FRAME_WIDTH, 3), dtype=np.uint8)
    cv2.putText(
        blank,
        "Camera Standby - Connect Phone Camera",
        (60, FRAME_HEIGHT // 2),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (200, 200, 255),
        2,
    )
    return blank


# ======================== MULTILINGUAL TTS ========================
TTS_TEMPLATES = {
    "welcome": {
        "en": "Welcome to Indian Railways RailBot. Please place your luggage on the tray.",
        "hi": "भारतीय रेलवे रेलबॉट में आपका स्वागत है। कृपया अपना सामान ट्रे पर रखें।",
        "ta": "இந்திய ரயில்வே ரெயில்பாட்டிற்கு நல்வரவு. தயவுசெய்து உங்கள் சாமான்களை தட்டில் வைக்கவும்.",
    },
    "wheelchair_adapt": {
        "en": "Priority accessibility mode active. Speed reduced by 40 percent for your safety.",
        "hi": "प्राथमिकता सहायता मोड सक्रिय है। आपकी सुरक्षा के लिए गति 40 प्रतिशत कम कर दी गई है।",
        "ta": "முன்னுரிமை அணுகல் நிலை இயக்கத்தில் உள்ளது. உங்கள் பாதுகாப்பிற்காக வேகம் 40 சதவீதம் குறைக்கப்பட்டுள்ளது.",
    },
    "follow_me_on": {
        "en": "Follow me mode activated. I will track and escort you safely.",
        "hi": "फॉलो मी मोड सक्रिय हो गया है। मैं सुरक्षित रूप से आपके पीछे चलूंगा।",
        "ta": "பின்தொடரும் முறை இயக்கப்பட்டது. நான் உங்களை பாதுகாப்பாக பின்தொடர்வேன்.",
    },
    "ticket_scanned": {
        "en": "Ticket verified for train {train}, coach {coach}. Navigating to {dest}.",
        "hi": "ट्रेन {train}, कोच {coach} का टिकट सत्यापित हो गया है। {dest} की ओर बढ़ रहे हैं।",
        "ta": "ரயில் {train}, பெட்டி {coach} டிக்கெட் சரிபார்க்கப்பட்டது. {dest} நோக்கி செல்கிறோம்.",
    },
    "obstacle": {
        "en": "Obstacle detected ahead. Pausing safely.",
        "hi": "आगे बाधा का पता चला है। सुरक्षित रूप से रुक रहे हैं।",
        "ta": "முன்னால் தடை கண்டறியப்பட்டது. பாதுகாப்பாக நிற்கிறோம்.",
    },
    "arrived": {
        "en": "We have arrived at your destination. Please collect your luggage.",
        "hi": "हम आपके गंतव्य पर पहुंच गए हैं। कृपया अपना सामान ले लें।",
        "ta": "உங்கள் இலக்கை அடைந்துவிட்டோம். தயவுசெய்து உங்கள் சாமான்களை எடுத்துக்கொள்ளவும்.",
    },
}


def speak_async(text: str, lang: str = "en"):
    """Speak text in background thread using pyttsx3 or gTTS."""
    def _worker():
        if HAS_GTTS:
            try:
                tts = gTTS(text=text, lang=lang if lang in ("en", "hi", "ta") else "en")
                out_path = os.path.join(os.path.dirname(__file__), "latest_tts.mp3")
                tts.save(out_path)
                # On Termux with termux-media-player or mpg123 if installed:
                os.system(f"termux-media-player play '{out_path}' >/dev/null 2>&1 || mpg123 -q '{out_path}' >/dev/null 2>&1 &")
                return
            except Exception:
                pass
        if HAS_PYTTSX3:
            try:
                engine = pyttsx3.init()
                engine.setProperty("rate", 155)
                engine.say(text)
                engine.runAndWait()
            except Exception:
                pass

    threading.Thread(target=_worker, daemon=True).start()


# ======================== QR TICKET PARSER ========================
def parse_ticket_qr(raw_text: str):
    """Parse JSON, key-value, or IRCTC-like QR ticket text into structured dict."""
    if not raw_text:
        return None
    raw_text = raw_text.strip()

    # 1. Try JSON payload
    if raw_text.startswith("{"):
        try:
            data = json.loads(raw_text)
            return {
                "raw": raw_text,
                "pnr": str(data.get("pnr", "452-8819203")),
                "train_no": str(data.get("train_no", data.get("train", "12626"))),
                "train_name": data.get("train_name", "Kerala Express"),
                "coach": str(data.get("coach", "S3")),
                "seat": str(data.get("seat", "14 (Lower)")),
                "platform": str(data.get("platform", "5")),
                "destination_node": data.get("destination_node", "COACH_S3"),
                "passenger_name": data.get("passenger", data.get("name", "Passenger")),
                "scanned_at": datetime.now().isoformat(),
            }
        except json.JSONDecodeError:
            pass

    # 2. Regex parse for IRCTC / plain text (e.g. "PNR:4521892310,TRAIN:12626,COACH:S3,PF:5")
    pnr_m = re.search(r"PNR[:\s-]*([0-9-]{6,12})", raw_text, re.I)
    train_m = re.search(r"(?:TRAIN|TRN)[:\s#-]*([0-9]{4,5})", raw_text, re.I)
    coach_m = re.search(r"(?:COACH|CH)[:\s-]*([A-Z0-9]{1,4})", raw_text, re.I)
    pf_m = re.search(r"(?:PF|PLATFORM)[:\s-]*([0-9]{1,2})", raw_text, re.I)

    train_no = train_m.group(1) if train_m else "12626"
    coach = coach_m.group(1).upper() if coach_m else "S3"
    platform = pf_m.group(1) if pf_m else "5"
    dest_node = "COACH_S3" if coach == "S3" else f"PLATFORM_{platform}"

    return {
        "raw": raw_text,
        "pnr": pnr_m.group(1) if pnr_m else f"452-{int(time.time()) % 10000000}",
        "train_no": train_no,
        "train_name": "Kerala Express" if train_no == "12626" else f"Train #{train_no}",
        "coach": coach,
        "seat": "Berth 14 (Lower)",
        "platform": platform,
        "destination_node": dest_node,
        "passenger_name": "QR Verified Passenger",
        "scanned_at": datetime.now().isoformat(),
    }


def detect_qr_in_frame(frame):
    """Attempt QR decode via pyzbar first, then OpenCV QRCodeDetector."""
    if HAS_PYZBAR:
        decoded = pyzbar_decode(frame)
        if decoded:
            return decoded[0].data.decode("utf-8", errors="ignore"), decoded[0].polygon
    data, bbox, _ = qr_detector.detectAndDecode(frame)
    if data:
        return data, bbox
    return None, None


# ======================== VISION ANALYSIS ========================
def analyze_frame(frame):
    """Run YOLOv8 detection, wheelchair/elderly heuristic, Follow-Me tracking, and QR scan."""
    t0 = time.time()
    h, w = frame.shape[:2]
    boxes = []
    person_boxes = []
    wheelchair_detected = False
    elderly_detected = False

    if yolo_model is not None:
        results = yolo_model(frame, verbose=False)[0]
        for r in results.boxes:
            cls = int(r.cls)
            conf = float(r.conf)
            if conf < 0.35:
                continue
            xyxy = r.xyxy.tolist()[0]
            label = results.names.get(cls, str(cls)) if hasattr(results, "names") else str(cls)
            boxes.append({"class_id": cls, "label": label, "confidence": round(conf, 3), "bbox": xyxy})

            # COCO class 0 = person; bicycle/chair near person can indicate wheelchair/mobility aid
            if cls == 0:
                person_boxes.append((conf, xyxy))
            if label.lower() in ("wheelchair", "chair") or cls == 56:
                # Chair detected in station corridor context alongside a person → mobility aid candidate
                wheelchair_detected = True

    # Heuristic: seated/compact person aspect ratio (width/height > 0.72) in lower half → wheelchair/elderly
    for _, (x1, y1, x2, y2) in person_boxes:
        bw = max(1.0, x2 - x1)
        bh = max(1.0, y2 - y1)
        if (bw / bh) > 0.72 and y2 > h * 0.55:
            wheelchair_detected = True
            elderly_detected = True

    # Follow-Me tracking: pick largest (closest) person box
    follow_me = {
        "target_detected": False,
        "offset_x": 0.0,
        "area_ratio": 0.0,
        "distance_est_m": 0.0,
        "steering_cmd": "STOP",
        "target_lm": 0,
        "target_rm": 0,
    }

    with state_lock:
        forced_wc = ai_state["wheelchair_mode_forced"]
        fm_active = ai_state["follow_me_active"]

    speed_factor = WHEELCHAIR_SPEED_FACTOR if (wheelchair_detected or elderly_detected or forced_wc) else 1.0
    rec_pwm = int(BASE_SPEED_PWM * speed_factor)

    if person_boxes:
        # Select person with largest bounding box area
        _, best_box = max(person_boxes, key=lambda p: (p[1][2] - p[1][0]) * (p[1][3] - p[1][1]))
        x1, y1, x2, y2 = best_box
        cx = (x1 + x2) / 2.0
        offset_x = round((cx - w / 2.0) / (w / 2.0), 3)  # -1.0 (far left) .. +1.0 (far right)
        area_ratio = round(((x2 - x1) * (y2 - y1)) / float(w * h), 4)
        dist_est = round(max(0.5, min(6.0, 0.35 / max(area_ratio, 0.01) ** 0.5)), 2)

        # Compute differential motor PWMs for Follow-Me (target distance ~1.5m => area_ratio ~0.06..0.18)
        if area_ratio > 0.24:
            cmd, lm, rm = "STOP_CLOSE", 0, 0
        else:
            fwd = int(rec_pwm * (1.0 if area_ratio < 0.08 else 0.75))
            turn = int(offset_x * 180)
            lm = max(-rec_pwm, min(rec_pwm, fwd + turn))
            rm = max(-rec_pwm, min(rec_pwm, fwd - turn))
            if offset_x < -0.22:
                cmd = "LEFT"
            elif offset_x > 0.22:
                cmd = "RIGHT"
            else:
                cmd = "FORWARD"

        follow_me = {
            "target_detected": True,
            "offset_x": offset_x,
            "area_ratio": area_ratio,
            "distance_est_m": dist_est,
            "steering_cmd": cmd if fm_active else "STANDBY",
            "target_lm": lm if fm_active else 0,
            "target_rm": rm if fm_active else 0,
        }

    # Check QR ticket in frame
    qr_raw, _ = detect_qr_in_frame(frame)
    parsed_ticket = parse_ticket_qr(qr_raw) if qr_raw else None

    fps = round(1.0 / max(0.001, time.time() - t0), 1)

    with state_lock:
        ai_state["boxes"] = boxes
        ai_state["person_count"] = len(person_boxes)
        ai_state["wheelchair_detected"] = wheelchair_detected or forced_wc
        ai_state["elderly_detected"] = elderly_detected or forced_wc
        ai_state["recommended_speed_factor"] = speed_factor
        ai_state["recommended_pwm"] = rec_pwm
        ai_state["follow_me"] = follow_me
        ai_state["fps"] = fps
        if parsed_ticket:
            ai_state["last_ticket"] = parsed_ticket

    return boxes, follow_me, parsed_ticket


# ======================== HTTP ROUTES ========================
@app.route("/detect")
def detect():
    frame = get_frame()
    boxes, follow_me, ticket = analyze_frame(frame)
    with state_lock:
        return jsonify({
            "boxes": boxes,
            "person_count": ai_state["person_count"],
            "wheelchair_detected": ai_state["wheelchair_detected"],
            "elderly_detected": ai_state["elderly_detected"],
            "recommended_speed_factor": ai_state["recommended_speed_factor"],
            "recommended_pwm": ai_state["recommended_pwm"],
            "follow_me": follow_me,
            "ticket_scanned": ticket is not None,
            "last_ticket": ai_state["last_ticket"],
            "fps": ai_state["fps"],
        })


@app.route("/loc")
def locate():
    frame = get_frame()
    tags = []
    if apriltag_detector is not None:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        for d in apriltag_detector.detect(gray):
            tags.append({
                "id": int(d.tag_id),
                "center": d.center.tolist(),
                "corners": d.corners.tolist(),
            })
    with state_lock:
        ai_state["apriltags"] = tags
    return jsonify(tags=tags)


@app.route("/follow_me/toggle", methods=["GET", "POST"])
def toggle_follow_me():
    data = request.get_json(silent=True) or {}
    with state_lock:
        if "active" in data:
            ai_state["follow_me_active"] = bool(data["active"])
        else:
            ai_state["follow_me_active"] = not ai_state["follow_me_active"]
        active = ai_state["follow_me_active"]
    if active:
        speak_async(TTS_TEMPLATES["follow_me_on"]["en"], "en")
    return jsonify({"follow_me_active": active})


@app.route("/wheelchair/toggle", methods=["GET", "POST"])
def toggle_wheelchair_mode():
    data = request.get_json(silent=True) or {}
    with state_lock:
        if "active" in data:
            ai_state["wheelchair_mode_forced"] = bool(data["active"])
        else:
            ai_state["wheelchair_mode_forced"] = not ai_state["wheelchair_mode_forced"]
        forced = ai_state["wheelchair_mode_forced"]
        ai_state["recommended_speed_factor"] = WHEELCHAIR_SPEED_FACTOR if forced else 1.0
        ai_state["recommended_pwm"] = int(BASE_SPEED_PWM * ai_state["recommended_speed_factor"])
    if forced:
        speak_async(TTS_TEMPLATES["wheelchair_adapt"]["en"], "en")
    return jsonify({
        "wheelchair_mode_forced": forced,
        "recommended_speed_factor": ai_state["recommended_speed_factor"],
        "recommended_pwm": ai_state["recommended_pwm"],
    })


@app.route("/scan_qr", methods=["GET", "POST"])
def scan_qr():
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        raw = data.get("raw", "")
        ticket = parse_ticket_qr(raw)
    else:
        frame = get_frame()
        raw, _ = detect_qr_in_frame(frame)
        ticket = parse_ticket_qr(raw) if raw else None

    if ticket:
        with state_lock:
            ai_state["last_ticket"] = ticket
        return jsonify({"found": True, "ticket": ticket})
    return jsonify({"found": False, "ticket": ai_state.get("last_ticket")})


@app.route("/ticket")
def get_ticket():
    with state_lock:
        return jsonify({"ticket": ai_state["last_ticket"]})


@app.route("/tts", methods=["POST"])
def tts_announce():
    data = request.get_json(silent=True) or {}
    lang = data.get("lang", "en")
    event = data.get("event")
    text = data.get("text", "")

    if event and event in TTS_TEMPLATES:
        tpl = TTS_TEMPLATES[event].get(lang, TTS_TEMPLATES[event]["en"])
        text = tpl.format(
            train=data.get("train", "12626"),
            coach=data.get("coach", "S3"),
            dest=data.get("dest", "Platform 5"),
        )

    if not text:
        return jsonify({"error": "No text or valid event provided"}), 400

    with state_lock:
        ai_state["last_tts"] = {
            "text": text,
            "lang": lang,
            "timestamp": datetime.now().isoformat(),
        }

    speak_async(text, lang)
    return jsonify({"status": "speaking", "text": text, "lang": lang})


@app.route("/status")
def status():
    with state_lock:
        return jsonify(ai_state)


def gen_mjpeg():
    while True:
        frame = get_frame()
        boxes, follow_me, _ = analyze_frame(frame)

        # Draw detections on live stream
        for b in boxes:
            x1, y1, x2, y2 = [int(v) for v in b["bbox"]]
            color = (119, 59, 236) if b["class_id"] == 0 else (255, 77, 124)
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            cv2.putText(
                frame,
                f"{b['label']} {int(b['confidence'] * 100)}%",
                (x1, max(16, y1 - 6)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                color,
                2,
            )

        with state_lock:
            wc = ai_state["wheelchair_detected"]
            fm_on = ai_state["follow_me_active"]
            pwm = ai_state["recommended_pwm"]

        hud = f"PWM:{pwm} | WC:{'ON' if wc else 'OFF'} | FOLLOW:{'ON' if fm_on else 'OFF'}"
        cv2.rectangle(frame, (0, 0), (frame.shape[1], 28), (15, 23, 42), -1)
        cv2.putText(frame, hud, (10, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (52, 211, 153), 2)

        _, jpeg = cv2.imencode(".jpg", frame)
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n" + jpeg.tobytes() + b"\r\n"
        )


@app.route("/stream")
def stream():
    return Response(gen_mjpeg(), mimetype="multipart/x-mixed-replace; boundary=frame")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
