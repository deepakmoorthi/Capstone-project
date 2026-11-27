# ⚡ COMPLETE SAFE WIRING GUIDE — Every Wire, Every Pin, Every Setting
## Autonomous Passenger-Assistance Robot (Team G42 — ECE KARE)
### Read BEFORE touching any wire. Circuit bursting happens when you skip this.

---

> [!CAUTION]
> **YOUR BATTERY OUTPUTS 12.3 V. This will instantly destroy the ESP32-S3, STM32, and sensors if connected directly. Always use the buck converter first. Do NOT skip the power section.**

---

## 📋 TABLE OF CONTENTS

1. [Tools & Supplies You Need First](#1-tools--supplies-you-need-first)
2. [Wire Types & Thickness Guide](#2-wire-types--thickness-guide)
3. [SECTION A — POWER (Most Critical — Do This First)](#section-a--power-most-critical--do-this-first)
   - [A1. Understanding Your Battery Output](#a1-understanding-your-battery-output)
   - [A2. Buck Converter Setup (12 V → 5 V)](#a2-buck-converter-setup-12-v--5-v)
   - [A3. Power Distribution Plan](#a3-power-distribution-plan)
   - [A4. Common Ground Busbar (NEVER Skip)](#a4-common-ground-busbar-never-skip)
   - [A5. BMS Connections](#a5-bms-connections)
   - [A6. Main ON/OFF Switch](#a6-main-onoff-switch)
   - [A7. Safety Checklist Before First Power-ON](#a7-safety-checklist-before-first-power-on)
4. [SECTION B — Motor Drivers (BTS7960 × 2)](#section-b--motor-drivers-bts7960--2)
5. [SECTION C — STM32 Nucleo-F401RE](#section-c--stm32-nucleo-f401re)
6. [SECTION D — LilyGO T-Display-S3 (ESP32-S3)](#section-d--lilygo-t-display-s3-esp32-s3)
7. [SECTION E — HC-SR04 Ultrasonic Sensors × 4](#section-e--hc-sr04-ultrasonic-sensors--4)
8. [SECTION F — MPU-6050 IMU](#section-f--mpu-6050-imu)
9. [SECTION G — HX711 Load Cell ADC](#section-g--hx711-load-cell-adc)
10. [SECTION H — DFPlayer Mini + Speaker](#section-h--dfplayer-mini--speaker)
11. [SECTION I — Buzzer & Emergency Stop Switch](#section-i--buzzer--emergency-stop-switch)
12. [SECTION J — STM32 ↔ LilyGO UART Bridge](#section-j--stm32--lilygo-uart-bridge)
13. [SECTION K — Android Phone (AI Co-Processor)](#section-k--android-phone-ai-co-processor)
14. [SECTION L — ESP32 BLE Beacons × 3](#section-l--esp32-ble-beacons--3)
15. [SOFTWARE SETTINGS — Every Change You Must Make](#software-settings--every-change-you-must-make)
16. [Reference Videos (YouTube)](#reference-videos-youtube)
17. [Final Master Verification Checklist](#final-master-verification-checklist)

---

## 1. Tools & Supplies You Need First

Gather everything **before** you start. Do not start without a multimeter.

| Tool | Why You Need It |
|---|---|
| **Digital Multimeter (DMM)** | ESSENTIAL. Measure voltage before connecting anything. No multimeter = risk of burning boards. |
| **Soldering iron (25–40W) + solder** | For connecting high-current wires to BTS7960 terminals and BMS pads |
| **Wire stripper** | Strip 5–10 mm of insulation cleanly |
| **Small flat-head & Phillips screwdrivers** | Tighten terminal block screws on BTS7960 and buck converter |
| **Heat-shrink tubing (3 mm, 6 mm)** | Insulate all soldered joints — prevents shorts |
| **Dupont female-female jumper wires (20 cm)** | Signal wires: STM32 ↔ LilyGO, sensors |
| **Breadboard or terminal strip** | Make a common GND busbar |
| **Electrical tape** | Secondary insulation, label wires |
| **1kΩ and 2kΩ resistors (8 of each)** | HC-SR04 ECHO voltage dividers |
| **100Ω resistor (1 piece)** | Buzzer current limiter |
| **Zip ties / velcro** | Keep wire bundles neat and prevent accidental pulls |

---

## 2. Wire Types & Thickness Guide

> [!IMPORTANT]
> Using too-thin wire on a high-current path causes the wire to heat up, melt insulation, and start a fire. Using too-thick wire on signal paths makes connectors impossible. Match wire thickness to current.

### Wire Gauge Reference Table

| Wire Gauge (AWG) | Max Safe Current | Where To Use In This Project |
|---|---|---|
| **16 AWG** | 13 A continuous | Battery + to BTS7960 Motor Driver high-current terminals |
| **18 AWG** | 10 A continuous | BMS P+ / P− to main ON/OFF switch; switch output to 12 V bus |
| **20 AWG** | 7 A continuous | DC-DC Buck converter input wires (12 V in) |
| **22 AWG** | 3 A continuous | Buck converter 5 V output to logic boards (STM32, LilyGO, sensors) |
| **24–26 AWG (Dupont jumper)** | 1 A max | All signal wires: TRIG, ECHO, TX, RX, SCL, SDA, PWM, GPIO |
| **26 AWG (load cell ribbon)** | Signal only | 4-wire load cell to HX711 |
| **22 AWG stranded (speaker)** | Signal/power | DFPlayer SPK+ and SPK− to speaker |

### Wire Colour Convention (Follow This — It Prevents Confusion)

| Colour | Use |
|---|---|
| **Red** | Positive power (+V) |
| **Black** | Ground / Negative (GND / 0 V) |
| **Yellow or Orange** | 12 V switched bus |
| **Green** | Signal lines (TRIG, TX, SCL, etc.) |
| **Blue** | Signal lines (ECHO, RX, SDA, etc.) |
| **White** | 5 V logic supply lines |
| **Brown** | 3.3 V supply to MPU-6050 |

### Connector Types Used

| Connector | Used For |
|---|---|
| **Screw terminal block** | BTS7960 motor outputs, motor wires |
| **Dupont female-female pin** | STM32 CN7/CN10 header to LilyGO, sensors |
| **Dupont female-male pin** | Sensor VCC/GND to breadboard |
| **Bare solder joint + heat shrink** | BMS pads, buck converter pads |
| **DC barrel jack (5.5 × 2.1 mm)** | Charger connection point |

---

## SECTION A — POWER (Most Critical — Do This First)

### A1. Understanding Your Battery Output

Your **3S3P Li-ion pack** outputs:
- **12.6 V** when fully charged
- **11.1 V** nominal
- **12.3 V** is what you're measuring — this is **normal** (between full and nominal)

**What each component needs:**

| Component | Needed Voltage | Maximum Tolerance |
|---|---|---|
| DC Motors (via BTS7960) | 12 V (direct battery) | Up to 13 V is fine |
| BTS7960 Logic VCC | 5 V | 3.3 V – 5 V |
| STM32 Nucleo | 5 V (via USB header) | 4.5 V – 5.5 V |
| LilyGO T-Display-S3 | 5 V (via 5V pin) | 4.7 V – 5.3 V |
| HC-SR04 Sensors | 5 V | 4.5 V – 5 V |
| DFPlayer Mini | 5 V | 4.2 V – 5.5 V |
| HX711 ADC | 5 V | 4.5 V – 5 V |
| MPU-6050 IMU | **3.3 V ONLY** | **NEVER give 5 V — it will die** |
| Active Buzzer | 5 V | 3.3 V – 5 V |

**Problem:** Your 12.3 V battery will instantly destroy everything except the motors.  
**Solution:** Use a DC-DC Buck Converter to bring it down to exactly 5.10 V for all logic.

---

### A2. Buck Converter Setup (12 V → 5 V)

**Use:** XL4015 or LM2596 adjustable DC-DC buck converter module.

#### Step-by-Step Buck Converter Wiring & Calibration:

**Step 1 — Do NOT connect the battery yet. Leave battery disconnected.**

**Step 2 — Identify the buck converter pads/terminals:**
```
Buck Converter (XL4015 / LM2596)
┌──────────────────────────────┐
│  IN+   IN−   OUT+   OUT−    │
│  (12V) (GND) (5V)  (GND)   │
│           [ADJ POT]          │
└──────────────────────────────┘
```

**Step 3 — Wire IN+ and IN− first (do not connect to battery yet):**
- Use **20 AWG red wire**: Solder to `IN+` pad. Leave the other end free.
- Use **20 AWG black wire**: Solder to `IN−` pad. Leave the other end free.

**Step 4 — Wire OUT+ and OUT− to a temporary test point:**
- Use **22 AWG white wire**: Solder to `OUT+` pad.
- Use **22 AWG black wire**: Solder to `OUT−` pad.

**Step 5 — Set the output voltage BEFORE connecting anything to it:**
1. Temporarily connect the buck's `IN+` and `IN−` to the **battery terminals** (or use a 12 V DC power adapter for safer calibration).
2. Set multimeter to DC voltage. Touch **red probe to `OUT+`**, black probe to `OUT−`.
3. Turn the small **blue trim potentiometer** on the board with a small flat-head screwdriver.
   - Turn **counter-clockwise** to lower voltage, **clockwise** to raise it.
4. Adjust until the multimeter reads **5.10 V** (not 5.0, not 5.2 — exactly 5.10 V).
5. Disconnect the input power.

> [!WARNING]
> If you skip the calibration step and connect a mis-calibrated buck converter to your boards, you can feed 7–8 V to them and permanently destroy them. This is likely what happened in your previous circuit burst.

---

### A3. Power Distribution Plan

This is the **complete map** of where every power wire goes. Wire it exactly as shown.

```
BATTERY PACK (12.3 V)
       │
       ▼
  [3S BMS Board]
  P+ ──────────────────────► [Main ON/OFF Rocker Switch — Terminal 1]
  P- ──────────────────────► [Master GND Busbar]
                                        │
                             [Switch Terminal 2]
                                        │
                    ┌───────────────────┴───────────────────┐
                    │                                       │
                    ▼                                       ▼
         [BTS7960 Driver #1 — B+]             [BTS7960 Driver #2 — B+]
         (12 V high-current)                  (12 V high-current)
                                       Also:
                                       [DC-DC Buck Converter — IN+]
                                                │
                                   [Buck Converter — OUT+ = 5.10 V]
                                                │
              ┌─────────────────────────────────┼──────────────────────────┐
              │                                 │                          │
              ▼                                 ▼                          ▼
    [STM32 Nucleo — 5V pin]        [LilyGO T-Display-S3 — 5V]   [All Sensors — VCC]
              │
     Internal 3.3V LDO
              │
              ▼
    [MPU-6050 — VCC]  ← Take 3.3V from STM32's CN7-16 pin, NOT from buck!
```

---

### A4. Common Ground Busbar (NEVER Skip)

A "common ground busbar" means **one single point** where all GND wires meet. Use a **strip of breadboard** or a **4-way screw terminal block** as your busbar.

**All of the following MUST connect to this single busbar:**

```
GND Busbar ◄── Battery BMS P- terminal          (18 AWG black)
GND Busbar ◄── Buck Converter IN-               (20 AWG black)
GND Busbar ◄── Buck Converter OUT-              (22 AWG black)
GND Busbar ◄── BTS7960 Driver #1 B- terminal   (16 AWG black)
GND Busbar ◄── BTS7960 Driver #2 B- terminal   (16 AWG black)
GND Busbar ◄── STM32 Nucleo GND (CN7 Pin 20)   (22 AWG / Dupont)
GND Busbar ◄── LilyGO T-Display-S3 GND pin     (22 AWG / Dupont)
GND Busbar ◄── All 4× HC-SR04 GND pins         (Dupont)
GND Busbar ◄── MPU-6050 GND                    (Dupont)
GND Busbar ◄── HX711 GND                       (Dupont)
GND Busbar ◄── DFPlayer Mini GND               (Dupont)
GND Busbar ◄── Active Buzzer − terminal        (Dupont)
```

> [!CAUTION]
> **A floating ground (not connecting all GNDs together) is the #1 reason circuits burn.** When the STM32 and BTS7960 do not share a ground, the PWM signal voltage appears as 12 V relative to the driver's floating reference, sending 12 V logic into a 5 V-rated input — which burns the chip instantly.

---

### A5. BMS Connections

The **3S BMS** has solder pads on the PCB:

| BMS Pad | Wire To | AWG | Description |
|---|---|---|---|
| **B−** | Negative terminal of Cell Group 1 | 18 AWG | Pack negative return |
| **B1** | Junction between Group 1 (+) and Group 2 (−) | 22 AWG | Balance wire 1 |
| **B2** | Junction between Group 2 (+) and Group 3 (−) | 22 AWG | Balance wire 2 |
| **B+** | Positive terminal of Cell Group 3 | 18 AWG | Pack positive |
| **P+** | → Main ON/OFF switch Terminal 1 | 18 AWG | Switched output positive |
| **P−** | → Master GND Busbar | 18 AWG | System ground |

**How to solder BMS pads safely:**
1. Tin the pad first (melt a small amount of solder onto the pad alone).
2. Strip 8 mm of wire insulation.
3. Twist wire strands together.
4. Hold wire tip against tinned pad, press iron for 2–3 seconds.
5. Remove iron, hold wire still for 5 seconds until solder cools.
6. Slide heat-shrink over joint before soldering, then slide over and heat with lighter.

---

### A6. Main ON/OFF Switch

Use a **latching rocker switch (SPST)** rated at minimum **10 A / 125 V**.

```
Wire terminal 1 ◄── BMS P+ output (18 AWG red)
Wire terminal 2 ──► 12 V Switched Power Bus (18 AWG orange/yellow)
```

The 12 V Switched Power Bus then splits to:
- BTS7960 #1 B+ (16 AWG)
- BTS7960 #2 B+ (16 AWG)
- Buck Converter IN+ (20 AWG)

---

### A7. Safety Checklist Before First Power-ON

Go through this **line by line** before turning on the switch:

```
[ ] Multimeter set to DC Voltage 20V range
[ ] Buck converter output measured at 5.10 V with no boards connected
[ ] BTS7960 B+ and B- confirmed: 12 V across terminals (motors only)
[ ] STM32 5V pin measured: 5.10 V (from buck, not from USB simultaneously)
[ ] LilyGO 5V pin measured: 5.10 V
[ ] MPU-6050 VCC connected to STM32 3.3V pin (CN7-16), not 5V
[ ] All GND lines connected to the same busbar
[ ] No bare wire ends touching each other
[ ] No solder flux shorting adjacent pins
[ ] All heat-shrink or electrical tape applied to soldered joints
[ ] Buck converter input wire (IN+) is insulated before connecting to 12V bus
[ ] Motors are off the floor or wheels can spin freely
[ ] Someone is present to press the emergency stop if needed
```

Only after all boxes are checked: flip the main switch ON.

---

## SECTION B — Motor Drivers (BTS7960 × 2)

Each BTS7960 module handles **one side** (left or right) of the robot.

### B1. BTS7960 Pin Identification

```
BTS7960 Module (top view)
┌─────────────────────────────────────┐
│  [B+]  [B-]  [VCC]  [GND]          │  Power pins (left side)
│  [RPWM][LPWM][R_EN][L_EN][IS][IS]  │  Signal pins (right side)
│  ──────────────────────────────     │
│        [M+ terminal]                │  Motor output +
│        [M- terminal]                │  Motor output -
└─────────────────────────────────────┘
```

### B2. Driver #1 — LEFT SIDE (Front-Left + Rear-Left Motors)

| BTS7960 #1 Pin | Connects To | Wire Type |
|---|---|---|
| **B+** | 12 V Switched Bus (from main switch output) | **16 AWG red** |
| **B−** | Master GND Busbar | **16 AWG black** |
| **VCC** | 5 V Logic Rail (Buck OUT+) | 22 AWG white |
| **GND** | Master GND Busbar | 22 AWG black |
| **R_EN** | Tie directly to VCC (5 V) | Short jumper wire |
| **L_EN** | Tie directly to VCC (5 V) | Short jumper wire |
| **RPWM** | STM32 **PA7** (CN10 Pin 15) | Dupont female-female |
| **LPWM** | STM32 **PB0** (CN7 Pin 34) | Dupont female-female |
| **IS (both)** | Leave unconnected (not used) | — |
| **M+ terminal** | Front-Left Motor (+) **AND** Rear-Left Motor (+) | 18 AWG, both motors share |
| **M− terminal** | Front-Left Motor (−) **AND** Rear-Left Motor (−) | 18 AWG, both motors share |

### B3. Driver #2 — RIGHT SIDE (Front-Right + Rear-Right Motors)

| BTS7960 #2 Pin | Connects To | Wire Type |
|---|---|---|
| **B+** | 12 V Switched Bus | **16 AWG red** |
| **B−** | Master GND Busbar | **16 AWG black** |
| **VCC** | 5 V Logic Rail (Buck OUT+) | 22 AWG white |
| **GND** | Master GND Busbar | 22 AWG black |
| **R_EN** | Tie directly to VCC (5 V) | Short jumper wire |
| **L_EN** | Tie directly to VCC (5 V) | Short jumper wire |
| **RPWM** | STM32 **PA10** (CN10 Pin 33) | Dupont female-female |
| **LPWM** | STM32 **PA11** (CN10 Pin 14) | Dupont female-female |
| **M+ terminal** | Front-Right Motor (+) AND Rear-Right Motor (+) | 18 AWG |
| **M− terminal** | Front-Right Motor (−) AND Rear-Right Motor (−) | 18 AWG |

> [!TIP]
> **If a motor spins backwards:** Just swap that motor's M+ and M- wires at the BTS7960 terminal block. Never swap in the firmware; always fix it at the wire level.

> [!WARNING]
> **Never set R_EN/L_EN to GND while the robot is moving.** This disables the driver mid-motion and can cause a voltage spike that damages the BTS7960. Always tie R_EN and L_EN to 5 V permanently.

---

## SECTION C — STM32 Nucleo-F401RE

### C1. Board Orientation & Header Location

```
STM32 Nucleo-F401RE (top view, USB port at top)
                    ┌─────────────────────────────┐
   [CN7 header]─────│ Left column (odd pins 1–38) │
                    │                             │
   [CN10 header]────│ Right column (even+odd)     │
                    │                             │
                    │       [USB Micro B]  ←top   │
                    └─────────────────────────────┘
```

### C2. How To Read STM32 Nucleo Pin Numbers

- **CN7** = Left morpho header (38 pins)
- **CN10** = Right morpho header (38 pins)
- Pins are numbered 1 from the top, going down

### C3. All STM32 Connections — Master Table

| STM32 Pin | Header Location | Connects To | Purpose |
|---|---|---|---|
| **3.3V** | CN7 Pin 16 | MPU-6050 VCC | 3.3V supply to IMU only |
| **5V** | CN7 Pin 18 | Buck OUT+ 5V | Power from buck converter |
| **GND** | CN7 Pin 20 | GND Busbar | Ground connection |
| **PA2** (USART2 TX) | CN10 Pin 35 | LilyGO GPIO18 | Sends telemetry to ESP32 |
| **PA3** (USART2 RX) | CN10 Pin 37 | LilyGO GPIO17 | Receives commands from ESP32 |
| **PA7** (TIM1_CH1N) | CN10 Pin 15 | BTS7960 #1 RPWM | Left Forward PWM |
| **PB0** (TIM3_CH3) | CN7 Pin 34 | BTS7960 #1 LPWM | Left Reverse PWM |
| **PA10** (TIM1_CH3) | CN10 Pin 33 | BTS7960 #2 RPWM | Right Forward PWM |
| **PA11** (TIM1_CH4) | CN10 Pin 14 | BTS7960 #2 LPWM | Right Reverse PWM |
| **PC8** | CN10 Pin 2 | Front HC-SR04 TRIG | Trigger front sensor |
| **PC9** | CN10 Pin 1 | Front HC-SR04 ECHO (via divider) | Read front sensor |
| **PB14** | CN10 Pin 28 | Rear HC-SR04 TRIG | Trigger rear sensor |
| **PB15** | CN10 Pin 26 | Rear HC-SR04 ECHO (via divider) | Read rear sensor |
| **PB10** | CN10 Pin 25 | Left HC-SR04 TRIG | Trigger left sensor |
| **PC7** | CN10 Pin 19 | Left HC-SR04 ECHO (via divider) | Read left sensor |
| **PB12** | CN10 Pin 20 | Right HC-SR04 TRIG | Trigger right sensor |
| **PB13** | CN10 Pin 22 | Right HC-SR04 ECHO (via divider) | Read right sensor |
| **PB8** (I2C1 SCL) | CN10 Pin 3 | MPU-6050 SCL | IMU clock |
| **PB9** (I2C1 SDA) | CN10 Pin 5 | MPU-6050 SDA | IMU data |
| **PA0** | CN7 Pin 28 | HX711 PD_SCK | Load cell ADC clock |
| **PA1** | CN7 Pin 30 | HX711 DOUT | Load cell ADC data |
| **PA4** | CN7 Pin 32 | Buzzer (+) via 100Ω | Buzzer output |
| **PC13** | CN7 Pin 23 | Emergency Stop Switch | Safety interrupt |

### C4. STM32 Power Note

The STM32 Nucleo has **two ways to be powered:**
1. **Via USB micro-B** (from your PC during programming — 5 V from USB).
2. **Via CN7 Pin 18 (5 V header)** (from your buck converter during robot operation).

> [!WARNING]
> **Do NOT power the STM32 from both USB and the buck converter at the same time.** This creates a voltage contention that can damage both the USB port and the buck converter. During programming: use USB only. During robot operation: disconnect USB and use buck converter only.

---

## SECTION D — LilyGO T-Display-S3 (ESP32-S3)

### D1. LilyGO Pin Layout

```
LilyGO T-Display-S3 (component side up, USB-C port at bottom)
        [USB-C port] ← bottom edge
  Left edge pins:            Right edge pins:
  5V  → power from buck      GND  → common GND busbar
  GND → common GND           GPIO17 → STM32 (UART TX to STM32 RX)
  GPIO6 (I2C SDA reserve)    GPIO18 → STM32 (UART RX from STM32 TX)
  GPIO7 (I2C SCL reserve)    GPIO43 → DFPlayer RX (voice commands)
  GPIO0 ← BTN_LEFT (onboard) GPIO44 ← DFPlayer TX (optional ACK)
  GPIO14 ← BTN_RIGHT (onboard)
  TFT screen wired internally (no external wiring needed)
```

### D2. LilyGO Connection Table

| LilyGO Pin | Connects To | Wire Type | Purpose |
|---|---|---|---|
| **5V** | Buck Converter OUT+ (5.10 V) | 22 AWG white | Main power input |
| **GND** | GND Busbar | 22 AWG black | Ground |
| **GPIO17** (UART2 TX) | STM32 PA3 (CN10 Pin 37) | Dupont F-F | Sends motor commands to STM32 |
| **GPIO18** (UART2 RX) | STM32 PA2 (CN10 Pin 35) | Dupont F-F | Receives sensor telemetry from STM32 |
| **GPIO43** (UART1 TX) | DFPlayer Mini RX | Dupont F-F | Voice command output |
| **GPIO44** (UART1 RX) | DFPlayer Mini TX | Dupont F-F | (Optional) ACK from DFPlayer |
| **GPIO0** | Onboard button (no wiring) | — | BTN_LEFT |
| **GPIO14** | Onboard button (no wiring) | — | BTN_RIGHT |
| **GPIO6** | Reserved (future I2C) | — | — |
| **GPIO7** | Reserved (future I2C) | — | — |

> [!NOTE]
> The LilyGO T-Display-S3's TFT screen, BLE antenna, and Wi-Fi antenna are all **internal** — you do not need to wire them. They work automatically when the board is powered and the firmware is running.

---

## SECTION E — HC-SR04 Ultrasonic Sensors × 4

### E1. Each HC-SR04 Has 4 Pins

```
HC-SR04 (front view, sensor face toward you)
 ┌──────────────────────────────┐
 │   [ultrasound TX]  [RX]      │
 │                              │
 │  [VCC] [TRIG] [ECHO] [GND]  │ ← pin row
 └──────────────────────────────┘
```

### E2. CRITICAL — ECHO Voltage Divider (Without This, STM32 Burns!)

The HC-SR04 ECHO pin outputs **5 V logic**, but the STM32 GPIO is rated for **3.3 V maximum**.  
If you connect ECHO directly → STM32 GPIO input protection diode conducts → GPIO pin burns → STM32 damaged.

**Build this divider for EVERY sensor's ECHO pin (4 total):**

```
HC-SR04 ECHO pin (5V)
         │
        [1 kΩ resistor]
         │
         ├──────────────► STM32 GPIO input (3.3 V safe)
         │
        [2 kΩ resistor]
         │
        GND
```

**How to build it:**
1. Take a 1 kΩ resistor. Connect one leg to the HC-SR04 ECHO pin.
2. The other leg of the 1 kΩ connects to the STM32 GPIO AND to one leg of a 2 kΩ resistor.
3. The other leg of the 2 kΩ goes to GND.
4. The node between the two resistors is your 3.3 V signal — this is what goes into the STM32.

**Voltage verification:** With ECHO at 5 V: V_gpio = 5 × (2000 ÷ 3000) = **3.33 V** ✓

### E3. Sensor #1 — FRONT (Points straight ahead)

| HC-SR04 Pin | Connects To | Note |
|---|---|---|
| **VCC** | 5 V Rail | Direct wire |
| **TRIG** | STM32 **PC8** (CN10 Pin 2) | Direct Dupont wire |
| **ECHO** | → 1 kΩ → STM32 **PC9** (CN10 Pin 1) → 2 kΩ → GND | Voltage divider required |
| **GND** | GND Busbar | Direct wire |

### E4. Sensor #2 — REAR (Points backward)

| HC-SR04 Pin | Connects To | Note |
|---|---|---|
| **VCC** | 5 V Rail | Direct wire |
| **TRIG** | STM32 **PB14** (CN10 Pin 28) | Direct Dupont wire |
| **ECHO** | → 1 kΩ → STM32 **PB15** (CN10 Pin 26) → 2 kΩ → GND | Voltage divider required |
| **GND** | GND Busbar | Direct wire |

### E5. Sensor #3 — LEFT (Points left side)

| HC-SR04 Pin | Connects To | Note |
|---|---|---|
| **VCC** | 5 V Rail | Direct wire |
| **TRIG** | STM32 **PB10** (CN10 Pin 25) | Direct Dupont wire |
| **ECHO** | → 1 kΩ → STM32 **PC7** (CN10 Pin 19) → 2 kΩ → GND | Voltage divider required |
| **GND** | GND Busbar | Direct wire |

### E6. Sensor #4 — RIGHT (Points right side)

| HC-SR04 Pin | Connects To | Note |
|---|---|---|
| **VCC** | 5 V Rail | Direct wire |
| **TRIG** | STM32 **PB12** (CN10 Pin 20) | Direct Dupont wire |
| **ECHO** | → 1 kΩ → STM32 **PB13** (CN10 Pin 22) → 2 kΩ → GND | Voltage divider required |
| **GND** | GND Busbar | Direct wire |

---

## SECTION F — MPU-6050 IMU

> [!CAUTION]
> **MPU-6050 RUNS ON 3.3V ONLY. Connecting it to 5V will permanently destroy it.**

### F1. MPU-6050 Pin Layout

```
MPU-6050 Breakout Board (top view)
 [VCC] [GND] [SCL] [SDA] [XDA] [XCL] [AD0] [INT]
   ↑                              ↑
3.3V only                     Tie to GND
```

### F2. Full Connection Table

| MPU-6050 Pin | Connects To | Wire Type | Note |
|---|---|---|---|
| **VCC** | STM32 **3.3V** (CN7 Pin 16) | Dupont | **3.3 V ONLY — not 5 V** |
| **GND** | GND Busbar | Dupont | Ground |
| **SCL** | STM32 **PB8** (CN10 Pin 3) | Dupont | I2C Clock |
| **SDA** | STM32 **PB9** (CN10 Pin 5) | Dupont | I2C Data |
| **AD0** | GND Busbar | Dupont | Sets I2C address to 0x68 |
| **INT** | Not connected | — | Not used |
| **XDA** | Not connected | — | Not used |
| **XCL** | Not connected | — | Not used |

> [!TIP]
> You do NOT need external pull-up resistors for I2C. The STM32 HAL I2C peripheral has internal pull-ups enabled in CubeMX settings.

---

## SECTION G — HX711 Load Cell ADC

### G1. HX711 Pin Layout

```
HX711 Module
 [VCC] [GND] [DT] [SCK]   ← connects to STM32
 [E+]  [E-]  [A+] [A-]   ← connects to load cell wires
```

### G2. HX711 to STM32

| HX711 Pin | STM32 Pin | Header | Wire Type |
|---|---|---|---|
| **VCC** | 5 V Rail | — | 22 AWG |
| **GND** | GND Busbar | — | 22 AWG |
| **SCK** | **PA0** | CN7 Pin 28 | Dupont |
| **DT** | **PA1** | CN7 Pin 30 | Dupont |

### G3. Load Cell to HX711 Terminal Block

| Load Cell Wire Colour | HX711 Terminal | Meaning |
|---|---|---|
| **Red** | **E+** | Excitation positive |
| **Black** | **E−** | Excitation negative |
| **White** | **A+** | Signal positive |
| **Green** | **A−** | Signal negative |

> [!NOTE]
> Some cheap load cells swap white and green. If the weight reading goes negative when you place an object, swap the A+ and A− wires at the HX711 terminal block.

---

## SECTION H — DFPlayer Mini + Speaker

### H1. DFPlayer Mini Pin Layout

```
DFPlayer Mini (top view, chip face up)
Left column:              Right column:
[VCC]  → 5V              [TX]  → LilyGO GPIO44 (optional)
[RX]   → LilyGO GPIO43  [IO2] → NC
[SPK1] → Speaker (+)     [GND] → GND Busbar
[SPK2] → Speaker (-)     [IO1] → NC
                          [ADK] → NC
```

### H2. Full DFPlayer Connection Table

| DFPlayer Pin | Connects To | Wire Type | Note |
|---|---|---|---|
| **VCC** | 5 V Rail (Buck OUT+) | 22 AWG | Power |
| **GND** | GND Busbar | 22 AWG | Ground |
| **RX** | LilyGO **GPIO43** | Dupont | Receives voice commands |
| **TX** | LilyGO **GPIO44** | Dupont | Optional feedback |
| **SPK_1** | Speaker (+) terminal | 22 AWG stranded | Direct speaker drive |
| **SPK_2** | Speaker (−) terminal | 22 AWG stranded | Direct speaker drive |
| All other pins | Not connected | — | — |

### H3. MicroSD Card Preparation

1. Format a microSD card (max 32 GB) as **FAT32**.
2. Create a folder exactly named **`mp3`** (lowercase).
3. Name your audio files: `0001.mp3`, `0002.mp3`, ... `0010.mp3`.
4. Insert card into DFPlayer Mini's slot (card face toward the chip, gold contacts face down).

> [!IMPORTANT]
> The DFPlayer is very sensitive to file naming. Files must be named `0001.mp3` to `9999.mp3`. If you use Windows, make sure the file extension is `.mp3` and not `.MP3`.

---

## SECTION I — Buzzer & Emergency Stop Switch

### I1. Active Buzzer (5 V)

```
STM32 PA4 (CN7 Pin 32) ──► [100Ω resistor] ──► Buzzer (+) terminal
GND Busbar             ──────────────────────► Buzzer (−) terminal
```

The 100Ω resistor limits current to protect the STM32 GPIO pin.  
Wire type: Dupont female-female.

### I2. Emergency Stop Switch (Latching Push-to-Break)

```
STM32 PC13 (CN7 Pin 23) ──────────────► Switch Terminal 1
GND Busbar               ──────────────► Switch Terminal 2
```

- The STM32 firmware enables the internal pull-up on PC13.
- When the switch is **open (not pressed)**: PC13 reads HIGH (3.3 V) → robot runs.
- When the switch is **closed (pressed)**: PC13 is pulled to GND (0 V) → EXTI interrupt fires → all motors stop immediately.
- Wire type: Dupont female-female (or solder for reliability on a moving robot).

---

## SECTION J — STM32 ↔ LilyGO UART Bridge

This is the main communication highway between the two processors.

```
STM32 PA2 (USART2 TX) ──────────────────────► LilyGO GPIO18 (UART2 RX)
LilyGO GPIO17 (UART2 TX) ───────────────────► STM32 PA3 (USART2 RX)
STM32 GND (CN7 Pin 20) ─────────────────────► LilyGO GND
```

| Connection | From | To | Wire |
|---|---|---|---|
| TX → RX | STM32 PA2 (CN10 Pin 35) | LilyGO GPIO18 | Dupont female-female |
| RX ← TX | LilyGO GPIO17 | STM32 PA3 (CN10 Pin 37) | Dupont female-female |
| Shared GND | STM32 GND (CN7 Pin 20) | LilyGO GND | Dupont female-female |

**Baud Rate:** 115,200  
**Format:** 8-N-1 (8 data bits, No parity, 1 stop bit)  
**No level shifter needed** — both boards use 3.3 V logic.

---

## SECTION K — Android Phone (AI Co-Processor)

The phone runs the Flask AI server (YOLOv8 + AprilTag) and acts as a Wi-Fi hotspot.

### K1. Phone Mounting

- Mount the phone on the robot frame with the **rear camera facing forward**.
- Use a 3D-printed bracket or a sturdy phone clamp that bolts to the robot chassis.
- Run a **USB-C power cable** from a USB power bank (5V/2A) to the phone. This keeps the phone charged during operation.

### K2. Wi-Fi Hotspot Settings

1. Go to **Settings → Network → Hotspot**.
2. Set SSID: `RobotPhoneAP`
3. Set Password: `robot2023`
4. Enable hotspot.
5. Note the displayed IP (usually `192.168.43.1`).

### K3. Flask Server (Run from Termux)

```bash
# In Termux on the phone:
pkg update -y && pkg install -y python git
python -m venv ~/ai_venv
source ~/ai_venv/bin/activate
pip install flask flask-cors opencv-python ultralytics pupil-apriltags numpy
cd ~/your-project/ai_vision_server
python app.py
```

The phone has no hardware wiring to the robot — it communicates over Wi-Fi only.

---

## SECTION L — ESP32 BLE Beacons × 3

These are **standalone ESP32 Dev Boards** placed at fixed station positions.

### L1. Power for Each Beacon

Each beacon is powered from a **5V USB power bank** or **5V adapter**:
- Connect a micro-USB or USB-C cable from the power source to the beacon's USB port.
- No battery connections, no high-current wiring.

### L2. Beacon Placement

| Beacon | Location | Height | Minor ID in Code |
|---|---|---|---|
| Beacon B01 | Station Entrance | 2.5 m from floor | 1 |
| Beacon B02 | Elevator Lobby | 2.5 m from floor | 2 |
| Beacon B03 | Platform 5 | 2.5 m from floor | 3 |

### L3. Flashing Each Beacon

Upload the iBeacon sketch (from `embedded/esp32_beacon/`) via Arduino IDE.  
No wiring changes are needed — just USB for programming.

---

## SOFTWARE SETTINGS — Every Change You Must Make

### SW1. STM32CubeIDE (for STM32 Nucleo firmware)

**Step 1 — Install STM32CubeIDE:**
- Download from: https://www.st.com/en/development-tools/stm32cubeide.html
- Install on Windows. No registration required.

**Step 2 — Create a new project:**
1. Open STM32CubeIDE → File → New → STM32 Project.
2. Search for: `STM32F401RE` → Select `NUCLEO-F401RE` → Click Next.
3. Set project name: `robot_stm32_firmware` → Click Finish.

**Step 3 — CubeMX Peripheral Configuration (do in this order):**

| Peripheral | Setting | Why |
|---|---|---|
| **USART2** | Mode: Asynchronous, Baud: 115200, 8-N-1 | Communication with LilyGO |
| **TIM1** | PWM Generation CH3 on PA10, CH4 on PA11 | Right motor PWM |
| **TIM3** | PWM Generation CH3 on PB0 | Left reverse PWM |
| **I2C1** | Standard Mode 100 kHz, SDA=PB9, SCL=PB8 | MPU-6050 |
| **PC13** | GPIO_Input + EXTI Rising/Falling edge | Emergency Stop interrupt |
| **PA4** | GPIO_Output | Buzzer |
| **PA7** | TIM1_CH1N (alternative function) | Left forward PWM |
| **PA0, PA1** | GPIO_Output, GPIO_Input | HX711 bit-bang |
| **PC8, PB14, PB10, PB12** | GPIO_Output | Sensor TRIG |
| **PC9, PB15, PC7, PB13** | GPIO_Input | Sensor ECHO |

**Step 4 — Enable float printf:**
- In CubeIDE: Project → Properties → C/C++ Build → Settings → MCU GCC Linker → Miscellaneous.
- Add to Other flags: `-u _printf_float`

**Step 5 — Build and Flash:**
- Press `Ctrl + B` to build.
- Connect STM32 Nucleo via USB micro-B.
- Press `F11` or Run → Debug to flash.

---

### SW2. Arduino IDE (for LilyGO T-Display-S3 / ESP32-S3)

**Step 1 — Install Arduino IDE 2.x:**
- Download from: https://www.arduino.cc/en/software

**Step 2 — Add ESP32-S3 Board Support:**
1. Open Arduino IDE → File → Preferences.
2. In "Additional boards manager URLs" paste:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Click OK.
4. Tools → Board → Boards Manager → search `esp32` → install `esp32 by Espressif Systems` (version 2.0.11+).

**Step 3 — Install Required Libraries (via Library Manager):**

| Library | Search Name |
|---|---|
| TFT_eSPI | `TFT_eSPI` by Bodmer |
| ArduinoJson | `ArduinoJson` by Benoit Blanchon (v6.x) |
| NimBLE-Arduino | `NimBLE-Arduino` by h2zero |
| PubSubClient | `PubSubClient` by Nick O'Leary |
| DFRobotDFPlayerMini | `DFRobotDFPlayerMini` by DFRobot |

**Step 4 — Configure TFT_eSPI for LilyGO T-Display-S3:**
1. Find the library folder: Usually at `Documents/Arduino/libraries/TFT_eSPI/`
2. Open `User_Setup_Select.h`.
3. Comment out (add `//`) the default `#include <User_Setup.h>` line.
4. Uncomment the line:
   ```cpp
   #include <User_Setups/Setup206_LilyGo_T_Display_S3.h>
   ```
5. Save the file.

**Step 5 — Board Selection in Arduino IDE:**
1. Tools → Board → esp32 → `ESP32S3 Dev Module`
2. Tools → USB Mode → `Hardware CDC and JTAG`
3. Tools → USB CDC On Boot → `Enabled`
4. Tools → Flash Size → `16MB (128Mb)`
5. Tools → Partition Scheme → `16M Flash (3MB APP/9.9MB FATFS)`
6. Tools → PSRAM → `OPI PSRAM`

**Step 6 — Update Wi-Fi Settings in navigation_manager.ino:**

Find these lines near the top of the sketch and update:
```cpp
#define WIFI_SSID       "RailBot_WiFi"      // ← change to your network SSID
#define WIFI_PASS       "railbot123"         // ← change to your network password
#define MQTT_BROKER     "broker.hivemq.com" // keep this or use your own MQTT broker
```

If using the phone hotspot for AI vision, also update:
```cpp
const char* ssid = "RobotPhoneAP";       // phone hotspot SSID
const char* password = "robot2023";      // phone hotspot password
const char* phoneIP = "192.168.43.1";   // phone hotspot gateway IP
```

**Step 7 — Flash:**
1. Connect LilyGO T-Display-S3 via USB-C.
2. Hold the BOOT button on the LilyGO while plugging in (first time only).
3. Select the correct COM port: Tools → Port → COMx (the one that appears when plugged in).
4. Click Upload (→ button).

---

### SW3. Flask AI Server on Android Phone (Termux)

```bash
# Full command sequence to run on the phone in Termux
pkg update -y
pkg upgrade -y
pkg install -y python git
python -m venv ~/ai_venv
source ~/ai_venv/bin/activate
pip install flask flask-cors opencv-python ultralytics pupil-apriltags numpy requests
cd /path/to/ai_vision_server   # or wherever you placed app.py
python app.py
```

**Verify it works:** From the robot's PC (connected to phone hotspot), open:
```
http://192.168.43.1:5000/stream
```
You should see a live camera feed.

---

### SW4. Robot Dashboard (React Web App)

The dashboard is in `robot-dashboard/`. To add the camera feed:

1. Open `robot-dashboard/src/components/RobotDisplayPage.jsx`.
2. Find the camera section and add:
   ```jsx
   <img
     src="http://192.168.43.1:5000/stream"
     alt="Live Camera Feed"
     style={{ width: '100%', borderRadius: '8px' }}
   />
   ```
3. Run the dashboard:
   ```bash
   cd robot-dashboard
   npm install
   npm run dev
   ```

---

## Reference Videos (YouTube)

> [!NOTE]
> These are search terms and channel names. Search on YouTube for the most up-to-date video.

### Power & Buck Converter
| Topic | Search On YouTube |
|---|---|
| LM2596 Buck Converter Wiring & Calibration | `"LM2596 buck converter tutorial adjust voltage"` |
| 3S BMS Wiring for Li-ion pack | `"3S BMS wiring 18650 battery pack"` |
| Safe 12V to 5V circuit | `"how to step down 12v to 5v arduino safely"` |

### STM32 Nucleo Setup
| Topic | Search On YouTube |
|---|---|
| STM32CubeIDE first project setup | `"STM32CubeIDE tutorial beginners NUCLEO F401RE"` |
| STM32 PWM motor control BTS7960 | `"STM32 BTS7960 motor driver PWM tutorial"` |
| STM32 HC-SR04 ultrasonic | `"STM32 HC-SR04 HAL tutorial CubeMX"` |
| STM32 MPU-6050 I2C | `"STM32 MPU6050 I2C CubeMX HAL"` |

### LilyGO T-Display-S3 / ESP32-S3
| Topic | Search On YouTube |
|---|---|
| LilyGO T-Display-S3 Arduino setup | `"LilyGO T-Display-S3 Arduino IDE setup tutorial"` |
| TFT_eSPI LilyGO configuration | `"TFT_eSPI LilyGO T-Display S3 User_Setup"` |
| ESP32 BLE scanning | `"ESP32 BLE scanner NimBLE Arduino tutorial"` |
| ESP32 MQTT PubSubClient | `"ESP32 MQTT PubSubClient tutorial"` |

### Motors & BTS7960
| Topic | Search On YouTube |
|---|---|
| BTS7960 motor driver wiring | `"BTS7960 43A motor driver Arduino wiring tutorial"` |
| H-Bridge PWM motor direction | `"H-bridge PWM motor control forward reverse tutorial"` |

### Phone AI Server
| Topic | Search On YouTube |
|---|---|
| YOLOv8 on Android / Termux | `"YOLOv8 Termux Android object detection"` |
| Flask server on Android Termux | `"Flask server Android Termux Python tutorial"` |
| IP Webcam app MJPEG stream | `"IP Webcam Android MJPEG stream tutorial"` |

---

## Final Master Verification Checklist

Print this and tick each box physically before powering on.

### Power Section
```
[ ] Battery measured with multimeter: reads between 11.1 V and 12.6 V
[ ] Buck converter IN+ and IN- connected (12 V input)
[ ] Buck converter output trimmed to exactly 5.10 V (measured with multimeter)
[ ] BTS7960 #1 B+ connected to 12 V bus (not to 5 V rail)
[ ] BTS7960 #2 B+ connected to 12 V bus (not to 5 V rail)
[ ] BTS7960 #1 and #2 B- connected to GND busbar
[ ] BTS7960 VCC pins (logic) connected to 5 V rail
[ ] STM32 Nucleo powered from CN7 Pin 18 = 5 V from buck
[ ] LilyGO powered from 5V pin = 5 V from buck
[ ] All GND lines connected to common busbar
[ ] MPU-6050 VCC connected to 3.3V from STM32 (CN7 Pin 16)
[ ] No USB cable connected to STM32 or LilyGO during battery power test
```

### Signal Wiring
```
[ ] STM32 PA2 → LilyGO GPIO18 (not reversed)
[ ] LilyGO GPIO17 → STM32 PA3 (not reversed)
[ ] All 4× HC-SR04 ECHO pins connected through 1kΩ/2kΩ voltage dividers
[ ] All 4× HC-SR04 TRIG pins connected directly (no divider)
[ ] MPU-6050 SCL → STM32 PB8
[ ] MPU-6050 SDA → STM32 PB9
[ ] MPU-6050 AD0 connected to GND
[ ] HX711 DT → STM32 PA1
[ ] HX711 SCK → STM32 PA0
[ ] DFPlayer RX → LilyGO GPIO43
[ ] Load cell red → E+, black → E-, white → A+, green → A-
[ ] Buzzer connected through 100Ω resistor on STM32 PA4
[ ] Emergency stop switch connected PC13 to GND
[ ] BTS7960 R_EN and L_EN both tied to 5V on BOTH drivers
[ ] BTS7960 #1 RPWM → STM32 PA7, LPWM → STM32 PB0
[ ] BTS7960 #2 RPWM → STM32 PA10, LPWM → STM32 PA11
```

### Software
```
[ ] STM32CubeIDE project compiled with 0 errors
[ ] Float printf enabled in linker settings
[ ] STM32 firmware flashed successfully (green LED blinks)
[ ] Arduino IDE ESP32-S3 board package installed
[ ] TFT_eSPI User_Setup_Select.h points to LilyGO setup file
[ ] Wi-Fi SSID and Password updated in navigation_manager.ino
[ ] LilyGO sketch compiled and uploaded, TFT screen shows boot screen
[ ] Phone Flask server running and /stream accessible from browser
[ ] Serial Monitor shows STM32 JSON telemetry received by LilyGO
[ ] Motor PWM test: left side motors spin forward when commanded
[ ] Motor PWM test: right side motors spin forward when commanded
[ ] HC-SR04 distance readings appear reasonable (20–400 cm range)
```

---

*File created: 2026-11-26 | Project: Autonomous Passenger-Assistance Robot | Team G42 KARE*  
*Read all CAUTION and WARNING callouts before wiring. The goal is zero board losses.*
