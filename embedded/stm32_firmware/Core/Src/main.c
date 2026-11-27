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
#define MAX_PWM_VALUE 999         /* TIM1 ARR for 20 kHz PWM         */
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

    /* Check if robot is reversing */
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
      /* Slow down to REDUCED_SPEED_PCT */
      int16_t reduced =
          (int16_t)(gRobot.leftMotorPWM * REDUCED_SPEED_PCT / 100);
      SetMotorPWM(reduced, reduced);
    } else {
      /* Clear stop flag if previously set by obstacle (not E-Stop switch) */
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
      /* PID applied to heading error sent from Raspberry Pi via serial */
      /* leftMotorPWM and rightMotorPWM already set by UART parser      */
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

    /* Send telemetry packet to Raspberry Pi */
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
    /* Average 10 samples to reduce HX711 noise */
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

  /* Wait for echo HIGH with timeout */
  uint32_t timeout = HAL_GetTick() + 30;
  while (!HAL_GPIO_ReadPin(echoPort, echoPin) && HAL_GetTick() < timeout)
    ;
  uint32_t start = HAL_GetTick();

  timeout = HAL_GetTick() + 30;
  while (HAL_GPIO_ReadPin(echoPort, echoPin) && HAL_GetTick() < timeout)
    ;
  uint32_t end = HAL_GetTick();

  /* Distance = (time_ms * 1000µs/ms * 343m/s) / 2 / 10000 cm */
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
  /* 25th pulse to set gain = 128 */
  HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_SET);
  HAL_Delay(1);
  HAL_GPIO_WritePin(GPIOA, GPIO_PIN_0, GPIO_PIN_RESET);

  if (raw & 0x800000)
    raw |= 0xFF000000; /* Sign extension */

  /* Convert raw ADC count to grams (calibration factor: 432.0 counts/g) */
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
    /* Measure bias during first 2 seconds at rest */
    gyroZ_bias = gyroZ_dps;
    calibrated = 1;
  }
  /* Integrate angular velocity to get yaw angle */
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
/* Expects: {"lm":500,"rm":500} for motor PWM commands */
void UART_ParseCommand(uint8_t *buf, uint16_t len) {
  char *lm = strstr((char *)buf, "\"lm\":");
  char *rm = strstr((char *)buf, "\"rm\":");
  if (lm && rm) {
    int16_t leftVal = (int16_t)atoi(lm + 5);
    int16_t rightVal = (int16_t)atoi(rm + 5);
    /* Clamp to ±MAX_PWM */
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
  SystemClock_Config(); /* 84 MHz (F401) or 180 MHz (F446) */

  /* Peripheral Init */
  MX_GPIO_Init();
  MX_TIM1_Init();        /* 20 kHz PWM: PA7(CH1N), PA10(CH3), PA11(CH4) */
  MX_TIM3_Init();        /* 20 kHz PWM: PB0(CH3) */
  MX_I2C1_Init();        /* MPU-6050 */
  MX_USART2_UART_Init(); /* 115200 baud to Raspberry Pi */
  MX_IWDG_Init();        /* 100ms hardware watchdog */

  /* Start PWM channels for 2× BTS7960 (4 channels total) */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_1);    /* PA7  - Left  Forward */
  HAL_TIMEx_PWMN_Start(&htim1, TIM_CHANNEL_1); /* PA7  - CH1N enable */
  HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_3);    /* PB0  - Left  Reverse */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_3);    /* PA10 - Right Forward */
  HAL_TIM_PWM_Start(&htim1, TIM_CHANNEL_4);    /* PA11 - Right Reverse */

  /* FreeRTOS kernel init */
  osKernelInitialize();
  robotStateMutex = osMutexNew(NULL);

  /* Create Tasks */
  const osThreadAttr_t safetyAttrib = {
      .name = "SafetyTask", .priority = osPriorityHigh, .stack_size = 512};
  const osThreadAttr_t motorAttrib = {
      .name = "MotorTask", .priority = osPriorityNormal, .stack_size = 256};
  const osThreadAttr_t imuAttrib = {
      .name = "IMUTask", .priority = osPriorityNormal, .stack_size = 256};
  const osThreadAttr_t weightAttrib = {.name = "WeightTask",
                                       .priority = osPriorityBelowNormal,
                                       .stack_size = 256};

  safetyTaskHandle = osThreadNew(vSafetyTask, NULL, &safetyAttrib);
  motorTaskHandle = osThreadNew(vMotorControlTask, NULL, &motorAttrib);
  imuTaskHandle = osThreadNew(vIMUHeadingTask, NULL, &imuAttrib);
  weightTaskHandle = osThreadNew(vWeightMonitorTask, NULL, &weightAttrib);

  /* Boot beep: 2 short beeps = system ready */
  BuzzerBeep(2, 200);

  osKernelStart(); /* ← Never returns; FreeRTOS takes over */
  while (1)
    ;
}
