import React, { useState } from 'react';

export default function CalibrationPanel({ bleBeacons }) {
  const [activeTab, setActiveTab] = useState('ble');
  const [bleThreshold, setBleThreshold] = useState(-70);
  const [calibrating, setCalibrating] = useState(false);
  const [imuCalibrated, setImuCalibrated] = useState(true);
  const [camCalibrated, setCamCalibrated] = useState(true);

  const handleBLECalibrate = () => {
    setCalibrating(true);
    setTimeout(() => setCalibrating(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

      {/* Header */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="pulse-dot pulse-blue" />
            SENSOR CALIBRATION & CONFIGURATION (TECHNICIAN)
          </div>
          <span className="badge-pill badge-indigo">TECH ACCESS</span>
        </div>
        <div className="ops-card-body" style={{ display: 'flex', gap: 'var(--space-2)' }}>
          {[
            { id: 'ble', label: '📡 BLE Beacons' },
            { id: 'imu', label: '🧭 IMU / Gyroscope' },
            { id: 'camera', label: '📷 Camera / AprilTag' },
            { id: 'ultrasonic', label: '📏 Ultrasonic Sensors' },
          ].map(t => (
            <button key={t.id} className={`nav-tab ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* BLE Beacon Calibration */}
      {activeTab === 'ble' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">LIVE BLE RSSI SIGNAL MONITOR</div>
              <span className="badge-pill badge-green">{bleBeacons.length} ANCHORS</span>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {bleBeacons.map(b => {
                const pct = Math.min(100, Math.max(10, ((b.filteredRssi + 95) / 55) * 100));
                const aboveThreshold = b.filteredRssi > bleThreshold;
                return (
                  <div key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                      <span style={{ fontWeight: 700, color: 'var(--text-title)' }}>{b.label}</span>
                      <span className="font-mono" style={{ color: aboveThreshold ? '#16A34A' : '#DC2626' }}>
                        {b.filteredRssi} dBm {aboveThreshold ? '✓' : '✗'}
                      </span>
                    </div>
                    <div className="gauge-bar">
                      <div style={{ width: `${pct}%`, background: aboveThreshold ? '#22C55E' : '#EF4444' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-caption)' }}>
                      <span>Raw: {b.rssi} dBm</span>
                      <span>Kalman: {b.filteredRssi} dBm</span>
                      <span>Dist: ~{b.distance}m</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">CALIBRATION CONTROLS</div>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div>
                <div className="type-label" style={{ marginBottom: 'var(--space-2)' }}>RSSI DETECTION THRESHOLD</div>
                <input type="range" min="-90" max="-40" value={bleThreshold} onChange={e => setBleThreshold(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--signal-blue)' }} />
                <div className="font-mono" style={{ textAlign: 'center', fontSize: '1.2rem', fontWeight: 800, color: 'var(--signal-blue)', marginTop: 'var(--space-1)' }}>
                  {bleThreshold} dBm
                </div>
                <div className="type-caption" style={{ textAlign: 'center', marginTop: 'var(--space-1)' }}>
                  Beacons below this RSSI will be excluded from trilateration
                </div>
              </div>

              <div>
                <div className="type-label" style={{ marginBottom: 'var(--space-2)' }}>KALMAN FILTER PARAMETERS</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  <div className="metric-card">
                    <div className="metric-label">PROCESS NOISE Q</div>
                    <div className="metric-value font-mono" style={{ color: 'var(--signal-blue)', fontSize: '1.1rem' }}>0.5 dBm²</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">MEASUREMENT NOISE R</div>
                    <div className="metric-value font-mono" style={{ color: 'var(--signal-blue)', fontSize: '1.1rem' }}>5.0 dBm²</div>
                  </div>
                </div>
              </div>

              <button className="btn btn-filled" style={{ width: '100%' }} onClick={handleBLECalibrate} disabled={calibrating}>
                {calibrating ? '⏳ Calibrating Anchors (Scanning...)' : '📡 Auto-Calibrate BLE Anchors'}
              </button>

              <div className="type-caption" style={{ lineHeight: 1.7 }}>
                Walk the robot past each anchor point to collect RSSI samples. The system will compute optimal Kalman Q/R and path-loss exponent (n ≈ 2.5) for the venue automatically.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IMU Calibration */}
      {activeTab === 'imu' && (
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">MPU-6050 6-AXIS IMU CALIBRATION</div>
            <span className={`badge-pill ${imuCalibrated ? 'badge-green' : 'badge-amber'}`}>
              {imuCalibrated ? 'CALIBRATED' : 'NEEDS CALIBRATION'}
            </span>
          </div>
          <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            {[
              { label: 'ACCEL X OFFSET', value: '-0.02 g' },
              { label: 'ACCEL Y OFFSET', value: '+0.01 g' },
              { label: 'ACCEL Z OFFSET', value: '+0.98 g' },
              { label: 'GYRO X DRIFT', value: '-0.5 °/s' },
              { label: 'GYRO Y DRIFT', value: '+0.3 °/s' },
              { label: 'GYRO Z DRIFT', value: '-0.1 °/s' },
            ].map(o => (
              <div key={o.label} className="metric-card">
                <div className="metric-label">{o.label}</div>
                <div className="metric-value font-mono" style={{ color: 'var(--signal-blue)', fontSize: '1rem' }}>{o.value}</div>
              </div>
            ))}
            <button className="btn btn-filled" style={{ gridColumn: 'span 2' }} onClick={() => setImuCalibrated(true)}>
              🧭 Re-Calibrate IMU (Place Robot on Flat Surface)
            </button>
          </div>
        </div>
      )}

      {/* Camera Calibration */}
      {activeTab === 'camera' && (
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">SONY IMX219 CAMERA & APRILTAG CALIBRATION</div>
            <span className={`badge-pill ${camCalibrated ? 'badge-green' : 'badge-amber'}`}>
              {camCalibrated ? 'CALIBRATED' : 'PENDING'}
            </span>
          </div>
          <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            {[
              { label: 'FOCAL LENGTH', value: '3.04 mm' },
              { label: 'FOV', value: '120° Wide' },
              { label: 'DISTORTION COEFF', value: 'k₁=-0.31, k₂=0.08' },
              { label: 'TAG FAMILY', value: 'Tag36h11' },
              { label: 'DETECTED TAGS', value: '4 active' },
              { label: 'POSE ERROR', value: '±3.2° yaw' },
            ].map(o => (
              <div key={o.label} className="metric-card">
                <div className="metric-label">{o.label}</div>
                <div className="metric-value font-mono" style={{ color: 'var(--text-headline)', fontSize: '0.95rem' }}>{o.value}</div>
              </div>
            ))}
            <button className="btn btn-filled" style={{ gridColumn: 'span 2' }} onClick={() => setCamCalibrated(true)}>
              📷 Capture Checkerboard & Re-Calibrate Intrinsics
            </button>
          </div>
        </div>
      )}

      {/* Ultrasonic Calibration */}
      {activeTab === 'ultrasonic' && (
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">HC-SR04 ULTRASONIC SENSOR ARRAY CALIBRATION</div>
            <span className="badge-pill badge-green">3 SENSORS ONLINE</span>
          </div>
          <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
            {[
              { label: 'FRONT (INTERLOCK)', range: '2–400 cm', offset: '+0.5 cm', freq: '50 Hz' },
              { label: 'LEFT LATERAL', range: '2–400 cm', offset: '-0.2 cm', freq: '25 Hz' },
              { label: 'RIGHT LATERAL', range: '2–400 cm', offset: '+0.3 cm', freq: '25 Hz' },
            ].map(s => (
              <div key={s.label} className="metric-card">
                <div className="metric-label">{s.label}</div>
                <div className="metric-value font-mono" style={{ color: 'var(--signal-blue)', fontSize: '0.9rem' }}>Range: {s.range}</div>
                <div className="metric-sub">Offset: {s.offset} · Scan: {s.freq}</div>
              </div>
            ))}
            <button className="btn btn-filled" style={{ gridColumn: 'span 3' }}>
              📏 Run Distance Calibration (Place Known Object at 100cm)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
