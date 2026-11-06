/**
 * =============================================================================
 * ESP32 BLE iBeacon Firmware
 * Filename: esp32_beacon.ino (Arduino IDE / ESP-IDF compatible)
 * Hardware: ESP32-WROOM-32D (3 units deployed at station waypoints)
 *
 * Each beacon broadcasts standard Apple iBeacon advertisements at:
 *   - Beacon 1 (Entrance):   Major=1, Minor=1
 *   - Beacon 2 (Elevator):   Major=1, Minor=2
 *   - Beacon 3 (Platform 5): Major=2, Minor=3
 *
 * Upload via: Arduino IDE → Tools → Board: "ESP32 Dev Module"
 * Library required: Install "ESP32 BLE Arduino" from Library Manager
 * =============================================================================
 */

#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEBeacon.h>
#include <BLEAdvertising.h>

/* ======================== BEACON CONFIGURATION ============================ */
/* Change these for each beacon unit before flashing!                         */
#define BEACON_ID            1        /* 1 = Entrance, 2 = Elevator, 3 = Platform */
#define BEACON_MAJOR         1        /* Zone: 1=Concourse, 2=Platform Area   */
#define BEACON_MINOR         1        /* Waypoint: 1=Entrance, 2=Lift, 3=PF5  */

/* iBeacon UUID: shared across all beacons in this station deployment          */
#define IBEACON_UUID "FDA50693-A4E2-4FB1-AFCF-C6EB07647825"

/* TX Power at 1 meter (calibrated during installation) — dBm                 */
/* Typical range: -59 to -72 dBm depending on beacon placement height         */
#define MEASURED_POWER       -59

/* Advertising interval: 100ms (value in 0.625ms units = 160)                  */
#define ADV_INTERVAL_MIN     160
#define ADV_INTERVAL_MAX     160

/* ======================== BLE BEACON BROADCAST ============================ */
BLEAdvertising *pAdvertising;

void setIBeaconPayload() {
  BLEBeacon beacon;

  /* Set UUID (station identifier) */
  beacon.setManufacturerId(0x004C);    /* Apple manufacturer ID for iBeacon */
  beacon.setProximityUUID(BLEUUID(IBEACON_UUID));
  beacon.setMajor(BEACON_MAJOR);
  beacon.setMinor(BEACON_MINOR);
  beacon.setSignalPower(MEASURED_POWER);

  BLEAdvertisementData advertisementData;
  advertisementData.setFlags(0x04);    /* BR_EDR_NOT_SUPPORTED */
  std::string strServiceData = "";
  strServiceData += (char)26;          /* Length */
  strServiceData += (char)0xFF;        /* Type: Manufacturer Specific */
  strServiceData += beacon.getData();
  advertisementData.addData(strServiceData);
  pAdvertising->setAdvertisementData(advertisementData);

  /* Also broadcast device name for easier identification during calibration */
  BLEAdvertisementData scanResponseData;
  char name[32];
  snprintf(name, sizeof(name), "RailBot-Beacon-B%02d", BEACON_ID);
  scanResponseData.setName(name);
  pAdvertising->setScanResponseData(scanResponseData);
}

void setup() {
  Serial.begin(115200);
  Serial.printf("[Beacon B%02d] Booting...\n", BEACON_ID);

  BLEDevice::init("");
  pAdvertising = BLEDevice::getAdvertising();

  setIBeaconPayload();

  /* Set advertising interval */
  pAdvertising->setMinInterval(ADV_INTERVAL_MIN);
  pAdvertising->setMaxInterval(ADV_INTERVAL_MAX);

  /* TX Power: ESP32 range 0=−12dBm, 1=−9dBm, 2=−6dBm, 3=−3dBm, 4=0dBm, 5=+3dBm, 6=+6dBm, 7=+9dBm */
  esp_ble_tx_power_set(ESP_BLE_PWR_TYPE_ADV, ESP_PWR_LVL_N3);

  pAdvertising->start();
  Serial.printf("[Beacon B%02d] Broadcasting iBeacon UUID=%s Major=%d Minor=%d TxPower=%d dBm\n",
    BEACON_ID, IBEACON_UUID, BEACON_MAJOR, BEACON_MINOR, MEASURED_POWER);
}

void loop() {
  /* Beacon runs autonomously — check and restart advertising if stopped */
  if (!pAdvertising->isAdvertising()) {
    pAdvertising->start();
    Serial.println("[Beacon] Restarted advertising");
  }
  delay(5000);

  /* Print periodic status to serial for monitoring during calibration */
  Serial.printf("[Beacon B%02d] Active | Uptime: %lus | TxPower: -3dBm\n",
    BEACON_ID, millis() / 1000);
}

/* ======================== CALIBRATION NOTES =============================== */
/*
 * INSTALLATION GUIDE:
 * 1. Mount beacon at 2.5m height on station pillar/wall
 * 2. Power via 5V 1A USB adapter (or 18650 battery pack)
 * 3. With robot at exactly 1.0 meter from beacon, measure average RSSI
 *    on Raspberry Pi: python3 ble_scanner.py --calibrate
 * 4. Update MEASURED_POWER with observed RSSI value (e.g., -62 dBm)
 * 5. Reflash beacon with updated MEASURED_POWER
 *
 * PATH LOSS MODEL (for distance estimation on RPi):
 *   RSSI = MEASURED_POWER - 10 * n * log10(d)
 *   where n ≈ 2.5 for indoor station environment (empirically calibrated)
 *   Solved: d = 10 ^ ((MEASURED_POWER - RSSI) / (10 * n))
 */
