# 🔌 FILE 2: Complete Hardware Connections Guide
## Pin-by-Pin Hardware Interconnects for Every Component
### Capstone Project — Team G42 (ECE Kalasalingam Academy of Research and Education)

---

## 📑 Contents
1. [Power Distribution & 9-Cell (3S3P) Battery System](#1-power-distribution--9-cell-3s3p-battery-system)
2. [Motor Actuation: 2× BTS7960 (43A) Drivers ➔ 4 DC Motors](#2-motor-actuation-2-bts7960-43a-drivers--4-dc-motors)
3. [Obstacle Detection: 4× HC-SR04 Sensors (All 4 Pins Detailed)](#3-obstacle-detection-4-hc-sr04-sensors-all-4-pins-detailed)
4. [IMU Orientation: MPU-6050 (I2C1 on STM32)](#4-imu-orientation-mpu-6050-i2c1-on-stm32)
5. [Luggage Sensing: HX711 24-bit ADC + 50kg Load Cell](#5-luggage-sensing-hx711-24-bit-adc--50kg-load-cell)
6. [Alerts & Safety: Active Buzzer & Emergency Stop Switch](#6-alerts--safety-active-buzzer--emergency-stop-switch)
7. [Inter-Processor Link: STM32 ↔ LilyGO T-Display-S3 UART Bridge](#7-inter-processor-link-stm32--lilygo-t-display-s3-uart-bridge)
8. [LilyGO Peripherals: DFPlayer Mini Voice Module & Speaker](#8-lilygo-peripherals-dfplayer-mini-voice-module--speaker)
9. [Master Pin Allocation Summary](#9-master-pin-allocation-summary)

---

## 1. Power Distribution: 9-Cell (3S3P) Pack, 3S BMS, ON/OFF Switch & 12.6V Charger

The robot operates from a custom **9-cell Li-ion battery pack (3.7V 1200mAh each)** wired in **3S3P**:
* **Pack Voltage:** **11.1V nominal** (12.6V fully charged, 9.0V cutoff) — **exact native 12V match for the motors**.
* **Total Capacity:** **3600 mAh** (3.6 Ah).
* **Protection & Balancing:** **3S 25A / 40A Li-ion BMS Board** with integrated balance charging circuit.

```
                   ┌───────────────────────────────────────────────┐
                   │    9-CELL 3S3P LI-ION BATTERY PACK (11.1V)    │
                   │    Group 1 (3P)    Group 2 (3P)   Group 3 (3P)│
                   └──────┬──────────────┬──────────────┬──────────┘
                          │ (0V)         │ (3.7V)       │ (7.4V)   │ (11.1V)
                          ▼              ▼              ▼          ▼
                   ┌───────────────────────────────────────────────┐
                   │            3S 25A / 40A BMS BOARD             │
                   │    [B-]           [B1]           [B2]     [B+]│
                   └──────────────────────┬──────────────────┬─────┘
                                          │ [P+]             │ [P-]
                                          │                  │
 ┌──────────────────────┐                 │                  │
 │ 12.6V CC/CV Charger  │ ──────────────┐ │                  │
 │ (5.5mm DC Jack Port) │ ────────────┐ │ │                  │
 └──────────────────────┘       (GND) │ │ │                  │
                                      ▼ ▼ ▼                  │
                             [ON / OFF BUTTON]               │
                             (Main Rocker Sw)                │
                                      │                      │
                             12V Switched Bus                │
                 ┌────────────────────┴────────────────┐     │
                 │                                     │     │
                 ▼                                     ▼     │
          ┌──────────────┐                      ┌────────────┴──┐
          │ 2× BTS7960   │                      │ DC-DC Buck    │
          │ Drivers (B+) │                      │ Converter     │
          │ (12V Motors) │                      │ (IN+: 11.1V)  │
          └──────┬───────┘                      └───────┬───────┘
                 │                                      │ [OUT+: 5.10V]
                 │                                      ▼
                 │                               ┌─────────────────┐
                 │                               │ 5V Logic Rail    │
                 │                               │ LilyGO + STM32  │
                 │                               │ + DFPlayer + Sns │
                 │                               └──────┬──────────┘
                 │ [B-]                                 │ [GND]
                 ▼                                      ▼
   ═════════════════════════════════════════════════════════════════
                       MASTER COMMON GROUND BUSBAR (0V)
   ═════════════════════════════════════════════════════════════════
```

---

### A. 3S BMS Connections

| BMS Solder Pad | Connects To | Voltage Level | Function |
|---|---|---|---|
| **`B-`** | Negative terminal of Group 1 | **0.0V** | Main battery pack negative return (18 AWG) |
| **`B1`** | Junction between Group 1 (+) and Group 2 (−) | **3.7V–4.2V** | Cell balance line 1 (22 AWG) |
| **`B2`** | Junction between Group 2 (+) and Group 3 (−) | **7.4V–8.4V** | Cell balance line 2 (22 AWG) |
| **`B+`** | Positive terminal of Group 3 | **11.1V–12.6V** | Main battery pack positive (18 AWG) |
| **`P+`** | Output Positive → DC Charge Jack (+) & Main Switch | **11.1V–12.6V** | Switched system positive & charge input (16 AWG) |
| **`P-`** | Output Negative → DC Charge Jack (−) & Common GND | **0.0V** | System ground return (16 AWG) |

---

### B. ON/OFF Main Power Switch Wiring

#### 2-Pin Switch (SPST Toggle):
* **Terminal 1 (Input):** Connects to BMS Output Positive (`P+`).
* **Terminal 2 (Output):** Connects to **12V Switched Power Bus** feeding:
  1. BTS7960 Driver #1 `B+`
  2. BTS7960 Driver #2 `B+`
  3. DC-DC Buck Converter `IN+`

---

### C. Complete Power Arrow Diagram

#### 12V High-Power Lines (16–18 AWG):
```text
[BMS P+ Terminal] ──────────► [ON/OFF Switch (Terminal 1)]
[ON/OFF Switch (Terminal 2)] ► [12V Main Positive Bus]

[12V Main Positive Bus] ────► [BTS7960 Driver #1 (B+ terminal)]
[12V Main Positive Bus] ────► [BTS7960 Driver #2 (B+ terminal)]
[12V Main Positive Bus] ────► [DC-DC Buck Converter (IN+ pad)]
```

#### 5.10V Regulated Logic Lines (20–22 AWG):
```text
[Buck Converter OUT+ (5.10V)] ───► [LilyGO T-Display-S3 (5V GPIO header pin)]
[Buck Converter OUT+ (5.10V)] ───► [STM32 Nucleo (5V / CN7 Pin 18)]

[Buck Converter OUT+ (5.10V)] ───► [BTS7960 Driver #1 (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [BTS7960 Driver #1 (R_EN & L_EN tied to 5V)]

[Buck Converter OUT+ (5.10V)] ───► [BTS7960 Driver #2 (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [BTS7960 Driver #2 (R_EN & L_EN tied to 5V)]

[Buck Converter OUT+ (5.10V)] ───► [Front HC-SR04 (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [Rear  HC-SR04 (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [Left  HC-SR04 (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [Right HC-SR04 (VCC pin)]

[Buck Converter OUT+ (5.10V)] ───► [HX711 Load Cell ADC (VCC pin)]
[Buck Converter OUT+ (5.10V)] ───► [DFPlayer Mini (VCC pin)]

[STM32 Nucleo (3.3V / CN7-16)] ──► [MPU-6050 IMU (VCC pin)]  ⚠️ MUST be 3.3V!
```

#### Common Ground Return Lines:
```text
[BMS P- Terminal] ───────────────► [Master Common Ground Busbar]
[Buck Converter IN-] ────────────► [Master Common Ground Busbar]
[Buck Converter OUT-] ───────────► [Master Common Ground Busbar]
[BTS7960 Driver #1 (B-)] ────────► [Master Common Ground Busbar]
[BTS7960 Driver #2 (B-)] ────────► [Master Common Ground Busbar]
[LilyGO T-Display-S3 (GND)] ────► [Master Common Ground Busbar]
[STM32 Nucleo (GND)] ────────────► [Master Common Ground Busbar]
[4× HC-SR04 (GND)] ──────────────► [Master Common Ground Busbar]
[HX711 ADC (GND)] ───────────────► [Master Common Ground Busbar]
[DFPlayer Mini (GND)] ───────────► [Master Common Ground Busbar]
[MPU-6050 IMU (GND)] ────────────► [Master Common Ground Busbar]
```

> [!WARNING]
> **Common Ground Rule:** All ground lines (Battery P−, Buck OUT−, BTS7960 B−, STM32 GND, and LilyGO GND) **must be electrically connected together**. Without a common ground, logic signals will float and motors will twitch erratically.

---

## 2. Motor Actuation: 2× BTS7960 (43A) Drivers ➔ 4 DC Motors

Each BTS7960 driver controls **one side of the robot** with two 12V DC motors wired in parallel:

```
================= DRIVER #1 (LEFT SIDE: Front-Left & Rear-Left) =================
  BTS7960 #1 Pin      Connects To                         Purpose
  B+ ───────────────► 12V Main Battery Bus               High-current power supply
  B- ───────────────► Common Ground (GND)                High-current ground
  VCC ──────────────► 5V Logic Rail                      Driver logic supply
  GND ──────────────► Common Ground                      Logic ground
  R_EN & L_EN ──────► Tie together to 5V                 Both half-bridges permanently enabled
  RPWM ─────────────► STM32 PA7  (CN10 Pin 15)           Left Forward PWM (TIM1_CH1N)
  LPWM ─────────────► STM32 PB0  (CN7 Pin 34)            Left Reverse PWM (TIM3_CH3)
  M+ Terminal ──────► Front-Left Motor (+) AND Rear-Left Motor (+)
  M- Terminal ──────► Front-Left Motor (−) AND Rear-Left Motor (−)

================= DRIVER #2 (RIGHT SIDE: Front-Right & Rear-Right) ===============
  BTS7960 #2 Pin      Connects To                         Purpose
  B+ ───────────────► 12V Main Battery Bus               High-current power supply
  B- ───────────────► Common Ground (GND)                High-current ground
  VCC ──────────────► 5V Logic Rail                      Driver logic supply
  GND ──────────────► Common Ground                      Logic ground
  R_EN & L_EN ──────► Tie together to 5V                 Both half-bridges permanently enabled
  RPWM ─────────────► STM32 PA10 (CN10 Pin 33)           Right Forward PWM (TIM1_CH3)
  LPWM ─────────────► STM32 PA11 (CN10 Pin 14)           Right Reverse PWM (TIM1_CH4)
  M+ Terminal ──────► Front-Right Motor (+) AND Rear-Right Motor (+)
  M- Terminal ──────► Front-Right Motor (−) AND Rear-Right Motor (−)
```

> [!TIP]
> If any motor spins backward when commanded forward, simply **swap its (+) and (−) wires at the motor terminals**.

---

## 3. Obstacle Detection: 4× HC-SR04 Sensors (All 4 Pins Detailed)

Every HC-SR04 sensor has **4 pins**: `VCC`, `TRIG`, `ECHO`, `GND`.
* **`VCC`:** Connects to **5V**.
* **`GND`:** Connects to **Common GND**.
* **`TRIG`:** Connects **directly** to the STM32 pin (3.3V pulse accepted by sensor).
* **`ECHO`:** Sensor outputs **5V pulse** — **MUST pass through 1kΩ / 2kΩ voltage divider** before the STM32 GPIO (3.3V max).

### The Voltage Divider Circuit:
```
HC-SR04 ECHO (5V out) ────┬────[ 1kΩ Resistor ]────┬──── STM32 GPIO (3.3V Safe)
                          │                        │
                         GND              [ 2kΩ Resistor ]
                                                   │
                                                  GND
```

---

### Detailed Pin Connections for All 4 Sensors:

#### Sensor #1 — FRONT (Straight Ahead: 0°)
| Sensor Pin | Destination | Connection Type |
|---|---|---|
| **VCC** | 5V Power Rail | Direct wire |
| **TRIG** | STM32 **`PC8`** (CN10 Pin 2) | **Direct wire** |
| **ECHO** | STM32 **`PC9`** (CN10 Pin 1) | **Through 1kΩ / 2kΩ divider** |
| **GND** | Common GND | Direct wire |

#### Sensor #2 — REAR / BACK (Faces Backward: 180°)
| Sensor Pin | Destination | Connection Type |
|---|---|---|
| **VCC** | 5V Power Rail | Direct wire |
| **TRIG** | STM32 **`PB14`** (CN10 Pin 28) | **Direct wire** |
| **ECHO** | STM32 **`PB15`** (CN10 Pin 26) | **Through 1kΩ / 2kΩ divider** |
| **GND** | Common GND | Direct wire |

#### Sensor #3 — LEFT (Angled 45° or 90° Left)
| Sensor Pin | Destination | Connection Type |
|---|---|---|
| **VCC** | 5V Power Rail | Direct wire |
| **TRIG** | STM32 **`PB10`** (CN10 Pin 25) | **Direct wire** |
| **ECHO** | STM32 **`PC7`** (CN10 Pin 19) | **Through 1kΩ / 2kΩ divider** |
| **GND** | Common GND | Direct wire |

#### Sensor #4 — RIGHT (Angled 45° or 90° Right)
| Sensor Pin | Destination | Connection Type |
|---|---|---|
| **VCC** | 5V Power Rail | Direct wire |
| **TRIG** | STM32 **`PB12`** (CN10 Pin 20) | **Direct wire** |
| **ECHO** | STM32 **`PB13`** (CN10 Pin 22) | **Through 1kΩ / 2kΩ divider** |
| **GND** | Common GND | Direct wire |

---

## 4. IMU Orientation: MPU-6050 (I2C1 on STM32)

The MPU-6050 tracks the robot's heading angle (yaw) to guarantee accurate 90° corridor turns. It connects directly to the **STM32 Nucleo** (not the LilyGO):

| MPU-6050 Pin | STM32 Nucleo Pin | Notes |
|---|---|---|
| **VCC** | **3.3V** (CN7 Pin 16) | ⚠️ **Do NOT connect to 5V** — 3.3V only! |
| **GND** | Common GND | Ground reference |
| **SCL** | STM32 **`PB8`** (CN10 Pin 3) | I2C1 Clock (100 kHz Standard Mode) |
| **SDA** | STM32 **`PB9`** (CN10 Pin 5) | I2C1 Data (100 kHz Standard Mode) |
| **AD0** | Common GND | Pull to GND → I2C address `0x68` |
| **INT** | Not connected | Optional interrupt (polling used) |

---

## 5. Luggage Sensing: HX711 24-bit ADC + 50kg Load Cell

The load cell is mounted underneath the top luggage tray to detect when a passenger places baggage. It connects to the **STM32 Nucleo**:

### A. HX711 Module to STM32
| HX711 Pin | STM32 Nucleo Pin | Function |
|---|---|---|
| **VCC** | 5V Rail | Power supply |
| **GND** | Common GND | Ground |
| **PD_SCK** | STM32 **`PA0`** (CN7 Pin 28) | Serial clock pulse (GPIO Output) |
| **DOUT (DT)** | STM32 **`PA1`** (CN7 Pin 30) | Serial data output (GPIO Input) |

### B. Load Cell 4 Wires to HX711 Terminal Block
* **`E+` (Excitation Positive):** **Red wire**
* **`E−` (Excitation Negative):** **Black wire**
* **`A+` (Signal Positive):** **White wire**
* **`A−` (Signal Negative):** **Green wire**

---

## 6. Alerts & Safety: Active Buzzer & Emergency Stop Switch

### A. Active Buzzer (5V)
* **(+) Terminal:** Connect to STM32 **`PA4`** (CN7 Pin 32) through a **100Ω resistor** (limits current).
* **(−) Terminal:** Connect to Common GND.

### B. Emergency Stop Switch (Latching Push Switch)
* **Terminal 1:** Connect to STM32 **`PC13`** (CN7 Pin 23).
* **Terminal 2:** Connect to Common GND.
* *(STM32 internal pull-up holds PC13 HIGH; pressing the switch grounds PC13 and triggers an instant hardware motor cutoff via EXTI interrupt.)*

---

## 7. Inter-Processor Link: STM32 ↔ LilyGO T-Display-S3 UART Bridge

This is the primary data highway between the high-level ESP32-S3 brain and the real-time STM32 controller.

```
  ┌─────────────────────────────────────────────────────────────────┐
  │      STM32 ↔ LilyGO T-Display-S3 UART2 SERIAL BRIDGE           │
  │      (3.3V Logic — DIRECT WIRE, NO LEVEL SHIFTER NEEDED)        │
  │                                                                 │
  │  STM32 PA2 (USART2_TX / CN10 Pin 35) ──────► LilyGO GPIO18 (RX)│
  │  STM32 PA3 (USART2_RX / CN10 Pin 37) ◄────── LilyGO GPIO17 (TX)│
  │  STM32 GND (CN7 Pin 20)              ────────LilyGO GND         │
  │                                                                 │
  │  Baud Rate: 115,200 bps  |  Format: 8-N-1                       │
  │                                                                 │
  │  LilyGO → STM32 (Motor Commands):                               │
  │    {"lm":550,"rm":550}\n   (PWM values -999 to +999)            │
  │                                                                 │
  │  STM32 → LilyGO (Sensor Telemetry @ 40 Hz):                    │
  │    {"f":124.5,"b":180.2,"l":85.0,"r":92.3,                     │
  │     "yaw":0.00,"wt":2350,"es":0}\n                              │
  └─────────────────────────────────────────────────────────────────┘
```

| Connection | From | To | Wire |
|---|---|---|---|
| **TX → RX** | STM32 `PA2` (CN10-35) | LilyGO `GPIO18` | Dupont female-female |
| **RX ← TX** | LilyGO `GPIO17` | STM32 `PA3` (CN10-37) | Dupont female-female |
| **GND** | STM32 `GND` (CN7-20) | LilyGO `GND` | Dupont female-female |

> [!IMPORTANT]
> Both boards use 3.3V logic. **No voltage dividers or level shifters are needed** between the STM32 and LilyGO T-Display-S3. This simplifies wiring significantly compared to the previous Raspberry Pi setup.

---

## 8. LilyGO Peripherals: DFPlayer Mini Voice Module & Speaker

The DFPlayer Mini replaces the PAM8403 amplifier + Raspberry Pi audio pipeline with a self-contained MP3 player module.

| DFPlayer Pin | Connects To | Notes |
|---|---|---|
| **VCC** | 5V Rail (Buck OUT+) | Power supply |
| **GND** | Common GND | Ground |
| **RX** | LilyGO **GPIO43** (UART1_TX) | Receives play commands from ESP32-S3 |
| **TX** | LilyGO **GPIO44** (UART1_RX) | Optional feedback / ACK |
| **SPK_1** | Speaker (+) terminal | Direct to 3Ω–8Ω 3W speaker |
| **SPK_2** | Speaker (−) terminal | Direct to 3Ω–8Ω 3W speaker |

```
  DFPlayer Mini connections:
  ┌──────────────────────────────────────────────────────────────┐
  │   VCC  ──► 5V Rail                                          │
  │   GND  ──► Common GND Busbar                                │
  │   RX   ──► LilyGO GPIO43 (UART1 TX)   [Command line]        │
  │   TX   ──► LilyGO GPIO44 (UART1 RX)   [Optional ACK]        │
  │   SPK1 ──► 3W Speaker (+) Terminal     [Direct drive]        │
  │   SPK2 ──► 3W Speaker (−) Terminal     [Direct drive]        │
  │                                                              │
  │   microSD slot: insert FAT32 card with /mp3/0001.mp3...      │
  └──────────────────────────────────────────────────────────────┘
```

> [!NOTE]
> The DFPlayer Mini has an **onboard 3W Class-D amplifier** — connect the 3W speaker directly without any external PAM8403 amplifier.

---

## 9. Master Pin Allocation Summary

```
                      STM32 NUCLEO-F401RE
            CN7 (Left Header)          CN10 (Right Header)
       3.3V ── Pin 16             Pin 1  ── PC9   (Front Echo via divider)
       5.0V ── Pin 18             Pin 2  ── PC8   (Front Trig)
        GND ── Pin 20             Pin 3  ── PB8   (IMU SCL)
       PB8  ── Pin 2  (IMU SCL)   Pin 5  ── PB9   (IMU SDA)
       PB9  ── Pin 4  (IMU SDA)   Pin 14 ── PA11  (Right Reverse PWM)
       PC13 ── Pin 23 (E-Stop)    Pin 15 ── PA7   (Left Forward PWM)
       PA0  ── Pin 28 (HX711 SCK) Pin 19 ── PC7   (Left Echo via divider)
       PA1  ── Pin 30 (HX711 DT)  Pin 20 ── PB12  (Right Trig)
       PA4  ── Pin 32 (Buzzer)    Pin 22 ── PB13  (Right Echo via divider)
       PB0  ── Pin 34 (L Rev PWM) Pin 25 ── PB10  (Left Trig)
                                  Pin 26 ── PB15  (Rear Echo via divider)
                                  Pin 28 ── PB14  (Rear Trig)
                                  Pin 33 ── PA10  (Right Forward PWM)
                                  Pin 35 ── PA2   (USART2 TX → LilyGO GPIO18)
                                  Pin 37 ── PA3   (USART2 RX ← LilyGO GPIO17)

═══════════════════════════════════════════════════════════════
              LILYGO T-DISPLAY-S3 (ESP32-S3)
═══════════════════════════════════════════════════════════════
   5V  ──► DC-DC Buck OUT+ (5.10V)
   GND ──► Common Ground Busbar
   GPIO17 ──► STM32 PA3 / CN10-37  (UART2 TX → STM32 RX)
   GPIO18 ◄── STM32 PA2 / CN10-35  (UART2 RX ← STM32 TX)
   GPIO43 ──► DFPlayer Mini RX     (UART1 TX → Voice Module)
   GPIO44 ◄── DFPlayer Mini TX     (UART1 RX ← Voice Module, optional)
   GPIO6  ──► I2C SDA (reserved for future external sensor)
   GPIO7  ──► I2C SCL (reserved for future external sensor)
   GPIO0  ── BTN_LEFT (onboard — no external wiring)
   GPIO14 ── BTN_RIGHT (onboard — no external wiring)
   TFT    ── Onboard ST7789 170×320 (no external wiring needed)
   BLE    ── Onboard 2.4 GHz antenna (scans ESP32 iBeacons)
   WiFi   ── Onboard 2.4 GHz antenna (MQTT telemetry)
```
