#!/usr/bin/env python3
"""
=============================================================================
Raspberry Pi 4 — Navigation Manager (navigation_manager.py)
STM32-Based Autonomous Passenger-Assistance Robot
=============================================================================
Runs on: Raspberry Pi 4 Model B (4GB RAM) | Raspberry Pi OS (64-bit)

Responsibilities:
  1. BLE Beacon RSSI Scanning → Kalman Filter → Zone Estimation
  2. Graph-Based A* Path Planning (NetworkX)
  3. Serial Bridge to STM32 (motor commands, telemetry receive)
  4. OpenCV Camera → AprilTag Landmark Detection
  5. Multilingual Text-to-Speech (gTTS / pyttsx3)
  6. WebSocket/MQTT Telemetry → Station Supervisor Dashboard

Install dependencies:
  pip3 install bleak networkx pyserial opencv-python apriltag gtts pyttsx3
  pip3 install paho-mqtt websockets asyncio pygame

Run as: python3 navigation_manager.py
=============================================================================
"""

import asyncio
import json
import math
import serial
import time
import threading
import queue
from dataclasses import dataclass, field
from typing import Optional, List, Dict

# BLE scanning
from bleak import BleakScanner

# Graph pathfinding
import networkx as nx

# Camera + computer vision
import cv2
import apriltag

# Text-to-speech
import pyttsx3

# MQTT telemetry
import paho.mqtt.client as mqtt

# ======================== CONFIGURATION =====================================
STM32_PORT     = "/dev/ttyACM0"     # STM32 USB CDC virtual COM port
STM32_BAUD     = 115200
MQTT_BROKER    = "broker.hivemq.com"
MQTT_PORT      = 1883
MQTT_TOPIC     = "railbot/telemetry"
STATION_UUID   = "FDA50693-A4E2-4FB1-AFCF-C6EB07647825"

# Speed parameters (motor PWM values, 0–999)
MAX_SPEED      = 700
NORMAL_SPEED   = 550
TURN_SPEED     = 400

# ======================== STATION GRAPH =====================================
# Nodes: station waypoints | Edges: distances in meters
STATION_GRAPH_DEF = {
    "nodes": {
        "ENTRANCE":       {"pos": (0.0, 0.0),   "zone": "Concourse",     "label": "Station Entrance"},
        "MAIN_HALL":      {"pos": (10.5, 5.0),  "zone": "Concourse",     "label": "Main Concourse Hall"},
        "TICKET_COUNTER": {"pos": (10.5, 15.0), "zone": "Concourse",     "label": "Ticket Counter"},
        "ELEVATOR_LOBBY": {"pos": (22.0, 5.0),  "zone": "Platform Area", "label": "Elevator Lobby"},
        "RAMP_TOP":       {"pos": (22.0, 15.0), "zone": "Platform Area", "label": "Overbridge Ramp"},
        "PLATFORM_5":     {"pos": (35.0, 15.0), "zone": "Platform Area", "label": "Platform 5"},
        "COACH_S3":       {"pos": (42.0, 15.0), "zone": "Platform Area", "label": "Coach S3 Stop"},
        "RESTROOM":       {"pos": (10.5, -5.0), "zone": "Concourse",     "label": "Restrooms"},
    },
    "edges": [
        ("ENTRANCE",       "MAIN_HALL",      12.0,  True),   # (from, to, distance_m, accessible)
        ("MAIN_HALL",      "TICKET_COUNTER", 10.5,  True),
        ("MAIN_HALL",      "ELEVATOR_LOBBY", 12.0,  True),
        ("MAIN_HALL",      "RESTROOM",        5.5,  True),
        ("ELEVATOR_LOBBY", "RAMP_TOP",       10.5,  True),   # elevator path
        ("TICKET_COUNTER", "RAMP_TOP",       12.0,  False),  # stairs — NOT accessible
        ("RAMP_TOP",       "PLATFORM_5",     14.0,  True),
        ("PLATFORM_5",     "COACH_S3",        8.0,  True),
    ]
}

# Train database (normally fetched from Indian Railways API)
TRAIN_DATABASE = {
    "12626": {"name": "Kerala Express",      "platform": 5, "coaches": {"S3": "COACH_S3", "S2": "PLATFORM_5", "A1": "PLATFORM_5"}},
    "22119": {"name": "Chennai Rajdhani",    "platform": 3, "coaches": {"S1": "PLATFORM_5", "A1": "PLATFORM_5"}},
    "17229": {"name": "Sabari Express",      "platform": 7, "coaches": {"S3": "PLATFORM_5", "G1": "PLATFORM_5"}},
}

# BLE Beacon database
BEACON_DATABASE = {
    "FDA5-B01": {"zone": "ENTRANCE",       "coords": (0.0,  0.0),   "major": 1, "minor": 1},
    "FDA5-B02": {"zone": "ELEVATOR_LOBBY", "coords": (22.0, 5.0),   "major": 1, "minor": 2},
    "FDA5-B03": {"zone": "PLATFORM_5",     "coords": (35.0, 15.0),  "major": 2, "minor": 3},
}

# AprilTag to coordinate mapping
APRILTAG_DATABASE = {
    0:  {"node": "ENTRANCE",       "coords": (0.0,   0.0)},
    1:  {"node": "MAIN_HALL",      "coords": (10.5,  5.0)},
    3:  {"node": "ELEVATOR_LOBBY", "coords": (22.0,  5.0)},
    5:  {"node": "PLATFORM_5",     "coords": (35.0, 15.0)},
    6:  {"node": "COACH_S3",       "coords": (42.0, 15.0)},
}

# ======================== 1D KALMAN FILTER ==================================
class KalmanFilter1D:
    def __init__(self, Q: float = 0.5, R: float = 5.0):
        self.Q = Q          # Process noise covariance
        self.R = R          # Measurement noise covariance
        self.estimate = -70.0
        self.error_cov = 1.0

    def update(self, measurement: float) -> float:
        # Kalman gain
        Kg = self.error_cov / (self.error_cov + self.R)
        # State update
        self.estimate = self.estimate + Kg * (measurement - self.estimate)
        # Covariance update
        self.error_cov = (1 - Kg) * self.error_cov + self.Q
        return self.estimate

    def rssi_to_distance(self, rssi_filtered: float, tx_power: float = -59, n: float = 2.5) -> float:
        """Log-distance path loss model: d = 10^((TxPower - RSSI) / (10 * n))"""
        if rssi_filtered == 0:
            return -1.0
        return 10 ** ((tx_power - rssi_filtered) / (10 * n))

# ======================== STATION GRAPH (NetworkX A*) =======================
class StationNavigator:
    def __init__(self):
        self.graph = nx.DiGraph()
        self._build_graph()

    def _build_graph(self):
        for node_id, data in STATION_GRAPH_DEF["nodes"].items():
            self.graph.add_node(node_id, **data)
        for (u, v, dist, accessible) in STATION_GRAPH_DEF["edges"]:
            if accessible:
                self.graph.add_edge(u, v, weight=dist)
                self.graph.add_edge(v, u, weight=dist)  # bidirectional

    def heuristic(self, u: str, v: str) -> float:
        """Euclidean distance heuristic for A* search"""
        p1 = self.graph.nodes[u]["pos"]
        p2 = self.graph.nodes[v]["pos"]
        return math.sqrt((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2)

    def find_path(self, start: str, goal: str) -> Optional[List[str]]:
        """A* shortest path — returns list of node IDs"""
        try:
            start_time = time.perf_counter()
            path = nx.astar_path(self.graph, start, goal, heuristic=self.heuristic, weight="weight")
            elapsed_ms = (time.perf_counter() - start_time) * 1000
            total_dist = nx.astar_path_length(self.graph, start, goal, heuristic=self.heuristic, weight="weight")
            print(f"[A*] Path: {' → '.join(path)} | {total_dist:.1f}m | {elapsed_ms:.1f}ms")
            return path
        except nx.NetworkXNoPath:
            print(f"[A*] ERROR: No path from {start} to {goal}")
            return None

# ======================== BLE SCANNER =======================================
class BLEScanner:
    def __init__(self):
        self.beacon_rssi: Dict[str, KalmanFilter1D] = {
            bid: KalmanFilter1D() for bid in BEACON_DATABASE
        }
        self.raw_rssi: Dict[str, float] = {}
        self.current_zone = "ENTRANCE"
        self._lock = threading.Lock()

    async def scan_loop(self, scan_interval: float = 1.0):
        """Continuous async BLE scanning"""
        while True:
            devices = await BleakScanner.discover(timeout=scan_interval)
            with self._lock:
                for device in devices:
                    # Filter for our station's iBeacon UUID
                    if device.name and "RailBot-Beacon" in device.name:
                        beacon_id = device.name.split("-")[-1]
                        bid_key = f"FDA5-{beacon_id}"
                        if bid_key in self.beacon_rssi:
                            raw = device.rssi
                            self.raw_rssi[bid_key] = raw
                            filtered = self.beacon_rssi[bid_key].update(raw)
                            print(f"[BLE] {bid_key}: raw={raw}dBm filtered={filtered:.1f}dBm "
                                  f"dist≈{self.beacon_rssi[bid_key].rssi_to_distance(filtered):.1f}m")
                self._update_zone()

    def _update_zone(self):
        """Determine current zone by strongest Kalman-filtered beacon"""
        best_bid = max(self.beacon_rssi, key=lambda bid: self.beacon_rssi[bid].estimate)
        self.current_zone = BEACON_DATABASE[best_bid]["zone"]

    def get_current_zone(self) -> str:
        with self._lock:
            return self.current_zone

# ======================== APRILTAG DETECTOR =================================
class LandmarkDetector:
    def __init__(self):
        options = apriltag.DetectorOptions(families="tag36h11")
        self.detector = apriltag.Detector(options)
        self.camera = cv2.VideoCapture(0)  # RPi Camera via CSI
        self.camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        self.camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    def detect(self) -> Optional[Dict]:
        """Capture one frame and detect AprilTags"""
        ret, frame = self.camera.read()
        if not ret:
            return None
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        tags = self.detector.detect(gray)
        if tags:
            best = max(tags, key=lambda t: t.decision_margin)
            tag_id = best.tag_id
            if tag_id in APRILTAG_DATABASE:
                data = APRILTAG_DATABASE[tag_id]
                print(f"[Vision] AprilTag ID={tag_id} detected → Node: {data['node']} "
                      f"Coords: {data['coords']} | Drift reset!")
                return data
        return None

    def release(self):
        self.camera.release()

# ======================== TEXT-TO-SPEECH ENGINE =============================
class SpeechEngine:
    def __init__(self):
        self.engine = pyttsx3.init()
        self.engine.setProperty("rate", 150)      # Words per minute
        self.engine.setProperty("volume", 0.95)
        # Try to set Indian English voice
        voices = self.engine.getProperty("voices")
        for v in voices:
            if "english" in v.name.lower() or "en_IN" in v.id:
                self.engine.setProperty("voice", v.id)
                break
        self._queue = queue.Queue()
        self._thread = threading.Thread(target=self._speak_loop, daemon=True)
        self._thread.start()

    def _speak_loop(self):
        while True:
            text = self._queue.get()
            self.engine.say(text)
            self.engine.runAndWait()

    def speak(self, text: str):
        print(f"[TTS] Speaking: {text}")
        self._queue.put(text)

    def speak_hindi(self, text: str):
        """For Hindi/regional: use gTTS and pygame playback"""
        from gtts import gTTS
        import pygame
        tts = gTTS(text=text, lang="hi", slow=False)
        tts.save("/tmp/railbot_tts.mp3")
        pygame.mixer.init()
        pygame.mixer.music.load("/tmp/railbot_tts.mp3")
        pygame.mixer.music.play()

# ======================== STM32 SERIAL BRIDGE ===============================
class STM32Bridge:
    def __init__(self, port: str = STM32_PORT, baud: int = STM32_BAUD):
        self.ser = serial.Serial(port, baud, timeout=0.1)
        self.latest_telemetry = {}
        self._lock = threading.Lock()
        self._rx_thread = threading.Thread(target=self._rx_loop, daemon=True)
        self._rx_thread.start()

    def _rx_loop(self):
        """Continuously read JSON telemetry from STM32"""
        buf = ""
        while True:
            try:
                data = self.ser.readline().decode("utf-8", errors="ignore").strip()
                if data.startswith("{") and data.endswith("}"):
                    telem = json.loads(data)
                    with self._lock:
                        self.latest_telemetry = telem
                    # Auto E-Stop response
                    if telem.get("es", 0):
                        print("[SERIAL] STM32 reports EMERGENCY STOP")
            except Exception:
                pass

    def send_motor_command(self, left_pwm: int, right_pwm: int):
        """Send motor speed command to STM32"""
        cmd = json.dumps({"lm": left_pwm, "rm": right_pwm}) + "\n"
        with self._lock:
            self.ser.write(cmd.encode())

    def get_telemetry(self) -> dict:
        with self._lock:
            return dict(self.latest_telemetry)

    def halt(self):
        self.send_motor_command(0, 0)

# ======================== MQTT TELEMETRY CLIENT =============================
class MQTTPublisher:
    def __init__(self):
        self.client = mqtt.Client(client_id="railbot-rpi4")
        self.client.connect(MQTT_BROKER, MQTT_PORT, keepalive=60)
        self.client.loop_start()

    def publish(self, payload: dict):
        payload["ts"] = int(time.time() * 1000)
        self.client.publish(MQTT_TOPIC, json.dumps(payload), qos=0)

# ======================== MAIN NAVIGATION STATE MACHINE =====================
class NavigationManager:
    def __init__(self):
        self.state = "IDLE"
        self.current_node = "ENTRANCE"
        self.planned_path: List[str] = []
        self.path_index = 0

        self.navigator  = StationNavigator()
        self.ble        = BLEScanner()
        self.speech     = SpeechEngine()
        self.camera     = LandmarkDetector()
        self.mqtt       = MQTTPublisher()

        try:
            self.stm32 = STM32Bridge()
            print("[Main] STM32 serial bridge connected")
        except serial.SerialException:
            print("[Main] WARNING: STM32 not connected — simulation mode")
            self.stm32 = None

    def speak(self, english: str, hindi: str = None):
        self.speech.speak(english)

    def start_journey(self, train_no: str, coach_id: str):
        """Triggered by passenger input on 3.5\" touchscreen"""
        print(f"\n{'='*60}")
        print(f"[Journey] Train: {train_no}  Coach: {coach_id}")
        self.state = "LOAD"

        self.speak(f"Welcome! Train {train_no} is at Platform 5. "
                   f"Please place your luggage on the tray.")

        # Wait for luggage detection from STM32 HX711
        print("[Journey] Waiting for luggage (weight > 1.5 kg)...")
        for _ in range(60):  # 30-second timeout
            telem = self.stm32.get_telemetry() if self.stm32 else {"wt": 2000}
            if telem.get("wt", 0) > 1500:
                print(f"[Journey] Luggage detected: {telem['wt']/1000:.1f} kg")
                break
            time.sleep(0.5)
        else:
            self.speak("No luggage detected. Journey cancelled.")
            self.state = "IDLE"
            return

        # A* path planning
        self.state = "PLAN"
        train = TRAIN_DATABASE.get(train_no, {})
        goal_node = train.get("coaches", {}).get(coach_id, "COACH_S3")
        self.planned_path = self.navigator.find_path(self.current_node, goal_node)

        if not self.planned_path:
            self.speak("Sorry, I could not find a route. Please contact staff.")
            self.state = "IDLE"
            return

        waypoint_labels = [STATION_GRAPH_DEF["nodes"][n]["label"] for n in self.planned_path]
        self.speak(f"Route planned: {', '.join(waypoint_labels)}. Starting navigation.")

        # Navigate
        self.state = "NAVIGATE"
        self._execute_navigation()

    def _execute_navigation(self):
        """Drive through each waypoint in the planned path"""
        for i, node_id in enumerate(self.planned_path[1:], 1):
            node_data = STATION_GRAPH_DEF["nodes"][node_id]
            print(f"\n[Nav] → Heading to waypoint {i}/{len(self.planned_path)-1}: {node_data['label']}")

            # Check for AprilTag corrections before moving
            tag = self.camera.detect()
            if tag:
                self.current_node = tag["node"]
                print(f"[Nav] Odometry corrected to {self.current_node}")

            # Issue movement command to STM32
            if self.stm32:
                # Simple: drive forward at NORMAL_SPEED
                # In real system: compute heading angle from IMU + PID
                self.stm32.send_motor_command(NORMAL_SPEED, NORMAL_SPEED)

            # Simulate navigation time (replace with encoder odometry in real system)
            travel_distance = STATION_GRAPH_DEF["edges"][
                next(j for j, e in enumerate(STATION_GRAPH_DEF["edges"])
                     if e[0] == self.planned_path[i-1] and e[1] == node_id), 2
            ] if i > 0 else 10
            # Approximate travel time
            travel_time = travel_distance / 0.35  # seconds at ~0.35 m/s

            # Publish telemetry during travel
            for _ in range(int(travel_time)):
                telem = self.stm32.get_telemetry() if self.stm32 else {}
                telem["node"] = self.current_node
                telem["next_node"] = node_id
                telem["state"] = self.state
                self.mqtt.publish(telem)
                time.sleep(1.0)

            # Halt at waypoint
            if self.stm32:
                self.stm32.halt()

            self.current_node = node_id
            self.speak(f"Reached {node_data['label']}.")
            print(f"[Nav] ✓ Arrived at {node_data['label']}")
            time.sleep(1.0)

        # Destination reached
        self.state = "ARRIVE"
        self.speak("We have arrived at your coach. Please collect your luggage.")
        print("\n[Nav] ✓ DESTINATION REACHED")

        # Wait for luggage removal
        print("[Nav] Waiting for luggage removal...")
        for _ in range(60):
            telem = self.stm32.get_telemetry() if self.stm32 else {"wt": 0}
            if telem.get("wt", 9999) < 500:
                break
            time.sleep(0.5)

        self.speak("Thank you for using RailBot. Returning to entrance. Have a safe journey!")

        # Return journey
        self.state = "RETURN"
        return_path = list(reversed(self.planned_path))
        self.planned_path = return_path
        self._execute_navigation_return()

    def _execute_navigation_return(self):
        """Return to entrance dock"""
        # Simplified return — reverse the outward path
        if self.stm32:
            self.stm32.send_motor_command(NORMAL_SPEED, NORMAL_SPEED)
        time.sleep(30)  # Simulate return journey time
        if self.stm32:
            self.stm32.halt()
        self.current_node = "ENTRANCE"
        self.state = "IDLE"
        print("[Nav] Returned to Entrance Dock — IDLE")

# ======================== ENTRY POINT =======================================
async def main():
    print("="*60)
    print(" RailBot Navigation Manager — Raspberry Pi 4")
    print(" STM32-Based Autonomous Passenger-Assistance Robot")
    print("="*60)

    manager = NavigationManager()

    # Start BLE scanning in background
    ble_task = asyncio.create_task(manager.ble.scan_loop())

    # For demo: auto-start journey after 5 seconds
    await asyncio.sleep(5)
    print("\n[Demo] Simulating passenger input: Train 12626, Coach S3")
    manager.start_journey("12626", "S3")

    await ble_task

if __name__ == "__main__":
    asyncio.run(main())
