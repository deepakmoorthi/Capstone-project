# 🔌 Standard ESP32 + 3.5" RPi Display — Complete Hardware & Power Connections
## Standalone Testing Setup (Does NOT Affect Main LilyGO Project Files)

> [!CAUTION]
> **POWER SAFETY FIRST:** Your battery pack outputs **12.3 V**. NEVER connect 12.3 V directly to the ESP32 or the 3.5" display. Always step down to **5.10 V** using your buck converter first, and connect all **GND** wires together on a common ground busbar.

---

## 1. Parts Required for This Setup

| Component | Details |
|---|---|
| **ESP32 DevKit V1** | Standard 30-pin or 38-pin ESP-WROOM-32 board |
| **3.5" RPi Touch Display** | Blue PCB `"3.5inch RPi Display · 480X320 · XPT2046 Touch"` (26-pin header) |
| **STM32 Nucleo-F401RE** | Connected to motors, 4× HC-SR04 sensors, MPU-6050, HX711, E-Stop, Buzzer |
| **DFPlayer Mini + 3W Speaker** | Optional voice module |
| **2× Push Buttons** | Optional physical backup buttons (touchscreen buttons also work!) |
| **LM2596 / XL4015 Buck Converter** | Calibrated to **5.10 V** output |
| **Dupont Wires (M-F & F-F)** | 24–26 AWG for display & UART signals |
| **Power Wires (16–22 AWG)** | 16–18 AWG for 12 V motors; 22 AWG for 5 V logic rail |

---

## 2. Identifying Pins on Your 3.5" Display (26-Pin Header)

Hold the display **face down** (blue PCB looking at you) with the **26-pin black connector on the LEFT edge**:

```text
         TOP EDGE (Pin 1 is Square Pad)
       ┌────────────┬────────────┐
  3.3V │  (1)       │ (2)        │ 5V    ◄── Connect to 5.10V Rail
   NC  │  (3)       │ (4)        │ 5V
   NC  │  (5)       │ (6)        │ GND   ◄── Connect to GND Busbar
   NC  │  (7)       │ (8)        │ NC
   GND │  (9)       │ (10)       │ NC
   NC  │ (11)       │ (12)       │ NC
   NC  │ (13)       │ (14)       │ GND
   NC  │ (15)       │ (16)       │ NC
  3.3V │ (17)       │ (18)       │ LCD_DC  ◄── ESP32 GPIO 27
  MOSI │ (19)       │ (20)       │ GND
  MISO │ (21)       │ (22)       │ LCD_RST ◄── ESP32 GPIO 4
  SCLK │ (23)       │ (24)       │ LCD_CS  ◄── ESP32 GPIO 5
   GND │ (25)       │ (26)       │ T_CS    ◄── ESP32 GPIO 21 (Touch)
       └────────────┴────────────┘
              BOTTOM EDGE
```

> [!TIP]
> **How to double-check Pin 1:** Look closely at the solder joints on the back of the 26-pin header. **Pin 1 has a square copper pad** while all other pins have round pads. Odd numbers (`1, 3, 5... 25`) are in the outer row; even numbers (`2, 4, 6... 26`) are in the inner row.

---

## 3. Pin-by-Pin Wiring: 3.5" Display ↔ Standard ESP32 DevKit

Use **Male-to-Female (M-F) Dupont jumper wires** (push male pin firmly into the display's 26-pin black female header, and female end onto the ESP32 header pin):

| Display Header Pin | Function | Connects To (ESP32 DevKit) | Wire Colour Suggestion |
|---|---|---|---|
| **Pin 2** | `5V` (Backlight & Buffer ICs) | **5V Rail** (Buck `OUT+` or ESP32 `VIN` when USB-powered) | Red |
| **Pin 6** | `GND` | **Common GND Busbar** / ESP32 `GND` | Black |
| **Pin 1** | `3.3V` | **ESP32 `3V3`** | Orange |
| **Pin 19** | `SPI MOSI` | **ESP32 `GPIO 23`** | Yellow |
| **Pin 21** | `SPI MISO` | **ESP32 `GPIO 19`** | Green |
| **Pin 23** | `SPI SCLK` | **ESP32 `GPIO 18`** | Blue |
| **Pin 24** | `LCD_CS` | **ESP32 `GPIO 5`** | Purple |
| **Pin 18** | `LCD_DC` | **ESP32 `GPIO 27`** | White |
| **Pin 22** | `LCD_RST` | **ESP32 `GPIO 4`** | Grey |
| **Pin 26** | `TOUCH_CS` (XPT2046) | **ESP32 `GPIO 21`** | Brown |

> [!NOTE]
> **Why `GPIO 27` for `LCD_DC` instead of `GPIO 2`?** On standard ESP32 DevKit boards, `GPIO 2` is tied to the onboard blue LED and affects serial bootloader mode during code upload. Using **`GPIO 27`** lets you upload code smoothly without unplugging the display wires every time.

---

## 4. Pin-by-Pin Wiring: Other Modules ↔ Standard ESP32 DevKit

### A. STM32 Nucleo-F401RE ↔ ESP32 (UART2 Bridge)
| From (STM32) | To (Standard ESP32) | Wire Type |
|---|---|---|
| **`PA2`** (CN10 Pin 35 — TX) | **`GPIO 16`** (`RX2`) | Dupont F-F |
| **`PA3`** (CN10 Pin 37 — RX) | **`GPIO 17`** (`TX2`) | Dupont F-F |
| **`GND`** (CN7 Pin 20) | **`GND`** (Common GND Busbar) | Dupont F-F |

### B. DFPlayer Mini ↔ ESP32 (Optional Voice)
| DFPlayer Pin | Connects To | Wire Type |
|---|---|---|
| **`VCC`** | **5V Rail** (Buck `OUT+`) | 22 AWG Red |
| **`GND`** | **Common GND Busbar** | 22 AWG Black |
| **`RX`** | **ESP32 `GPIO 26`** (via optional 1kΩ resistor) | Dupont F-F |
| **`TX`** | **ESP32 `GPIO 25`** | Dupont F-F |
| **`SPK1` / `SPK2`** | 3W Speaker `+` / `−` | 22 AWG |

### C. Physical Backup Buttons (Optional — Touchscreen Also Works)
| Button | Terminal 1 | Terminal 2 |
|---|---|---|
| **RIGHT (Start Journey)** | ESP32 **`GPIO 33`** | **`GND`** |
| **LEFT (Toggle Follow-Me)** | ESP32 **`GPIO 32`** | **`GND`** |

*(Why `GPIO 32` and `GPIO 33`? Pins `34–39` on ESP32 have NO internal pull-up resistors, whereas `32` and `33` do!)*

---

## 5. Power Wiring for Testing vs Robot Battery Mode

### Mode 1: Desk Testing (Display + ESP32 Only, NO Motors)
1. Plug ESP32 into PC via Micro-USB / USB-C.
2. Connect Display **Pin 2 (`5V`)** → ESP32 **`VIN` (5V)** pin.
3. Connect Display **Pin 1 (`3.3V`)** → ESP32 **`3V3`** pin.
4. Connect Display **Pin 6 (`GND`)** → ESP32 **`GND`** pin.
*(Do NOT connect the 12.3 V battery during USB desk testing!)*

### Mode 2: Full Robot Battery Operation (12.3 V Pack)
1. **Unplug USB cables** from both ESP32 and STM32.
2. **12.3 V Battery (`P+`)** → Main Switch → **BTS7960 `B+`** (16 AWG) AND **Buck Converter `IN+`** (20 AWG).
3. **Buck Converter `OUT+`** (calibrated to **5.10 V**!) → **ESP32 `VIN` (5V)**, **Display Pin 2 (`5V`)**, **STM32 `5V` (CN7-18)**, **Sensors `VCC`** (22 AWG).
4. **All `GND`s** → **Common GND Busbar** (`BMS P−`, `Buck IN−/OUT−`, `BTS7960 B−`, `ESP32 GND`, `Display Pin 6`, `STM32 GND`).

---

## 6. Wire Gauge & Security Checklist for Moving Robot

| Path | Required Wire | Warning |
|---|---|---|
| Battery → BTS7960 `B+` / `B−` | **16–18 AWG** | Never use thin Dupont wires here — they will melt! |
| Buck `OUT+` (5.10 V) → Boards | **22 AWG** | Keeps voltage drop low for ESP32 Wi-Fi bursts |
| Display SPI & UART signals | **24–26 AWG Dupont** | Bundle the 9 display wires with electrical tape/zip-tie so vibration cannot pull a pin out |
