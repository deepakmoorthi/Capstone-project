import React from 'react';

function StatCard({ label, value, unit, status, statusText, icon }) {
  const badgeClass = status === 'green' ? 'badge-green' : status === 'amber' ? 'badge-amber' : status === 'red' ? 'badge-red' : 'badge-gray';
  return (
    <div style={{
      background: 'rgba(15, 23, 42, 0.75)',
      border: '1px solid var(--border-subtle)',
      borderRadius: '10px',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {label}
        </span>
        <span className={`badge-pill ${badgeClass}`}>{statusText}</span>
      </div>
      <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f8fafc', fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>
        {value} <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{unit}</span>
      </div>
    </div>
  );
}

export default function TelemetryPanel({ telemetry }) {
  const frontDist = telemetry.frontDist ?? telemetry.ultrasonicFront ?? 180;
  const leftDist = telemetry.leftDist ?? telemetry.ultrasonicLeft ?? 120;
  const rightDist = telemetry.rightDist ?? telemetry.ultrasonicRight ?? 145;
  const heading = (telemetry.yawAngle ?? telemetry.headingDeg ?? 0).toFixed(1);
  const batteryPct = telemetry.batteryPercent ?? 85;
  const batteryVolt = telemetry.batteryVoltage ?? 12.4;
  const temp = (telemetry.temperature ?? 38).toFixed(1);
  const weight = (telemetry.luggageWeight ?? telemetry.luggageWeightKg ?? 0).toFixed(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Sensor Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
        <StatCard
          label="BATTERY STATE OF CHARGE"
          value={batteryPct}
          unit="%"
          status={batteryPct > 30 ? 'green' : 'red'}
          statusText={batteryPct > 30 ? 'HEALTHY' : 'LOW'}
          icon="🔋"
        />
        <StatCard
          label="PACK VOLTAGE"
          value={batteryVolt}
          unit="V (3S Li-ion)"
          status={batteryVolt > 11.1 ? 'green' : 'amber'}
          statusText={batteryVolt > 11.1 ? 'NOMINAL' : 'DISCHARGE'}
          icon="⚡"
        />
        <StatCard
          label="STM32 CORE TEMP"
          value={temp}
          unit="°C"
          status={temp < 65 ? 'green' : 'amber'}
          statusText={temp < 65 ? 'NORMAL' : 'ELEVATED'}
          icon="🌡️"
        />
        <StatCard
          label="LUGGAGE LOAD CELL"
          value={weight}
          unit="kg"
          status={weight < 35 ? 'green' : 'red'}
          statusText={weight < 35 ? 'SAFE LOAD' : 'OVERLOAD'}
          icon="⚖️"
        />
      </div>

      {/* Hardware Obstacle Sensors & Motor Drivers */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="status-indicator pulse-green" />
            ULTRASONIC DISTANCE MEASUREMENT ARRAY (HC-SR04 × 3)
          </div>
          <span className="badge-pill badge-green">50 Hz ACTIVE SCAN</span>
        </div>

        <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          
          {/* Ultrasound Distance Meters */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            
            {/* Front Sensor */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '6px' }}>
                <span style={{ color: '#cbd5e1' }}>FRONT SENSOR (CRITICAL INTERLOCK):</span>
                <span style={{ color: frontDist < 30 ? '#ef4444' : '#4ade80', fontFamily: "'JetBrains Mono', monospace" }}>
                  {Math.round(frontDist)} cm {frontDist < 30 ? '[HALT TRIGGERED]' : '[CLEAR]'}
                </span>
              </div>
              <div style={{ height: '10px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '5px', overflow: 'hidden' }}>
                <div style={{
                  width: `${Math.min(100, (frontDist / 200) * 100)}%`,
                  height: '100%',
                  background: frontDist < 30 ? 'linear-gradient(90deg, #dc2626, #ef4444)' : 'linear-gradient(90deg, #16a34a, #22c55e)',
                  boxShadow: frontDist < 30 ? '0 0 10px rgba(239, 68, 68, 0.6)' : 'none',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>

            {/* Left Sensor */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '6px' }}>
                <span style={{ color: '#cbd5e1' }}>LEFT LATERAL SENSOR:</span>
                <span style={{ color: '#38bdf8', fontFamily: "'JetBrains Mono', monospace" }}>
                  {Math.round(leftDist)} cm
                </span>
              </div>
              <div style={{ height: '10px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '5px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (leftDist / 200) * 100)}%`, height: '100%', background: 'linear-gradient(90deg, #0284c7, #38bdf8)', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Right Sensor */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '6px' }}>
                <span style={{ color: '#cbd5e1' }}>RIGHT LATERAL SENSOR:</span>
                <span style={{ color: '#38bdf8', fontFamily: "'JetBrains Mono', monospace" }}>
                  {Math.round(rightDist)} cm
                </span>
              </div>
              <div style={{ height: '10px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '5px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (rightDist / 200) * 100)}%`, height: '100%', background: 'linear-gradient(90deg, #0284c7, #38bdf8)', transition: 'width 0.3s ease' }} />
              </div>
            </div>

          </div>

          {/* MPU-6050 & Dual L298N Output */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>MPU-6050 6-AXIS IMU GYROSCOPE</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#38bdf8', fontFamily: "'JetBrains Mono', monospace", marginTop: '2px' }}>
                {heading}° <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>YAW ANGLE (MAGNETIC DATUM)</span>
              </div>
            </div>

            <div style={{ padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>MOTOR CONTROLLER (L298N DUAL H-BRIDGE)</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginTop: '8px', color: '#cbd5e1', fontFamily: "'JetBrains Mono', monospace" }}>
                <span>Left Channel: <strong style={{ color: '#4ade80' }}>{Math.round(((telemetry.speedMps ?? 0) / 0.8) * 100)}% PWM</strong></span>
                <span>Right Channel: <strong style={{ color: '#4ade80' }}>{Math.round(((telemetry.speedMps ?? 0) / 0.8) * 100)}% PWM</strong></span>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
