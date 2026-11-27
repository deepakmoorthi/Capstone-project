# 🚀 STEP-BY-STEP BOARD CONNECTION & CODE UPLOAD GUIDE
### Autonomous Passenger-Assistance & Luggage Escort Robot — Team G42
**Department of Electronics and Communication Engineering**  
**Kalasalingam Academy of Research and Education**

---

## 📑 Contents
1. [System Architecture Overview](#1-system-architecture-overview)
2. [Board-to-Board Interconnection (Wiring)](#2-board-to-board-interconnection-wiring)
3. [Complete Peripheral & Sensor Pinout Mapping](#3-complete-peripheral--sensor-pinout-mapping)
4. [Board 1: Uploading Firmware to STM32 Nucleo-F401RE](#4-board-1-uploading-firmware-to-stm32-nucleo-f401re)
5. [Board 2: Uploading Code to LilyGO T-Display-S3 (ESP32-S3)](#5-board-2-uploading-code-to-lilygo-t-display-s3-esp32-s3)
6. [Hardware Bootloader Sequence (Fixing Upload Timeouts)](#6-hardware-bootloader-sequence-fixing-upload-timeouts)
7. [End-to-End System Integration & Live Verification](#7-end-to-end-system-integration--live-verification)

---

## 1. System Architecture Overview

The robot's dual-processor architecture divides duties between real-time low-level safety control and high-level autonomous navigation:

```
┌────────────────────────────────────────────────────────┐
│             LILYGO T-DISPLAY-S3 (ESP32-S3)             │
│  • 1.9" ST7789 Color TFT Display Mirror                │
│  • BLE 5.0 Beacon Scanning & Kalman Distance Filter    │
│  • A* Waypoint Path Planning (South Gate → P5 Coach S3)│
│  • WiFi Telemetry Stream to MERN Web Dashboard         │
│  • DFPlayer Mini MP3 Voice Announcements               │
└──────────────────────────┬─────────────────────────────┘
                           │
             Full-Duplex UART2 Serial Bridge
              115,200 Baud · Direct 3.3V Logic
                           │
┌──────────────────────────▼─────────────────────────────┐
│                 STM32 NUCLEO-F401RE                    │
│  • Deterministic 40 Hz FreeRTOS Control Loop           │
│  • 4WD Locomotion: 2× BTS7960 43A Motor Drivers (21kHz)│
│  • 4× HC-SR04 Ultrasonic Sonar E-Stop (<25cm in 10ms)  │
│  • MPU-6050 6-DOF IMU Heading/Yaw Angle Tracking       │
│  • HX711 24-bit ADC + 50kg Luggage Weight Cell         │
│  • Hardware E-Stop Switch & Active Safety Buzzer       │
└────────────────────────────────────────────────────────┘
```

---

## 2. Board-to-Board Interconnection (Wiring)

The STM32 Nucleo and the LilyGO T-Display-S3 communicate over a high-speed hardware UART link.

> [!IMPORTANT]
> **Voltage Compatibility:** Both the STM32F401RE and ESP32-S3 use **3.3V logic levels**. You **must connect them directly** using female-to-female Dupont jumper wires. **No logic level converters or voltage dividers are required** between these two boards.

```
   ┌────────────────────────────────────────────────────────────────┐
   │             STM32 ↔ LILYGO UART2 SERIAL BRIDGE                 │
   │                                                                │
   │  STM32 PA2 (Morpho CN10 Pin 35) ────────► LilyGO GPIO18 (RX)   │
   │  STM32 PA3 (Morpho CN10 Pin 37) ◄──────── LilyGO GPIO17 (TX)   │
   │  STM32 GND (Morpho CN7 Pin 20)  ───────── LilyGO GND           │
   └────────────────────────────────────────────────────────────────┘
```

### Table 2.1: Inter-Board Connections
| Connection | From: STM32 Nucleo-F401RE | To: LilyGO T-Display-S3 | Cable Type | Signal Description |
|---|---|---|---|---|
| **TX ➔ RX** | **`PA2`** (CN10 Pin 35 / D1) | **`GPIO18`** | Dupont F-to-F | 40 Hz Sensor Telemetry Stream |
| **RX ◄─ TX** | **`PA3`** (CN10 Pin 37 / D0) | **`GPIO17`** | Dupont F-to-F | Motor Drive Commands `{"lm":..,"rm":..}` |
| **GND** | **`GND`** (CN7 Pin 20) | **`GND`** | Dupont F-to-F | **Mandatory Common Reference Ground** |

---

## 3. Complete Peripheral & Sensor Pinout Mapping

### Table 3.1: STM32 Nucleo-F401RE Connections

| Component | Pin Label | STM32 Pin | Header Location | Description / Signal |
|---|---|---|---|---|
| **MPU-6050 (IMU)** | `VCC` | **3.3V** | CN7 Pin 16 | ⚠️ **3.3V ONLY** (Do NOT connect to 5V) |
| | `GND` | **GND** | CN7 Pin 20 | Common Ground |
| | `SCL` | **PB8** | CN10 Pin 3 (D15) | I2C1 Clock (100 kHz) |
| | `SDA` | **PB9** | CN10 Pin 5 (D14) | I2C1 Data |
| **HX711 (Load Cell)** | `VCC` | **5.0V** | CN7 Pin 18 | 5V Power rail from Buck converter |
| | `GND` | **GND** | CN7 Pin 22 | Common Ground |
| | `PD_SCK` | **PA0** | CN7 Pin 28 (A0) | Serial Clock Output |
| | `DOUT` | **PA1** | CN7 Pin 30 (A1) | Serial Data Input |
| **BTS7960 #1 (Left Motors)** | `RPWM` | **PA7** | CN10 Pin 15 (D11) | Forward PWM (TIM1_CH1N, 21 kHz) |
| | `LPWM` | **PB0** | CN7 Pin 34 (A3) | Reverse PWM (TIM3_CH3, 21 kHz) |
| **BTS7960 #2 (Right Motors)**| `RPWM` | **PA10** | CN10 Pin 33 (D2) | Forward PWM (TIM1_CH3, 21 kHz) |
| | `LPWM` | **PA11** | CN10 Pin 14 | Reverse PWM (TIM1_CH4, 21 kHz) |
| **HC-SR04 Front Sonar** | `TRIG` | **PC8** | CN10 Pin 2 | 10 µs Trigger Pulse Output |
| | `ECHO` | **PC9** | CN10 Pin 1 | **Via 1kΩ/2kΩ divider (5V ➔ 3.3V)** |
| **HC-SR04 Rear Sonar** | `TRIG` | **PB14** | CN10 Pin 28 | 10 µs Trigger Pulse Output |
| | `ECHO` | **PB15** | CN10 Pin 26 | **Via 1kΩ/2kΩ divider (5V ➔ 3.3V)** |
| **HC-SR04 Left Sonar** | `TRIG` | **PB10** | CN10 Pin 25 (D6) | 10 µs Trigger Pulse Output |
| | `ECHO` | **PC7** | CN10 Pin 19 | **Via 1kΩ/2kΩ divider (5V ➔ 3.3V)** |
| **HC-SR04 Right Sonar** | `TRIG` | **PB12** | CN10 Pin 16 | 10 µs Trigger Pulse Output |
| | `ECHO` | **PB13** | CN10 Pin 30 | **Via 1kΩ/2kΩ divider (5V ➔ 3.3V)** |
| **Emergency Stop Button** | Contact 1 / 2 | **PC13** & **GND** | CN7 Pin 23 & GND | Normally Closed (NC), Active LOW |
| **Piezo Buzzer** | (+) / (−) | **PA4** & **GND** | CN7 Pin 32 & GND | Connected through 100Ω resistor |

---

### Table 3.2: LilyGO T-Display-S3 External Wiring

| Module | Module Pin | LilyGO Pin | Notes |
|---|---|---|---|
| **DFPlayer Mini Voice** | `VCC` | **5.0V** | From DC-DC Buck Converter 5V Rail |
| | `GND` | **GND** | Common Ground Busbar |
| | `RX` | **GPIO43** | Receives commands (UART1 TX) |
| | `TX` | **GPIO44** | Status/ACK (UART1 RX, optional) |
| | `SPK_1` / `SPK_2` | 3W Speaker (+ / −) | Direct drive to 3W 8Ω speaker |
| **Power Supply** | `5V` (Header pin) | 5.10V Buck OUT+ | Powers board during untethered run |
| | `GND` | Common Ground | Common return |
| **USB-C Port** | — | PC USB Port | Firmware flashing & serial debugging |

---

## 4. Board 1: Uploading Firmware to STM32 Nucleo-F401RE

**Firmware Location:** `embedded/stm32_firmware/Core/Src/main.c`

### Method A: Using STM32CubeIDE (Recommended)
1. **Connect to PC**:
   - Plug a **USB Mini-B** cable into the top ST-LINK USB port of the Nucleo board and connect to your PC.
   - The ST-LINK status LED (`LD1`) will illuminate RED, then turn GREEN once drivers enumerate.
   - A removable drive named **`NODE_F401RE`** will appear in Windows File Explorer.
2. **Open the Project**:
   - Launch **STM32CubeIDE**.
   - Click **File → Open Projects from File System...**
   - Click **Directory...**, navigate to your project directory:  
     `c:\Users\deepakmoorthi\OneDrive\Pictures\project_cap2\project_cap_esplilygo\embedded\stm32_firmware`
   - Click **Finish**.
3. **Build the Binary**:
   - Press **`Ctrl + B`** (or click **Project → Build All**).
   - Verify the console displays:
     ```
     arm-none-eabi-size stm32_firmware.elf
     text: 42180   data: 412   bss: 2840
     Build Finished. 0 errors, 0 warnings.
     ```
4. **Flash the Board**:
   - Click the green **Run** icon (or press **`Ctrl + F11`**).
   - In the "Edit configuration" dialog, leave defaults and click **OK**.
   - ST-LINK will flash the chip. `LD1` will flash red/green rapidly.
5. **Verify Operation**:
   - User LED **`LD2` (Green)** on the Nucleo board will blink at **2 Hz**, confirming the FreeRTOS 40 Hz control scheduler is running.

---

### Method B: Drag-and-Drop via ST-LINK USB Drive
1. Locate the compiled binary file:  
   `embedded/stm32_firmware/Debug/stm32_firmware.bin`
2. Open Windows File Explorer and navigate to the **`NODE_F401RE`** drive.
3. Drag and drop the `.bin` file directly onto the drive.
4. `LD1` will blink rapidly for 3 seconds. Once complete, the board automatically reboots into the updated firmware.

---

## 5. Board 2: Uploading Code to LilyGO T-Display-S3 (ESP32-S3)

**Sketch Location:** `embedded/esp32s3_lilygo/navigation_manager/navigation_manager.ino`

### Step 1: Open Sketch in Arduino IDE
1. Launch **Arduino IDE 2.x**.
2. Go to **File → Open...** and select:  
   `c:\Users\deepakmoorthi\OneDrive\Pictures\project_cap2\project_cap_esplilygo\embedded\esp32s3_lilygo\navigation_manager\navigation_manager.ino`

---

### Step 2: Configure Arduino IDE Tools Settings
In the **Tools** menu, configure the exact options listed below:

| Setting | Required Value | Notes |
|---|---|---|
| **Board** | **`ESP32S3 Dev Module`** | or `LilyGo T-Display-S3` |
| **Port** | **`COMx`** | Select the active serial port (e.g. `COM6`) |
| **USB CDC On Boot** | **`Enabled`** | **Mandatory** for Serial Monitor output |
| **CPU Frequency** | **`240MHz (WiFi)`** | Maximum performance |
| **Flash Mode** | **`QIO 80MHz`** | High-speed quad I/O flash |
| **Flash Size** | **`16MB (128Mb)`** | LilyGO board features 16MB flash |
| **Partition Scheme** | **`16M Flash (3MB APP/9.9MB FATFS)`** | Prevents sketch overflow errors |
| **PSRAM** | **`OPI PSRAM`** | Enables onboard 2MB octal PSRAM |
| **Upload Mode** | **`UART0 / Hardware CDC`** | Default USB interface |
| **Upload Speed** | **`115200`** *(or `460800`)* | Use `115200` to prevent sync timeouts |

---

## 6. Hardware Bootloader Sequence (Fixing Upload Timeouts)

If you see:
```text
A serial exception error occurred: Write timeout
- OR -
A fatal error occurred: Unable to verify flash chip connection (No serial data received.)
```
The ESP32-S3 USB CDC port is busy executing user code. You must enter **Hardware Download Mode**:

```
           ┌───────────────────────────────────────────────┐
           │   LILYGO T-DISPLAY-S3 BOOTLOADER SEQUENCE     │
           │                                               │
           │   1. Press and HOLD the [BOOT] button (GPIO0) │
           │   2. Press and RELEASE the [RST] button once  │
           │   3. RELEASE the [BOOT] button                │
           └───────────────────────────────────────────────┘
```

1. Connect the LilyGO board using a certified **USB-C Data Cable** (ensure it is not a charge-only cable).
2. Locate the two tactile buttons along the side of the board: **`BOOT`** and **`RST`**.
3. **Press and hold `BOOT`**.
4. While holding `BOOT`, **press and release `RST`**.
5. **Release `BOOT`**.
6. The ESP32-S3 is now waiting in ROM bootloader mode.
7. Click the **Upload Arrow** in Arduino IDE (`Ctrl + U`).
8. The upload will complete cleanly:
   ```text
   Writing at 0x00010000... (100 %)
   Wrote 948829 bytes to flash in 18.2s.
   Hash of data verified.
   Leaving...
   Hard resetting via RTS pin...
   ```
9. **Press `RST` once** to boot into the new navigation firmware.

---

## 7. End-to-End System Integration & Live Verification

Once both boards are connected and powered:

### 1. Visual Verification on LilyGO 1.9" TFT
* The display turns on with the **Indian Railways / RailBot** interface.
* The header displays: `NDLS-RB-01 · PLATFORM ASSIST DIVISION`.
* Status badge displays: `DOCKED / READY`.

### 2. Live Telemetry Verification (STM32 ➔ LilyGO)
* Open Arduino IDE **Serial Monitor** at **115,200 baud**.
* Move your hand towards the front ultrasonic sensor:
  - The front distance reading updates immediately (e.g., `F: 18cm`).
  - If distance drops below **25 cm**, the buzzer beeps and the display shows `OBSTACLE DETECTED`.

### 3. Locomotion Verification (LilyGO ➔ STM32)
* On the Web Dashboard at [http://localhost:5173/](http://localhost:5173/):
  - Click **Dispatch to Coach S3, Platform 5**.
* The LilyGO translates the route and sends motor commands over UART2:
  ```json
  {"lm":500,"rm":500}
  ```
* The STM32 receives the command, generates 21 kHz PWM on `PA7`/`PA10`, and the 4WD drive wheels begin forward motion smoothly.

### 4. Emergency Stop Safety Check
* Press the physical E-Stop button connected to STM32 `PC13`:
  - Locomotion immediately halts (<10 ms).
  - The Web Dashboard and onboard screen both turn RED with the `E-STOP ENGAGED` alert.
  - Release the button and click **Resume** on the dashboard to continue autonomous escort.
