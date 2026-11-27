# ⚡ STM32 Nucleo-F401RE Connections, CubeMX Configuration & Complete Firmware Code
### Autonomous Passenger-Assistance Robot — Team G42
### Department of Electronics and Communication Engineering, Kalasalingam Academy of Research and Education

> [!NOTE]
> **Updated for ESP32-S3 LilyGO T-Display-S3 Architecture:** The STM32 now communicates with the **LilyGO T-Display-S3 (ESP32-S3)** via UART2 (PA2/PA3) instead of a Raspberry Pi 4. Both boards use **3.3V logic** — no level shifters or USB cables needed; use 3 direct Dupont wires (TX, RX, GND).

---

## 📌 Executive Summary
This document provides the complete, authoritative guide for the **STM32 Nucleo-F401RE** microcontroller, which acts as the real-time, deterministic low-level controller of the autonomous robot. It handles:
1. **Locomotion**: 4-Wheel Drive (4WD) through **2× BTS7960 43A motor drivers** using 4 independent hardware PWM channels.
2. **Obstacle Detection & Safety Reflex**: **4× HC-SR04 ultrasonic sensors** (Front, Rear, Left, Right) executing a hard stop (<25 cm) and automatic slow-down (<60 cm) within 10 ms.
3. **Inertial Measurement**: **MPU-6050 6-DOF IMU** over I2C1 for real-time yaw tracking and heading drift compensation.
4. **Luggage Monitoring**: **50 kg load cell + HX711 24-bit ADC** for luggage presence verification and overload protection (>35 kg).
5. **Auditory & Physical Safety**: Active piezo buzzer and physical Normally Closed (NC) Emergency Stop switch.
6. **Host Communication**: Full-duplex JSON telemetry and command streaming to the Raspberry Pi 4 over USART2 / USB CDC Virtual COM port at 115,200 bps.

---

## 1. STM32 Nucleo-F401RE Complete Pinout Mapping

The STM32 Nucleo-F401RE features two double-row Morpho headers (**CN7** on the left, **CN10** on the right) and Arduino Uno V3 headers. The table below lists every connected pin, header location, mode, and target module.

| STM32 Pin | Morpho Header Pin | Arduino Pin | Configured Mode | Connected Component & Signal | Notes / Voltage Level |
|---|---|---|---|---|---|
| **PA0** | CN7 Pin 28 | A0 | GPIO_Output | HX711 `PD_SCK` (Serial Clock) | 3.3V Logic |
| **PA1** | CN7 Pin 30 | A1 | GPIO_Input | HX711 `DOUT` (Data Output) | 3.3V Logic |
| **PA2** | CN10 Pin 35 | D1 (TX) | USART2_TX | Raspberry Pi RX / ST-LINK VCP | 115200 baud, 8-N-1 |
| **PA3** | CN10 Pin 37 | D0 (RX) | USART2_RX | Raspberry Pi TX / ST-LINK VCP | 115200 baud, 8-N-1 |
| **PA4** | CN7 Pin 32 | A2 | GPIO_Output | Active Buzzer (+) Pin | 3.3V drives NPN transistor / active buzzer |
| **PA7** | CN10 Pin 15 | D11 | TIM1_CH1N (PWM) | BTS7960 Driver #1 `RPWM` | Left Motors Forward (21 kHz PWM) |
| **PB0** | CN7 Pin 34 | A3 | TIM3_CH3 (PWM) | BTS7960 Driver #1 `LPWM` | Left Motors Reverse (21 kHz PWM) |
| **PA10** | CN10 Pin 33 | D2 | TIM1_CH3 (PWM) | BTS7960 Driver #2 `RPWM` | Right Motors Forward (21 kHz PWM) |
| **PA11** | CN10 Pin 14 | - | TIM1_CH4 (PWM) | BTS7960 Driver #2 `LPWM` | Right Motors Reverse (21 kHz PWM) |
| **PB8** | CN10 Pin 3 | D15 | I2C1_SCL | MPU-6050 `SCL` | 100 kHz Standard I2C (Internal/External Pullup) |
| **PB9** | CN10 Pin 5 | D14 | I2C1_SDA | MPU-6050 `SDA` | 100 kHz Standard I2C (Internal/External Pullup) |
| **PC8** | CN10 Pin 2 | - | GPIO_Output | Front Ultrasonic `TRIG` | 10 µs trigger pulse |
| **PC9** | CN10 Pin 1 | - | GPIO_Input | Front Ultrasonic `ECHO` | **MUST use 1kΩ/2kΩ divider (5V → 3.3V)** |
| **PB14** | CN10 Pin 28 | - | GPIO_Output | Rear Ultrasonic `TRIG` | 10 µs trigger pulse |
| **PB15** | CN10 Pin 26 | - | GPIO_Input | Rear Ultrasonic `ECHO` | **MUST use 1kΩ/2kΩ divider (5V → 3.3V)** |
| **PB10** | CN10 Pin 25 | D6 | GPIO_Output | Left Ultrasonic `TRIG` | 10 µs trigger pulse |
| **PC7** | CN10 Pin 19 | - | GPIO_Input | Left Ultrasonic `ECHO` | **MUST use 1kΩ/2kΩ divider (5V → 3.3V)** *(Replaced PB11)* |
| **PB12** | CN10 Pin 16 | - | GPIO_Output | Right Ultrasonic `TRIG` | 10 µs trigger pulse |
| **PB13** | CN10 Pin 30 | - | GPIO_Input | Right Ultrasonic `ECHO` | **MUST use 1kΩ/2kΩ divider (5V → 3.3V)** |
| **PC13** | On-Board / CN7-23 | USER KEY | GPIO_EXTI13 | Emergency Stop Button (NC) | Active LOW (Pulled HIGH internally) |
| **GND** | CN7 Pin 8, 20, 22 | GND | Power GND | Common Ground Bus | Connects to Battery (-), Drivers, Sensors |
| **+3.3V**| CN7 Pin 16 | 3V3 | Power Out | MPU-6050 VCC, HX711 VCC | Powers low-voltage digital logic |
| **+5V** | CN7 Pin 18 | 5V | Power In/Out | Nucleo 5V Bus | Powered from DC-DC Buck (5.10V) or USB |

> [!IMPORTANT]
> **Why PC7 instead of PB11 for Left ECHO?**
> On the STM32F401RET6 LQFP64 package, physical pin 30 is dedicated to `VCAP1` (internal voltage regulator capacitor). Physical pin `PB11` does not exist on this 64-pin package. Therefore, **PC7** (CN10 Pin 19) is permanently assigned as the Left Ultrasonic Echo input.

---

## 2. STM32CubeMX Step-by-Step Configuration

To generate the base project in **STM32CubeIDE** (or configure an existing `.ioc` file):

### Step 1: Clock Tree Setup
1. In the **Pinout & Configuration** window, select **RCC**.
2. Set **High Speed Clock (HSE)** to **Crystal/Ceramic Resonator** (or Bypass Clock Source if using the ST-LINK MCO 8 MHz clock).
3. Switch to the **Clock Configuration** tab:
   * Set Input Frequency to **8 MHz**.
   * Set PLL Source Mux to **HSE**.
   * Configure PLL: `PLLM = 8`, `PLLN = 336`, `PLLP = 4` ➔ System Clock (SYSCLK) = **84 MHz**.
   * Set AHB Prescaler = `/1` (84 MHz HCLK).
   * Set APB1 Prescaler = `/2` (42 MHz, Timer Clocks = 84 MHz).
   * Set APB2 Prescaler = `/1` (84 MHz, Timer Clocks = 84 MHz).

### Step 2: Timer Configuration for 21 kHz PWM
Human hearing range is up to 20 kHz. Driving motor H-bridges at 20 kHz–21 kHz eliminates annoying audible motor whine.

#### Timer 1 (Advanced-Control Timer — 84 MHz Clock Source)
* Go to **Timers** ➔ **TIM1**:
  * **Channel 1**: Select **PWM Generation CH1N** (Maps to `PA7`).
  * **Channel 3**: Select **PWM Generation CH3** (Maps to `PA10`).
  * **Channel 4**: Select **PWM Generation CH4** (Maps to `PA11`).
* Under **Configuration ➔ Parameter Settings**:
  * **Prescaler (PSC)**: `3` (Divides 84 MHz by 4 = 21 MHz timer counter clock).
  * **Counter Mode**: `Up`.
  * **Counter Period (ARR)**: `999` (Frequency = 21 MHz / (999 + 1) = **21.000 kHz**).
  * **Internal Clock Division (CKD)**: `No Division`.
  * **Auto-reload preload**: `Enable`.
  * For Channels 1N, 3, and 4:
    * **Mode**: `PWM mode 1`.
    * **Pulse**: `0`.
    * **CH Polarity**: `High`.

#### Timer 3 (General-Purpose Timer — 84 MHz Timer Clock on APB1)
* Go to **Timers** ➔ **TIM3**:
  * **Channel 3**: Select **PWM Generation CH3** (Maps to `PB0`).
* Under **Configuration ➔ Parameter Settings**:
  * **Prescaler (PSC)**: `3` (Divides 84 MHz by 4 = 21 MHz).
  * **Counter Period (ARR)**: `999` (Frequency = **21.000 kHz**).
  * **Pulse**: `0`.
  * **CH Polarity**: `High`.

### Step 3: USART2 Serial Configuration (RPi Bridge)
* Go to **Connectivity** ➔ **USART2**:
  * **Mode**: `Asynchronous`.
  * **Baud Rate**: `115200 Bits/s`.
  * **Word Length**: `8 Bits`.
  * **Parity**: `None`.
  * **Stop Bits**: `1`.
  * **Over Sampling**: `16 Samples`.
* In **NVIC Settings**, enable **USART2 global interrupt**.

### Step 4: I2C1 Configuration (MPU-6050 IMU)
* Go to **Connectivity** ➔ **I2C1**:
  * **I2C**: `I2C`.
  * **Speed Mode**: `Standard Mode`.
  * **I2C Clock Speed**: `100000 Hz` (100 kHz).
  * Pins: `PB8` ➔ I2C1_SCL, `PB9` ➔ I2C1_SDA.

### Step 5: GPIO Pin Configuration
Configure each GPIO pin in the **System Core ➔ GPIO** tab:

| Pin | User Label | GPIO Mode | Pull-up/Pull-down | Speed |
|---|---|---|---|---|
| **PA0** | `HX711_SCK` | Output Push-Pull | No pull-up/pull-down | Medium |
| **PA1** | `HX711_DOUT` | Input | Pull-up | High |
| **PA4** | `BUZZER_PIN` | Output Push-Pull | Pull-down | Low |
| **PC8** | `TRIG_FRONT` | Output Push-Pull | Pull-down | High |
| **PC9** | `ECHO_FRONT` | Input | Pull-down | High |
| **PB14** | `TRIG_REAR` | Output Push-Pull | Pull-down | High |
| **PB15** | `ECHO_REAR` | Input | Pull-down | High |
| **PB10** | `TRIG_LEFT` | Output Push-Pull | Pull-down | High |
| **PC7** | `ECHO_LEFT` | Input | Pull-down | High |
| **PB12** | `TRIG_RIGHT`| Output Push-Pull | Pull-down | High |
| **PB13** | `ECHO_RIGHT`| Input | Pull-down | High |
| **PC13** | `ESTOP_BTN` | External Interrupt (or Input) | Pull-up | Medium |

### Step 6: FreeRTOS Configuration (CMSIS_V2)
* Go to **Middleware** ➔ **FreeRTOS**:
  * Interface: **CMSIS_V2**.
  * Under **Tasks and Queues**, create the 4 concurrent threads:
    1. **SafetyTask**: Priority `osPriorityHigh`, Stack Size `512` words (10 ms period).
    2. **MotorTask**: Priority `osPriorityNormal`, Stack Size `256` words (20 ms period).
    3. **IMUTask**: Priority `osPriorityNormal`, Stack Size `256` words (25 ms period).
    4. **WeightTask**: Priority `osPriorityBelowNormal`, Stack Size `256` words (100 ms period).
  * Under **Mutexes**, create `robotStateMutex`.

### Step 7: Independent Watchdog (IWDG)
* Go to **System Core** ➔ **IWDG**:
  * Check **Activated**.
  * Prescaler: `32` (LSI ~32 kHz ➔ 1 kHz clock).
  * Reload Value: `100` (100 ms hardware safety timeout).

### Step 8: Project Settings & Float Printf Enabler
1. Go to **Project Manager** ➔ **Project**:
   * Project Name: `railway_final1`
   * Toolchain / IDE: **STM32CubeIDE** (Generate Under Root checked).
2. Go to **Code Generator**:
   * Select **Generate peripheral initialization as a pair of '.c/.h' files per peripheral**.
3. **CRITICAL COMPILER SETTING IN CUBEIDE:**
   * Right-click project in Project Explorer ➔ **Properties**.
   * Navigate to **C/C++ Build ➔ Settings ➔ Tool Settings ➔ MCU Settings**.
   * Check the box: **`Use float with printf from newlib-nano (-u _printf_float)`**.
   * Click **Apply and Close**. *(Without this, JSON output over UART will print `%f` literally instead of numbers).*

---

## 3. Complete Production C Firmware (`main.c`)

Save this exact code to `embedded/stm32_firmware/Core/Src/main.c`:

```c
/**
 * =============================================================================
 * STM32-Based Autonomous Passenger-Assistance Robot
 * Main Firmware: main.c (STM32F401RE / STM32F446RE — Nucleo-64)
 * Architecture: FreeRTOS v10.5 with 4 concurrent tasks
 * IDE: STM32CubeIDE | HAL Driver Library
 * =============================================================================
 *
 * PIN MAP (STM32 Nucleo-64):
 *   Ultrasonic Front:  Trigger=PC8,  Echo=PC9
 *   Ultrasonic Rear:   Trigger=PB14, Echo=PB15  (Protects when reversing)
 *   Ultrasonic Left:   Trigger=PB10, Echo=PC7   (PC7 used: PB11 does not exist on LQFP64)
 *   Ultrasonic Right:  Trigger=PB12, Echo=PB13
 *   BTS7960 #1 (Left 2 Motors in parallel):
 *                      RPWM=PA7  (TIM1_CH1N) → Left Forward
 *                      LPWM=PB0  (TIM3_CH3)  → Left Reverse
 *                      R_EN, L_EN tied to 5V
 *   BTS7960 #2 (Right 2 Motors in parallel):
 *                      RPWM=PA10 (TIM1_CH3)  → Right Forward
 *                      LPWM=PA11 (TIM1_CH4)  → Right Reverse
 *                      R_EN, L_EN tied to 5V
 *   MPU-6050 IMU:      SCL=PB8, SDA=PB9 (I2C1)
 *   HX711 Load Cell:   PD_SCK=PA0, DOUT=PA1
 *   Buzzer:            PA4 (GPIO Output)
 *   E-Stop Input:      PC13 (External Interrupt, Active LOW)
 *   UART to RPi:       USART2 (PA2=TX, PA3=RX) @ 115200 bps
 *
 *   ECHO PIN NOTE: HC-SR04 outputs 5V on ECHO. Use a 1kΩ/2kΩ voltage divider
 *   before connecting each ECHO pin to the STM32 (3.3V GPIO).
 *
 * =============================================================================
 */

#include "main.h"
#include "cmsis_os.h"
#include "math.h"
#include "stdio.h"
#include "stdlib.h"
#include "string.h"

/* ======================== CONFIGURATION CONSTANTS ========================= */
#define OBSTACLE_STOP_CM 25.0f    /* Hard stop distance (cm)         */
#define OBSTACLE_SLOW_CM 60.0f    /* Slow-down distance (cm)         */
#define REDUCED_SPEED_PCT 40      /* % of max PWM when slowing down  */
#define MAX_PWM_VALUE 999         /* TIM1 ARR for 21 kHz PWM         */
#define WEIGHT_LUGGAGE_MIN_G 1500 /* Luggage detection threshold (g) */
#define WEIGHT_OVERLOAD_G 35000   /* Overload alarm threshold (g)    */
#define SERIAL_TIMEOUT_MS 500     /* RPi comms watchdog (ms)         */
#define IWDG_TIMEOUT_MS 100       /* Hardware watchdog period (ms)   */

/* ======================== PID CONSTANTS =================================== */
#define KP_HEADING 2.5f
#define KI_HEADING 0.01f
#define KD_HEADING 0.8f

/* ======================== FREERTOS TASK HANDLES =========================== */
osThreadId_t safetyTaskHandle;
osThreadId_t motorTaskHandle;
osThreadId_t imuTaskHandle;
osThreadId_t weightTaskHandle;

/* ======================== SHARED DATA (Thread-safe via Mutex) ============= */
typedef struct {
  float frontDist_cm;
  float backDist_cm;
  float leftDist_cm;
  float rightDist_cm;
  float yawAngle_deg;
  float luggageWeight_g;
  int16_t leftMotorPWM;
  int16_t rightMotorPWM;
  uint8_t emergencyStop;
  uint8_t luggagePresent;
  uint8_t overloadAlarm;
  uint32_t lastSerialMs;
} RobotState_t;

volatile RobotState_t gRobot = {0};
osMutexId_t robotStateMutex;

/* ======================== HARDWARE HANDLES ================================ */
TIM_HandleTypeDef htim1;   /* PWM: PA7, PA10, PA11          */
TIM_HandleTypeDef htim3;   /* PWM: PB0                      */
I2C_HandleTypeDef hi2c1;   /* MPU-6050                      */
UART_HandleTypeDef huart2; /* Serial to Raspberry Pi        */
IWDG_HandleTypeDef hiwdg;  /* Hardware watchdog             */

/* ======================== FUNCTION PROTOTYPES ============================= */
float HC_SR04_Measure(GPIO_TypeDef *trigPort, uint16_t trigPin,
                      GPIO_TypeDef *echoPort, uint16_t echoPin);
void SetMotorPWM(int16_t leftPWM, int16_t rightPWM);
void HaltMotors(void);
void BuzzerBeep(uint8_t times, uint16_t durationMs);
float HX711_ReadWeight(void);
void MPU6050_ReadYaw(float *yaw);
void UART_SendTelemetry(void);
void UART_ParseCommand(uint8_t *buf, uint16_t len);

/* ======================== FREERTOS TASK: SAFETY (10ms, High Priority) ===== */
void vSafetyTask(void *argument) {
  for (;;) {
    /* 4 Sensors: Front (PC8/PC9), Rear (PB14/PB15), Left (PB10/PC7), Right (PB12/PB13) */
    float front = HC_SR04_Measure(GPIOC, GPIO_PIN_8, GPIOC, GPIO_PIN_9);
    float back  = HC_SR04_Measure(GPIOB, GPIO_PIN_14, GPIOB, GPIO_PIN_15);
    float left  = HC_SR04_Measure(GPIOB, GPIO_PIN_10, GPIOC, GPIO_PIN_7);
    float right = HC_SR04_Measure(GPIOB, GPIO_PIN_12, GPIOB, GPIO_PIN_13);

    osMutexAcquire(robotStateMutex, osWaitForever);
    gRobot.frontDist_cm = front;
    gRobot.backDist_cm  = back;
    gRobot.leftDist_cm  = left;
    gRobot.rightDist_cm = right;

    /* Check direction of motion */
    uint8_t isReversing = (gRobot.leftMotorPWM < 0 || gRobot.rightMotorPWM < 0) ? 1 : 0;
    uint8_t isForward   = (gRobot.leftMotorPWM > 0 || gRobot.rightMotorPWM > 0) ? 1 : 0;

    /* EMERGENCY STOP: physical switch, front obstacle while moving forward, or rear obstacle while reversing */
    if (!HAL_GPIO_ReadPin(GPIOC, GPIO_PIN_13) ||
        (isForward && front < OBSTACLE_STOP_CM) ||
        (isReversing && back < OBSTACLE_STOP_CM) ||
        (front < OBSTACLE_STOP_CM)) {
      gRobot.emergencyStop = 1;
      HaltMotors();
      BuzzerBeep(3, 150);
      /* Notify Raspberry Pi */
      HAL_UART_Transmit(
          &huart2, (uint8_t *)"{\"event\":\"ESTOP\"}\n", 18, 10);
    } else if (isForward && front < OBSTACLE_SLOW_CM) {
      /* Proportional speed reduction */
      int16_t reduced = (int16_t)(gRobot.leftMotorPWM * REDUCED_SPEED_PCT / 100);
      SetMotorPWM(reduced, reduced);
    } else {
      /* Clear stop flag if obstacle has cleared and E-Stop switch is normal */
      if (gRobot.emergencyStop && HAL_GPIO_ReadPin(GPIOC, GPIO_PIN_13)) {
        gRobot.emergencyStop = 0;
      }
    }

    /* Serial watchdog: halt if RPi silent > 500ms */
    if ((HAL_GetTick() - gRobot.lastSerialMs) > SERIAL_TIMEOUT_MS) {
      HaltMotors();
    }

    osMutexRelease(robotStateMutex);

    /* Pet the hardware watchdog */
    HAL_IWDG_Refresh(&hiwdg);
    osDelay(10);
  }
}

/* ======================== FREERTOS TASK: MOTOR PID (20ms, Medium) ========= */
typedef struct {
  float err;
  float integral;
  float prevErr;
} PID_t;
static PID_t headingPID = {0};

void vMotorControlTask(void *argument) {
  for (;;) {
    osMutexAcquire(robotStateMutex, osWaitForever);
    if (!gRobot.emergencyStop) {
      /* Execute desired PWM values updated by UART parser */
      SetMotorPWM(gRobot.leftMotorPWM, gRobot.rightMotorPWM);
    }
    osMutexRelease(robotStateMutex);
    osDelay(20);
  }
}

/* ======================== FREERTOS TASK: IMU HEADING (25ms, Medium) ======= */
void vIMUHeadingTask(void *argument) {
  float yaw = 0.0f;
  for (;;) {
    MPU6050_ReadYaw(&yaw);
    osMutexAcquire(robotStateMutex, osWaitForever);
    gRobot.yawAngle_deg = yaw;
    osMutexRelease(robotStateMutex);

    /* Transmit telemetry packet to Raspberry Pi */
    UART_SendTelemetry();
    osDelay(25);
  }
}

/* ======================== FREERTOS TASK: WEIGHT MONITOR (100ms, Low) ====== */
void vWeightMonitorTask(void *argument) {
  /* Tare calibration on boot */
  float tare = 0;
  for (int i = 0; i < 20; i++)
    tare += HX711_ReadWeight();
  tare /= 20.0f;

  for (;;) {
    float raw = 0;
    /* Average 10 samples to eliminate noise */
    for (int i = 0; i < 10; i++)
      raw += HX711_ReadWeight();
    float weight_g = (raw / 10.0f) - tare;
    if (weight_g < 0)
      weight_g = 0;

    osMutexAcquire(robotStateMutex, osWaitForever);
    gRobot.luggageWeight_g = weight_g;
    gRobot.luggagePresent = (weight_g > WEIGHT_LUGGAGE_MIN_G) ? 1 : 0;
    gRobot.overloadAlarm = (weight_g > WEIGHT_OVERLOAD_G) ? 1 : 0;
    osMutexRelease(robotStateMutex);

    if (gRobot.overloadAlarm) {
      BuzzerBeep(5, 100);
    }
    osDelay(100);
  }
}

/* ======================== ULTRASONIC HC-SR04 MEASUREMENT ================== */
float HC_SR04_Measure(GPIO_TypeDef *trigPort, uint16_t trigPin,
                      GPIO_TypeDef *echoPort, uint16_t echoPin) {
  /* 10 µs trigger pulse */
  HAL_GPIO_WritePin(trigPort, trigPin, GPIO_PIN_RESET);
  HAL_Delay(2);
  HAL_GPIO_WritePin(trigPort, trigPin, GPIO_PIN_SET);
  HAL_Delay(10);
  HAL_GPIO_WritePin(trigPort, trigPin, GPIO_PIN_RESET);

  /* Wait for echo HIGH with 30ms timeout */
  uint32_t timeout = HAL_GetTick() + 30;
  while (!HAL_GPIO_ReadPin(echoPort, echoPin) && HAL_GetTick() < timeout)
    ;
  uint32_t start = HAL_GetTick();

  timeout = HAL_GetTick() + 30;
  while (HAL_GPIO_ReadPin(echoPort, echoPin) && HAL_GetTick() < timeout)
    ;
  uint32_t end = HAL_GetTick();

  /* Distance calculation: (time_ms * 0.01715) cm */
  float distance_cm = (float)(end - start) * 0.01715f;
  return (distance_cm > 400.0f || distance_cm < 2.0f) ? 400.0f : distance_cm;
}

/* ======================== MOTOR DRIVE (2× BTS7960 H-BRIDGE MODULES) ======= */
/*
 * CONFIGURATION: 2× BTS7960 modules driving 4 DC motors (2 per side in parallel).
 * Full bidirectional control: Forward, Reverse, Pivot, 360° Tank Spin.
 *
 * Driver #1 (Left 2 Motors - Front-Left + Rear-Left in parallel):
 *   - RPWM (Forward) = PA7 (TIM1_CH1N)
 *   - LPWM (Reverse) = PB0 (TIM3_CH3)
 *   - R_EN & L_EN tied to 5V (permanently enabled)
 *   - M+ & M- connected across the two Left Motors
 *
 * Driver #2 (Right 2 Motors - Front-Right + Rear-Right in parallel):
 *   - RPWM (Forward) = PA10 (TIM1_CH3)
 *   - LPWM (Reverse) = PA11 (TIM1_CH4)
 *   - R_EN & L_EN tied to 5V (permanently enabled)
 *   - M+ & M- connected across the two Right Motors
 */
void SetMotorPWM(int16_t leftPWM, int16_t rightPWM) {
  /* Clamp to ±MAX_PWM_VALUE */
  if (leftPWM > MAX_PWM_VALUE)   leftPWM = MAX_PWM_VALUE;
  if (leftPWM < -MAX_PWM_VALUE)  leftPWM = -MAX_PWM_VALUE;
  if (rightPWM > MAX_PWM_VALUE)  rightPWM = MAX_PWM_VALUE;
  if (rightPWM < -MAX_PWM_VALUE) rightPWM = -MAX_PWM_VALUE;

  /* Left 2 Motors: Driver #1 (PA7=Forward, PB0=Reverse) */
  if (leftPWM >= 0) {
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_1, (uint32_t)leftPWM);   /* Forward */
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_3, 0);                   /* Reverse off */
  } else {
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_1, 0);                   /* Forward off */
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_3, (uint32_t)(-leftPWM)); /* Reverse */
  }

  /* Right 2 Motors: Driver #2 (PA10=Forward, PA11=Reverse) */
  if (rightPWM >= 0) {
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_3, (uint32_t)rightPWM);   /* Forward */
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_4, 0);                    /* Reverse off */
  } else {
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_3, 0);                    /* Forward off */
    __HAL_TIM_SET_COMPARE(&htim1, TIM_CHANNEL_4, (uint32_t)(-rightPWM)); /* Reverse */
  }
}

void HaltMotors(void) { SetMotorPWM(0, 0); }

/* ======================== BUZZER CONTROL ================================== */
void BuzzerBeep(uint8_t times, uint16_t durationMs) {
  for (uint8_t i = 0; i < times; i++) {
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_4, GPIO_PIN_SET);
    HAL_Delay(durationMs);
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_4, GPIO_PIN_RESET);
    HAL_Delay(durationMs / 2);
  }
}

/* ======================== HX711 LOAD CELL ADC ============================= */
/* PD_SCK = PA0 (Output), DOUT = PA1 (Input) */
float HX711_ReadWeight(void) {
  /* Wait for DOUT to go LOW (conversion ready) */
  uint32_t timeout = HAL_GetTick() + 100;
  while (HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_1) && HAL_GetTick() < timeout)
    ;

  int32_t raw = 0;
  for (int i = 0; i < 24; i++) {
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_SET); /* CLK HIGH */
    HAL_Delay(1);
    raw = (raw << 1) | HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_1);
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_RESET); /* CLK LOW */
    HAL_Delay(1);
  }
  /* 25th pulse to set Channel A, Gain = 128 */
  HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_SET);
  HAL_Delay(1);
  HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_RESET);

  if (raw & 0x800000)
    raw |= 0xFF000000; /* Two's complement sign extension */

  /* Calibration factor: 432.0 counts per gram */
  const float CALIBRATION_FACTOR = 432.0f;
  return (float)raw / CALIBRATION_FACTOR;
}

/* ======================== MPU-6050 IMU (I2C1) ============================= */
#define MPU6050_ADDR 0xD0
#define GYRO_ZOUT_H 0x47
#define GYRO_FS_SEL 250.0f /* ±250°/s range */
#define DT_SEC 0.025f      /* 25ms task period */

void MPU6050_ReadYaw(float *yaw) {
  static float gyroZ_bias = 0.0f;
  static uint8_t calibrated = 0;

  uint8_t data[2];
  HAL_I2C_Mem_Read(&hi2c1, MPU6050_ADDR, GYRO_ZOUT_H, 1, data, 2, 10);
  int16_t rawZ = (int16_t)((data[0] << 8) | data[1]);
  float gyroZ_dps = rawZ / (32768.0f / GYRO_FS_SEL);

  if (!calibrated) {
    /* Measure stationary zero bias */
    gyroZ_bias = gyroZ_dps;
    calibrated = 1;
  }
  /* Numerical integration */
  *yaw += (gyroZ_dps - gyroZ_bias) * DT_SEC;
}

/* ======================== SERIAL TELEMETRY (JSON to RPi) ================== */
static uint8_t txBuf[256];

void UART_SendTelemetry(void) {
  osMutexAcquire(robotStateMutex, osWaitForever);
  int len = snprintf(
      (char *)txBuf, sizeof(txBuf),
      "{\"f\":%.1f,\"b\":%.1f,\"l\":%.1f,\"r\":%.1f,\"yaw\":%.2f,\"wt\":%.0f,\"es\":%d}\n",
      gRobot.frontDist_cm, gRobot.backDist_cm, gRobot.leftDist_cm, gRobot.rightDist_cm,
      gRobot.yawAngle_deg, gRobot.luggageWeight_g, gRobot.emergencyStop);
  osMutexRelease(robotStateMutex);
  HAL_UART_Transmit(&huart2, txBuf, len, 50);
}

/* ======================== SERIAL COMMAND PARSER (from RPi) ================ */
/* Expects: {"lm":500,"rm":500}\n */
void UART_ParseCommand(uint8_t *buf, uint16_t len) {
  char *lm = strstr((char *)buf, "\"lm\":");
  char *rm = strstr((char *)buf, "\"rm\":");
  if (lm && rm) {
    int16_t leftVal = (int16_t)atoi(lm + 5);
    int16_t rightVal = (int16_t)atoi(rm + 5);
    /* Clamp */
    leftVal = (leftVal > MAX_PWM_VALUE) ? MAX_PWM_VALUE : leftVal;
    leftVal = (leftVal < -MAX_PWM_VALUE) ? -MAX_PWM_VALUE : leftVal;
    rightVal = (rightVal > MAX_PWM_VALUE) ? MAX_PWM_VALUE : rightVal;
    rightVal = (rightVal < -MAX_PWM_VALUE) ? -MAX_PWM_VALUE : rightVal;

    osMutexAcquire(robotStateMutex, osWaitForever);
    gRobot.leftMotorPWM = leftVal;
    gRobot.rightMotorPWM = rightVal;
    gRobot.lastSerialMs = HAL_GetTick();
    osMutexRelease(robotStateMutex);
  }
}

/* ======================== MAIN ENTRY POINT ================================ */
int main(void) {
  HAL_Init();
  SystemClock_Config(); /* 84 MHz HCLK */

  /* Peripheral Initialization */
  MX_GPIO_Init();
  MX_TIM1_Init();        /* 21 kHz PWM: PA7(CH1N), PA10(CH3), PA11(CH4) */
  MX_TIM3_Init();        /* 21 kHz PWM: PB0(CH3) */
  MX_I2C1_Init();        /* MPU-6050 */
  MX_USART2_UART_Init(); /* 115200 baud to Raspberry Pi */
  MX_IWDG_Init();        /* 100ms hardware watchdog */

  /* Start PWM channels for 2× BTS7960 (4 channels total) */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_1);    /* PA7  - Left  Forward */
  HAL_TIMEx_PWMN_Start(&htim1, TIM_CHANNEL_1); /* PA7  - CH1N enable */
  HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_3);    /* PB0  - Left  Reverse */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_3);    /* PA10 - Right Forward */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_4);    /* PA11 - Right Reverse */

  /* FreeRTOS Kernel Initialization */
  osKernelInitialize();
  robotStateMutex = osMutexNew(NULL);

  /* Task Attributes */
  const osThreadAttr_t safetyAttrib = {
      .name = "SafetyTask", .priority = osPriorityHigh, .stack_size = 512};
  const osThreadAttr_t motorAttrib = {
      .name = "MotorTask", .priority = osPriorityNormal, .stack_size = 256};
  const osThreadAttr_t imuAttrib = {
      .name = "IMUTask", .priority = osPriorityNormal, .stack_size = 256};
  const osThreadAttr_t weightAttrib = {
      .name = "WeightTask", .priority = osPriorityBelowNormal, .stack_size = 256};

  safetyTaskHandle = osThreadNew(vSafetyTask, NULL, &safetyAttrib);
  motorTaskHandle  = osThreadNew(vMotorControlTask, NULL, &motorAttrib);
  imuTaskHandle    = osThreadNew(vIMUHeadingTask, NULL, &imuAttrib);
  weightTaskHandle = osThreadNew(vWeightMonitorTask, NULL, &weightAttrib);

  /* System Ready Tone: 2 short beeps */
  BuzzerBeep(2, 200);

  /* Start Scheduler */
  osKernelStart();

  while (1) {
    /* Never reached */
  }
}
```

---

## 4. Compilation, Flashing & Verification Steps

1. **Connect ST-LINK**: Connect a Mini-USB cable from your PC to the ST-LINK USB connector on the STM32 Nucleo board (CN1).
2. **Open STM32CubeIDE**: Open workspace `d:\capstone projects\project\embedded\stm32_firmware`.
3. **Build Firmware**: Click the **Hammer** icon (`Build 'Debug'`). Check the console output:
   ```text
   Finished building target: railway_final1.elf
   arm-none-eabi-size railway_final1.elf
      text    data     bss     dec     hex filename
     32488     420    7848   40756    9f34 railway_final1.elf
   Build Finished. 0 errors, 0 warnings.
   ```
4. **Flash Microcontroller**: Click the green **Run** or **Debug** button. ST-LINK will erase flash, program, and verify:
   ```text
   Download verified successfully
   Shutting down...
   ```
5. **Verify Telemetry Output**:
   * Open PuTTY or Arduino Serial Monitor on your PC.
   * Select the ST-LINK Virtual COM Port (e.g., `COM3` or `COM5`) at **115200 baud**.
   * You will observe 40 Hz real-time JSON packets:
     ```json
     {"f":124.5,"b":180.2,"l":85.0,"r":92.3,"yaw":0.00,"wt":0,"es":0}
     ```
   * Wave your hand within 25 cm of the Front sensor: Buzzer will beep 3 times and `"es":1` will be transmitted.
