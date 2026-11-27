# ⚙️ Standard ESP32 + 3.5" RPi Display — Arduino IDE & `TFT_eSPI` Setup Guide

> [!IMPORTANT]
> Follow the `TFT_eSPI` steps **exact word-for-word**. Because your 3.5" blue board uses shift-register ICs (`74HC4094`), skipping `#define RPI_DISPLAY_TYPE` will leave the screen **solid white**.

---

## Step 1: Install Required Libraries in Arduino IDE 2.x

Open Arduino IDE → **Tools → Manage Libraries...** and install:
1. **`TFT_eSPI`** by Bodmer
2. **`ArduinoJson`** by Benoit Blanchon (version **6.x**, e.g. `6.21.5`)
3. **`NimBLE-Arduino`** by h2zero (version **2.x**)
4. **`PubSubClient`** by Nick O'Leary

---

## Step 2: Configure `TFT_eSPI` Specifically for Your 3.5" RPi Display

1. Open Windows File Explorer and go to your Arduino libraries folder:
   `Documents\Arduino\libraries\TFT_eSPI\`
2. Open **`User_Setup_Select.h`** in Notepad or VS Code.
3. Find `#include <User_Setup.h>` (around line 27) and **comment it out**:
   ```cpp
   //#include <User_Setup.h>
   ```
4. Scroll down to find `#include <User_Setups/Setup5_RPi_ILI9486.h>` and **uncomment it**:
   ```cpp
   #include <User_Setups/Setup5_RPi_ILI9486.h>
   ```
   *(Make sure NO OTHER setup file is uncommented in `User_Setup_Select.h`!)*
5. Save and close `User_Setup_Select.h`.

6. Now open **`Documents\Arduino\libraries\TFT_eSPI\User_Setups\Setup5_RPi_ILI9486.h`**.
7. Replace its contents (or edit the pin defines) so they match your ESP32 wiring **exactly**:
   ```cpp
   #define USER_SETUP_ID 5

   #define RPI_DISPLAY_TYPE
   #define ILI9486_DRIVER

   // ESP32 VSPI Pins (Matches 1_COMPLETE_CONNECTIONS_AND_WIRING.md)
   #define TFT_MISO 19
   #define TFT_MOSI 23
   #define TFT_SCLK 18
   #define TFT_CS    5  // Chip select control pin
   #define TFT_DC   27  // Data Command control pin
   #define TFT_RST   4  // Reset pin

   // Resistive Touchscreen (XPT2046)
   #define TOUCH_CS 21  // Chip select pin (T_CS) of touch screen

   // Fonts
   #define LOAD_GLCD
   #define LOAD_FONT2
   #define LOAD_FONT4
   #define LOAD_FONT6
   #define LOAD_FONT7
   #define LOAD_FONT8
   #define LOAD_GFXFF
   #define SMOOTH_FONT

   // CRITICAL: Must be 20MHz max because of 74HC4094 shift registers on RPi board
   #define SPI_FREQUENCY        20000000
   #define SPI_READ_FREQUENCY   20000000
   #define SPI_TOUCH_FREQUENCY   2500000
   ```
8. Save and close `Setup5_RPi_ILI9486.h`.

> [!NOTE]
> **If you switch back to the LilyGO ESP32-S3 later:** Remember to reverse Step 2 in `User_Setup_Select.h` (re-enable `Setup206_LilyGo_T_Display_S3.h`).

---

## Step 3: Arduino IDE Board Settings (Standard ESP32)

Go to **Tools** menu and set:
- **Board:** `esp32` → **`ESP32 Dev Module`**
- **Upload Speed:** `921600` (drop to `115200` if upload fails)
- **CPU Frequency:** `240MHz (WiFi/BT)`
- **Flash Frequency:** `80MHz`
- **Flash Size:** `4MB (32Mb)`
- **Partition Scheme:** **`Huge APP (3MB No OTA/1MB SPIFFS)`** *(Important! NimBLE + WiFi + HTTPClient together need more than the default 1.2 MB app partition!)*
- **Port:** Select your ESP32's COM port (e.g., `COM5`).

---

## Step 4: Quick Troubleshooting Table

| Problem | Likely Cause | Fix |
|---|---|---|
| **Screen lights up solid WHITE** | `RPI_DISPLAY_TYPE` not enabled, or loose `MOSI`/`SCLK`/`CS` wire | Check `User_Setup_Select.h` points to `Setup5_RPi_ILI9486.h` and `SPI_FREQUENCY` is `20000000` |
| **Colors look inverted (black=white)** | Panel inversion mismatch | Add `tft.invertDisplay(false);` (or `true`) in `setup()` |
| **Touch clicks in wrong place / mirrored** | Rotation doesn't match touch calibration | Run `setTouch(calData)` or use `display_only_test.ino` to print raw `(tx, ty)` coordinates |
| **Sketch fails: "Sketch too big"** | Default 1.2 MB partition selected | Set **Tools → Partition Scheme → `Huge APP (3MB No OTA/1MB SPIFFS)`** |
| **Upload timeout (`Connecting...___`)** | ESP32 not in bootloader | Hold the **`BOOT`** button on ESP32 while Arduino prints `Connecting...`, release once `%` starts |
