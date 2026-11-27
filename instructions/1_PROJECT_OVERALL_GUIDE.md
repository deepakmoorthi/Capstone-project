# 📘 FILE 1: Project Overall Master Guide
## Autonomous Passenger-Assistance Robot with Indoor BLE Navigation & Integrated Luggage Carrier
### Capstone Project — Team G42 (ECE Kalasalingam Academy of Research and Education)

---

## 1. Project Summary & Objectives

Modern railway stations are complex, high-density transit hubs where navigation is challenging, especially for senior citizens, individuals with mobility impairments, and travelers with heavy baggage. Standard GPS fails indoors due to extreme roof/concrete signal attenuation.

This project delivers a complete, low-cost, dual-processor autonomous mobile robot (AMR) that:
1. **Navigates indoors** using distributed ESP32-based Bluetooth Low Energy (BLE) iBeacons filtered with a 1-D Kalman filter.
2. **Accepts passenger input** (Train Number, Coach ID, Destination) via the **LilyGO T-Display-S3 built-in 1.9" TFT touchscreen**.
3. **Plans the shortest barrier-free path** using a lightweight A* graph algorithm running directly on the ESP32-S3 MCU.
4. **Transports luggage** on an integrated top deck equipped with a 50 kg strain-gauge load cell and 24-bit HX711 ADC.
5. **Prevents collisions (360° Safety)** using 4× HC-SR04 ultrasonic sensors (Front, Rear, Left, Right).
6. **Provides multilingual voice guidance** via a DFPlayer Mini MP3 module and 3W speaker.
7. **Operates on a 4-wheel drive (4WD) chassis** driven by 2× BTS7960 43A motor drivers.
8. **Streams real-time telemetry** (battery, coordinates, luggage weight, obstacle alerts) to a station supervisor web dashboard via WiFi MQTT.

---

## 2. Complete System Bill of Materials (BOM)

| # | Component | Qty | Specifications & Purpose |
|---|---|:---:|---|
| 1 | **STM32 Nucleo-F401RE** | 1 | Real-time motor PWM, sensor polling, safety reflex arbiter |
| 2 | **LilyGO T-Display-S3** | 1 | ESP32-S3 MCU with built-in 1.9" TFT — high-level path planning, BLE scanning, GUI, WiFi MQTT |
| 3 | **BTS7960 43A Motor Drivers** | 2 | High-power H-Bridge drivers (Driver 1 = Left, Driver 2 = Right) |
| 4 | **12V High-Torque Geared DC Motors** | 4 | Drive wheels (2 per side in parallel = 4WD skid-steer) |
| 5 | **HC-SR04 Ultrasonic Sensors** | 4 | 360° collision avoidance: Front, Rear, Left, Right |
| 6 | **MPU-6050 IMU** | 1 | 3-axis Gyroscope & Accelerometer on STM32 I2C1 (yaw tracking) |
| 7 | **HX711 ADC + 50kg Load Cell** | 1 | Baggage placement detection & weight monitoring |
| 8 | **DFPlayer Mini + 3W Speaker** | 1 | Standalone MP3 voice guidance (multilingual prompts on microSD) |
| 9 | **ESP32 Dev Modules (Beacons)** | 3 | Static station waypoints broadcasting BLE iBeacons |
| 10 | **3.7V 1200mAh Li-ion Cells** | 9 | Formed into 3S3P 11.1V 3600mAh main battery pack |
| 11 | **3S Li-ion BMS (25A–40A with Balance)** | 1 | Battery management: auto-balancing, 9.0V cutoff, overcharge protection |
| 12 | **12.6V 1A–2A CC/CV Li-ion Charger** | 1 | Dedicated wall charger with 5.5mm DC barrel plug |
| 13 | **DC-DC Buck Converter (XL4015)** | 1 | Steps down 11.1V battery to stable 5.10V 3A for LilyGO & logic |
| 14 | **Active 5V Buzzer** | 1 | Warning alerts on obstacle detection (PA4 on STM32) |
| 15 | **Emergency Stop Switch** | 1 | Latching/push-to-break safety cutoff switch (PC13 to GND) |
| 16 | **Resistors (1kΩ / 2kΩ)** | 8 | 4× pairs for HC-SR04 ECHO 5V→3.3V voltage dividers |
| 17 | **MicroSD Card (≤32GB FAT32)** | 1 | Stores MP3 audio files for DFPlayer Mini |
| 18 | **USB-A to Micro-USB Cable** | 1 | STM32 programming & power from PC |
| 19 | **USB-C Cable** | 1 | LilyGO T-Display-S3 programming from PC |

---

## 3. High-Level Dual-Tier Architecture

```
  ┌─────────────────────────────────────────────────────────────────┐
  │                 STATION INFRASTRUCTURE                          │
  │    [ESP32 Beacon 1]        [ESP32 Beacon 2]    [ESP32 Beacon 3] │
  │    Entrance (Minor 1)      Elevator (Minor 2)  Platform 5 (M3)  │
  └─────────────────────────┬───────────────────────────────────────┘
                            │ BLE Advertisements (2.4 GHz)
                            ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │       LilyGO T-Display-S3 / ESP32-S3 (High-Level Brain)        │
  │                                                                 │
  │  • Onboard BLE 5.0 ➔ NimBLE ➔ Kalman Filter ➔ Zone Estimation  │
  │  • Lightweight A* Graph Shortest-Path (C++ on-MCU)             │
  │  • Built-in 1.9" ST7789 TFT — Passenger GUI & Telemetry        │
  │  • DFPlayer Mini ➔ Multilingual MP3 Voice Prompts              │
  │  • WiFi 2.4GHz ➔ MQTT ➔ Station Supervisor Dashboard           │
  └─────────────────────────┬───────────────────────────────────────┘
                            │ Full-Duplex UART2 (GPIO17/18 @ 115200)
                            │ Protocol: JSON {"lm":550,"rm":550}
                            ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │             STM32 NUCLEO-F401RE (Real-Time Controller)          │
  │                                                                 │
  │  • FreeRTOS Core: 4 Concurrent Real-Time Tasks                  │
  │  • 4× HC-SR04 Ultrasonic Sensors (Front, Rear, Left, Right)     │
  │  • MPU-6050 IMU Heading & Yaw Tracking (I2C1 at 100kHz)         │
  │  • HX711 24-bit ADC + 50kg Luggage Load Cell (Bit-bang GPIO)   │
  │  • 4-Channel 21 kHz PWM Motor Generation (TIM1 + TIM3)          │
  │  • Hardware Emergency Stop Switch (PC13 EXTI) + Active Buzzer   │
  └─────────────────────────┬───────────────────────────────────────┘
                            │ High-Current Motor PWM
                            ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │                 4WD LOCOMOTION SUB-SYSTEM                       │
  │  Driver #1 (Left):  Front-Left + Rear-Left DC Motors (Parallel) │
  │  Driver #2 (Right): Front-Right + Rear-Right DC Motors(Parallel)│
  │  Capabilities: Forward, Reverse, Pivot, 360° In-Place Tank Spin │
  └─────────────────────────────────────────────────────────────────┘
```

---

## 4. Step-by-Step Project Execution Roadmap

```
  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
  │   PHASE 1    │     │   PHASE 2    │     │   PHASE 3    │     │   PHASE 4    │
  │ Build 9-Cell │────►│ Wire All     │────►│ Flash STM32  │────►│ Setup LilyGO │
  │ 3S3P Battery │     │ Hardware &   │     │ Nucleo with  │     │ T-Display-S3 │
  │ Pack+Charge  │     │ Motors       │     │ FreeRTOS     │     │ Arduino IDE  │
  └──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
                                                                       │
  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐           │
  │   PHASE 7    │     │   PHASE 6    │     │   PHASE 5    │           │
  │ Full System  │◄────│ Deploy ESP32 │◄────│ Prepare MP3  │◄──────────┘
  │ Demo & Test  │     │ BLE Beacons  │     │ Audio Files  │
  └──────────────┘     └──────────────┘     └──────────────┘
```

### Phase 1: Build the Battery Pack & BMS
Assemble the 9 Li-ion cells into a 3S3P series-parallel configuration (11.1V nominal, 3600mAh) and wire to the 3S 25A/40A BMS board (`B-`, `B1`, `B2`, `B+`). Wire a 5.5mm DC barrel jack across `P+` and `P-` for charging with a 12.6V CC/CV charger. Adjust the DC-DC buck converter to output strictly **5.10V** for the LilyGO & logic rails. See **File 2 (`2_HARDWARE_CONNECTIONS.md`)** for detailed wiring diagrams.

### Phase 2: Complete Hardware Connections
Wire all sensors, motor drivers, motors, buzzer, emergency switch, STM32↔LilyGO UART2, and DFPlayer Mini using **File 2 (`2_HARDWARE_CONNECTIONS.md`)**.

### Phase 3: Flash the STM32 Microcontroller
Open STM32CubeIDE, configure peripherals via CubeMX, enable float printf, paste the firmware from **File 3 (`3_STM32_CONNECTIONS_AND_CODE.md`)**, compile with `Ctrl + B`, and flash via USB.

### Phase 4: Setup LilyGO T-Display-S3
Install the ESP32-S3 board support package and required libraries in Arduino IDE 2.x. Configure `TFT_eSPI` for the LilyGO T-Display-S3 display. See **File 4 (`4_ESP32S3_LILYGO_CONNECTIONS_AND_CODE.md`)** for step-by-step instructions.

### Phase 5: Prepare MP3 Audio Files
Generate or record 10 multilingual (English + Hindi) MP3 audio prompts. Format a microSD card as FAT32, create an `/mp3/` folder, copy all 10 files, and insert into the DFPlayer Mini module.

### Phase 6: Program & Deploy the ESP32 Beacons
Flash the 3 ESP32 beacon boards with the iBeacon firmware, configure unique Minor IDs (1, 2, 3), and place them at 2.5m height at the station entrance, elevator lobby, and platform.

### Phase 7: Full System Demo & Testing
Power on the robot. Press the RIGHT button on the LilyGO to trigger a demo journey (Train 12626, Coach S3). Verify BLE zone detection, motor navigation, voice prompts, TFT display updates, and MQTT telemetry on the web dashboard.

---

## 5. Operational State Machine

```
  [IDLE DOCK] ────► [PASSENGER INPUT via RIGHT Button]
                           │  LilyGO TFT shows: "Press RIGHT to Start"
                           ▼
                 [LUGGAGE DETECTION]
                 HX711 reads weight > 1.5 kg
                 DFPlayer plays: "Luggage detected."
                           │
                           ▼
                 [A* PATH PLANNING]
                 ESP32-S3 calculates shortest accessible route
                 TFT shows: "Route planned..."
                           │
                           ▼
                 [AUTONOMOUS TRANSIT]
                 • STM32 drives 4WD chassis through waypoints
                 • Front obstacle < 25cm ➔ STOP + voice alert
                 • Rear obstacle < 25cm (while reversing) ➔ STOP
                 • BLE beacons update zone display on TFT
                           │
                           ▼
                 [DESTINATION ARRIVAL]
                 DFPlayer: "Arrived. Please collect luggage."
                 Waits for bag removal (< 500g)
                           │
                           ▼
                 [AUTONOMOUS RETURN]
                 Drives back to station entrance dock ➔ [IDLE DOCK]
```

---

## 6. Project Documentation Index

All details are organized into dedicated files inside your project's `instructions/` directory:

* 📄 [**`1_PROJECT_OVERALL_GUIDE.md`**](instructions/1_PROJECT_OVERALL_GUIDE.md) — *(This file)* Master roadmap, BOM, architecture, and state machine.
* 📄 [**`2_HARDWARE_CONNECTIONS.md`**](instructions/2_HARDWARE_CONNECTIONS.md) — Complete pin-by-pin hardware wiring for every single component.
* 📄 [**`3_STM32_CONNECTIONS_AND_CODE.md`**](instructions/3_STM32_CONNECTIONS_AND_CODE.md) — STM32 pinouts, CubeMX setup, and complete ready-to-flash C firmware (`main.c`).
* 📄 [**`4_ESP32S3_LILYGO_CONNECTIONS_AND_CODE.md`**](instructions/4_ESP32S3_LILYGO_CONNECTIONS_AND_CODE.md) — LilyGO T-Display-S3 wiring, Arduino IDE setup, ESP32-S3 navigation code, voice setup, and testing guide.
* 📄 [**`5_STEP_BY_STEP_CONNECT_AND_UPLOAD_GUIDE.md`**](instructions/5_STEP_BY_STEP_CONNECT_AND_UPLOAD_GUIDE.md) — Step-by-step board connection, flashing, and power-on sequence.
* 📄 [**`6_AI_VISION_PHONE_SETUP_GUIDE.md`**](instructions/6_AI_VISION_PHONE_SETUP_GUIDE.md) — Android phone AI co-processor setup (Termux + YOLOv8 + AprilTag).
* 📄 [**`COMPLETE_SAFE_WIRING_GUIDE.md`**](instructions/COMPLETE_SAFE_WIRING_GUIDE.md) — Exhaustive wire gauge, 12.3V buck calibration, common ground, and safety checklist.
* 📄 [**`7_UNIQUE_FEATURES_AND_CUSTOMER_APP_GUIDE.md`**](instructions/7_UNIQUE_FEATURES_AND_CUSTOMER_APP_GUIDE.md) — Step-by-step setup for Wheelchair Adaptation, SLAM-Lite, Battery Health, Multilingual TTS, Follow-Me, QR Scanning, and the dedicated Customer App.
