import React from 'react';

/* ---- Circular Donut Gauge for Battery / Key Metrics ---- */
function DonutGauge({ percent, color, size = 58, stroke = 6 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circ - (clamped / 100) * circ;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke}
      />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
      />
    </svg>
  );
}

/* ---- Compass Rose Widget for IMU Yaw Heading ---- */
function CompassRose({ yaw }) {
  const deg = Number(yaw) || 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
      <svg width="72" height="72" viewBox="0 0 72 72" style={{ flexShrink: 0 }}>
        <circle cx="36" cy="36" r="32" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="36" cy="36" r="24" fill="none" stroke="#CBD5E1" strokeDasharray="2 3" />
        {/* Cardinal labels */}
        <text x="36" y="12" textAnchor="middle" fill="#EC3B77" fontSize="8" fontWeight="800">N</text>
        <text x="61" y="39" textAnchor="middle" fill="#64748B" fontSize="7" fontWeight="700">E</text>
        <text x="36" y="65" textAnchor="middle" fill="#64748B" fontSize="7" fontWeight="700">S</text>
        <text x="11" y="39" textAnchor="middle" fill="#64748B" fontSize="7" fontWeight="700">W</text>
        {/* Rotating needle */}
        <g transform={`rotate(${deg} 36 36)`} style={{ transition: 'transform 0.35s ease' }}>
          <polygon points="36,15 40,36 36,33 32,36" fill="#EC3B77" />
          <polygon points="36,57 40,36 36,39 32,36" fill="#CBD5E1" />
          <circle cx="36" cy="36" r="3.5" fill="#FFFFFF" stroke="#7C4DFF" strokeWidth="1.5" />
        </g>
      </svg>
      <div>
        <div className="type-label">MPU-6050 YAW HEADING</div>
        <div className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#EC3B77', lineHeight: 1.15, marginTop: '2px' }}>
          {deg.toFixed(1)}°
        </div>
        <div className="type-caption" style={{ marginTop: '2px' }}>6-Axis IMU · Magnetic Datum</div>
      </div>
    </div>
  );
}

/* ---- Top-View Robot Proximity Diagram ---- */
function RobotProximityDiagram({ frontDist, leftDist, rightDist }) {
  const ringColor = (d) => (d < 30 ? '#EF4444' : d < 75 ? '#F59E0B' : '#22C55E');
  const ringScale = (d) => Math.max(0.3, Math.min(1, d / 200));

  return (
    <div style={{
      background: '#F8FAFC',
      border: '1px solid var(--outline)',
      borderRadius: '10px',
      padding: '12px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div className="type-label" style={{ marginBottom: '6px' }}>
        TOP-VIEW PROXIMITY FIELD
      </div>
      <svg width="200" height="150" viewBox="0 0 200 150">
        {/* Front arc */}
        <path
          d={`M ${100 - 38 * ringScale(frontDist)} ${52 - 32 * ringScale(frontDist)} Q 100 ${28 - 22 * ringScale(frontDist)} ${100 + 38 * ringScale(frontDist)} ${52 - 32 * ringScale(frontDist)}`}
          fill="none"
          stroke={ringColor(frontDist)}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text x="100" y="14" textAnchor="middle" fill={ringColor(frontDist)} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          F: {Math.round(frontDist)}cm
        </text>

        {/* Left arc */}
        <path
          d={`M ${64 - 32 * ringScale(leftDist)} ${58} Q ${46 - 26 * ringScale(leftDist)} 80 ${64 - 32 * ringScale(leftDist)} 102`}
          fill="none"
          stroke={ringColor(leftDist)}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text x="26" y="84" textAnchor="middle" fill={ringColor(leftDist)} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          L:{Math.round(leftDist)}
        </text>

        {/* Right arc */}
        <path
          d={`M ${136 + 32 * ringScale(rightDist)} ${58} Q ${154 + 26 * ringScale(rightDist)} 80 ${136 + 32 * ringScale(rightDist)} 102`}
          fill="none"
          stroke={ringColor(rightDist)}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text x="174" y="84" textAnchor="middle" fill={ringColor(rightDist)} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          R:{Math.round(rightDist)}
        </text>

        {/* Robot chassis */}
        <rect x="74" y="52" width="52" height="58" rx="8" fill="#2B3445" stroke="#EC3B77" strokeWidth="1.8" />
        {/* Wheels */}
        <rect x="68" y="60" width="6" height="16" rx="2" fill="#64748B" />
        <rect x="126" y="60" width="6" height="16" rx="2" fill="#64748B" />
        <rect x="68" y="86" width="6" height="16" rx="2" fill="#64748B" />
        <rect x="126" y="86" width="6" height="16" rx="2" fill="#64748B" />
        {/* Direction indicator */}
        <polygon points="100,58 106,68 94,68" fill="#EC3B77" />
        <text x="100" y="85" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          RB-01
        </text>
        <text x="100" y="132" textAnchor="middle" fill="#64748B" fontSize="8.5" fontWeight="600">
          Critical Halt Threshold: &lt; 30 cm
        </text>
      </svg>
    </div>
  );
}

function StatCard({ label, value, unit, status, statusText, accent, icon, children }) {
  const badgeClass =
    status === 'green' ? 'badge-green' :
    status === 'amber' ? 'badge-amber' :
    status === 'red' ? 'badge-red' : 'badge-gray';

  return (
    <div className="metric-card" style={{ '--metric-accent': accent, padding: '14px 16px' }}>
      <div className="metric-icon">{icon}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span className="metric-label">{label}</span>
        <span className={`badge-pill ${badgeClass}`}>{statusText}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div className="telem-value">
          {value}
          <span className="telem-unit">{unit}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function TelemetryPanel({ telemetry }) {
  const frontDist = telemetry.frontDist ?? telemetry.ultrasonicFront ?? 180;
  const leftDist = telemetry.leftDist ?? telemetry.ultrasonicLeft ?? 120;
  const rightDist = telemetry.rightDist ?? telemetry.ultrasonicRight ?? 145;
  const heading = telemetry.yawAngle ?? telemetry.headingDeg ?? 0;
  const batteryPct = telemetry.batteryPercent ?? 85;
  const batteryVolt = telemetry.batteryVoltage ?? 12.4;
  const temp = (telemetry.temperature ?? 38).toFixed(1);
  const weight = (telemetry.luggageWeight ?? telemetry.luggageWeightKg ?? 0).toFixed(1);
  const pwmPct = Math.min(100, Math.round(((telemetry.speedMps ?? 0) / 0.8) * 100));

  const battColor = batteryPct > 50 ? '#6BA878' : batteryPct > 25 ? '#D49E48' : '#C95B5B';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

      {/* Sensor Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
        <StatCard
          label="BATTERY SOC"
          value={batteryPct}
          unit="%"
          status={batteryPct > 30 ? 'green' : 'red'}
          statusText={batteryPct > 30 ? 'HEALTHY' : 'LOW'}
          accent={battColor}
          icon="🔋"
        >
          <DonutGauge percent={batteryPct} color={battColor} />
        </StatCard>

        <StatCard
          label="PACK VOLTAGE"
          value={batteryVolt}
          unit="V (3S Li-ion)"
          status={batteryVolt > 11.1 ? 'green' : 'amber'}
          statusText={batteryVolt > 11.1 ? 'NOMINAL' : 'DISCHARGE'}
          accent="#D49E48"
          icon="⚡"
        />

        <StatCard
          label="STM32 CORE TEMP"
          value={temp}
          unit="°C"
          status={Number(temp) < 65 ? 'green' : 'amber'}
          statusText={Number(temp) < 65 ? 'NORMAL' : 'ELEVATED'}
          accent="#D4944A"
          icon="🌡️"
        />

        <StatCard
          label="LUGGAGE LOAD CELL"
          value={weight}
          unit="kg"
          status={Number(weight) < 35 ? 'green' : 'red'}
          statusText={Number(weight) < 35 ? 'SAFE LOAD' : 'OVERLOAD'}
          accent="#5E9E8B"
          icon="⚖️"
        />
      </div>

      {/* Ultrasonic Array + Top-View Diagram */}
      <div className="ops-card card-accent-green">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="pulse-dot pulse-green" />
            ULTRASONIC DISTANCE ARRAY (HC-SR04 × 3)
          </div>
          <span className="badge-pill badge-green">50 Hz ACTIVE SCAN</span>
        </div>

        <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '18px', alignItems: 'center' }}>
          {/* Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { name: 'FRONT SENSOR (CRITICAL INTERLOCK)', dist: frontDist, critical: true },
              { name: 'LEFT LATERAL SENSOR', dist: leftDist, critical: false },
              { name: 'RIGHT LATERAL SENSOR', dist: rightDist, critical: false },
            ].map((s) => {
              const isDanger = s.dist < 30;
              const isWarn = s.dist >= 30 && s.dist < 75;
              const barBg = isDanger
                ? 'linear-gradient(90deg, #9C3E3E, #C95B5B)'
                : isWarn
                  ? 'linear-gradient(90deg, #B57630, #D49E48)'
                  : s.critical
                    ? 'linear-gradient(90deg, #4E855B, #6BA878)'
                    : 'linear-gradient(90deg, #4A7D6E, #5E9E8B)';

              return (
                <div key={s.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, marginBottom: '6px' }}>
                    <span style={{ color: '#334155' }}>{s.name}</span>
                    <span className="font-mono" style={{ color: isDanger ? '#DC2626' : isWarn ? '#D97706' : '#16A34A' }}>
                      {Math.round(s.dist)} cm {s.critical ? (isDanger ? '[HALT]' : '[CLEAR]') : ''}
                    </span>
                  </div>
                  <div className="sensor-bar-track">
                    <div
                      className="sensor-bar-fill"
                      style={{
                        width: `${Math.min(100, (s.dist / 200) * 100)}%`,
                        background: barBg,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Top-view robot proximity diagram */}
          <RobotProximityDiagram frontDist={frontDist} leftDist={leftDist} rightDist={rightDist} />
        </div>
      </div>

      {/* IMU Compass + Dual L298N Motor PWM */}
      <div className="ops-card card-accent-orange">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="pulse-dot pulse-blue" />
            ATTITUDE &amp; DUAL L298N DRIVE STAGE
          </div>
          <span className="badge-pill badge-orange">CLOSED-LOOP PID</span>
        </div>

        <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'center' }}>
          <div style={{
            padding: '12px',
            background: 'rgba(255,255,255,0.025)',
            border: '1px solid var(--outline)',
            borderRadius: '8px',
          }}>
            <CompassRose yaw={heading} />
          </div>

          <div style={{
            padding: '14px',
            background: '#F8FAFC',
            border: '1px solid var(--outline)',
            borderRadius: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            <div className="type-label">MOTOR PWM OUTPUT (L298N)</div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px' }}>
                <span style={{ color: '#334155', fontWeight: 600 }}>▲ LEFT CHANNEL</span>
                <span className="font-mono" style={{ color: '#16A34A', fontWeight: 700 }}>{pwmPct}% PWM</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill progress-fill-green" style={{ width: `${pwmPct}%` }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px' }}>
                <span style={{ color: '#334155', fontWeight: 600 }}>▲ RIGHT CHANNEL</span>
                <span className="font-mono" style={{ color: '#EC3B77', fontWeight: 700 }}>{pwmPct}% PWM</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill progress-fill-blue" style={{ width: `${pwmPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
