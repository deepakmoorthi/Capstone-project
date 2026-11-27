/**
 * =============================================================================
 * STAGE 1 TEST: Standard ESP32 + 3.5" RPi Display (480x320 ILI9486 + XPT2046)
 * =============================================================================
 * Upload this FIRST on your desk to verify display & touch wiring before
 * connecting STM32, motors, or battery.
 *
 * Ensure TFT_eSPI User_Setup_Select.h uses Setup5_RPi_ILI9486.h!
 * =============================================================================
 */

#include <SPI.h>
#include <TFT_eSPI.h>

TFT_eSPI tft = TFT_eSPI();

// Simple touch buttons for 480x320 landscape (rotation = 1)
struct TouchBtn {
  int x, y, w, h;
  const char* label;
  uint16_t color;
};

TouchBtn btns[3] = {
  { 20,  220, 130, 70, "START",     TFT_DARKGREEN },
  { 175, 220, 130, 70, "FOLLOW-ME", TFT_PURPLE },
  { 330, 220, 130, 70, "E-STOP",    TFT_RED }
};

void drawUI(const String& statusMsg) {
  tft.fillScreen(TFT_BLACK);

  // Header bar
  tft.fillRect(0, 0, 480, 48, 0xEC1D);  // Vibrant Pink-Magenta
  tft.setTextColor(TFT_WHITE, 0xEC1D);
  tft.setTextSize(2);
  tft.setCursor(16, 15);
  tft.print("RAILBOT 3.5\" DISPLAY TEST");

  // Info Card
  tft.drawRoundRect(20, 65, 440, 135, 10, TFT_CYAN);
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.setTextSize(2);
  tft.setCursor(35, 80);
  tft.print("Resolution: 480 x 320 OK!");

  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(35, 115);
  tft.print("Tap any button below to test touch:");

  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setCursor(35, 155);
  tft.print("Status: " + statusMsg);

  // Draw Touch Buttons
  for (int i = 0; i < 3; i++) {
    tft.fillRoundRect(btns[i].x, btns[i].y, btns[i].w, btns[i].h, 10, btns[i].color);
    tft.drawRoundRect(btns[i].x, btns[i].y, btns[i].w, btns[i].h, 10, TFT_WHITE);
    tft.setTextColor(TFT_WHITE, btns[i].color);
    tft.setTextSize(2);
    tft.setCursor(btns[i].x + 14, btns[i].y + 26);
    tft.print(btns[i].label);
  }
}

void updateStatusOnly(const String& msg) {
  tft.fillRect(35, 150, 410, 30, TFT_BLACK);
  tft.setTextColor(TFT_GREEN, TFT_BLACK);
  tft.setTextSize(2);
  tft.setCursor(35, 155);
  tft.print("Status: " + msg);
}

void setup() {
  Serial.begin(115200);
  Serial.println("Starting 3.5 inch RPi Display Test...");

  tft.init();
  tft.setRotation(1);  // Landscape 480 x 320

  // Basic XPT2046 calibration array (adjust if touch is inverted)
  uint16_t calData[5] = { 300, 3600, 300, 3600, 7 };
  tft.setTouch(calData);

  drawUI("Waiting for touch...");
  Serial.println("Display ready! Tap screen.");
}

void loop() {
  uint16_t tx = 0, ty = 0;
  if (tft.getTouch(&tx, &ty)) {
    Serial.printf("Touch detected: X=%d, Y=%d\n", tx, ty);

    // Draw small touch indicator dot
    tft.fillCircle(tx, ty, 4, TFT_YELLOW);

    for (int i = 0; i < 3; i++) {
      if (tx >= btns[i].x && tx <= (btns[i].x + btns[i].w) &&
          ty >= btns[i].y && ty <= (btns[i].y + btns[i].h)) {
        updateStatusOnly(String(btns[i].label) + " TAPPED!");
        Serial.printf("Button pressed: %s\n", btns[i].label);
        delay(250);
      }
    }
  }
  delay(30);
}
