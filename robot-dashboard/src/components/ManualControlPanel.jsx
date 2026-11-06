import React, { useState } from 'react';

export default function ManualControlPanel({ state, telemetry, triggerEStop, resumeFromEStop }) {
  const [mode, setMode] = useState('AUTONOMOUS');
  const [throttle, setThrottle] = useState(50);
  const [lastAction, setLastAction] = useState(null);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);

  const isOverrideActive = mode === 'MANUAL';
  const speed = (telemetry.speedMps ?? 0).toFixed(2);

  const handleCommand = (dir) => {
    setLastAction(`CMD: ${dir} @ ${throttle}% PWM`);
    setTimeout(() => setLastAction(null), 1500);
  };

  const engageManual = () => {
    if (!safetyConfirmed) return;
    setMode('MANUAL');
    setLastAction('OVERRIDE ENGAGED — Manual control active');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

      {/* Mode Header */}
      <div className="ops-card" style={{ borderColor: isOverrideActive ? 'var(--signal-amber-border)' : 'var(--outline)' }}>
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className={`pulse-dot ${isOverrideActive ? 'pulse-amber' : 'pulse-blue'}`} />
            REMOTE TELEOP & MANUAL OVERRIDE CONSOLE
          </div>
          <span className={`badge-pill ${isOverrideActive ? 'badge-amber' : 'badge-blue'}`}>
            {isOverrideActive ? 'MANUAL OVERRIDE' : 'AUTONOMOUS MODE'}
          </span>
        </div>

        <div className="ops-card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div className="type-body" style={{ maxWidth: '500px' }}>
            {isOverrideActive
              ? '⚠️ Manual override active. Robot motors respond to joystick commands. Autonomous navigation suspended.'
              : 'Robot is in autonomous navigation mode. Engage manual override only when necessary for safety corrections.'}
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {!isOverrideActive ? (
              <>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-label)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={safetyConfirmed} onChange={e => setSafetyConfirmed(e.target.checked)} />
                  Confirm safety interlock
                </label>
                <button className="btn btn-danger" disabled={!safetyConfirmed} onClick={engageManual}>
                  🕹️ Engage Manual Override
                </button>
              </>
            ) : (
              <button className="btn btn-success" onClick={() => { setMode('AUTONOMOUS'); setLastAction(null); setSafetyConfirmed(false); }}>
                ▶ Return to Autonomous
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 'var(--space-4)' }}>

        {/* Joystick & Camera Viewport */}
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">OPERATOR DRIVE CONTROLS (WASD / D-PAD)</div>
            <span className="badge-pill badge-gray">PWM: {throttle}%</span>
          </div>
          <div className="ops-card-body">

            {/* Camera view (simplified) */}
            <div style={{
              width: '100%', height: '280px', background: '#060b14',
              borderRadius: 'var(--radius-sm)', marginBottom: 'var(--space-4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid var(--outline)', position: 'relative', overflow: 'hidden',
            }}>
              <svg width="100%" height="100%" viewBox="0 0 600 280" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <linearGradient id="mcFloor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#111c30" />
                    <stop offset="100%" stopColor="#070c18" />
                  </linearGradient>
                </defs>
                <rect width="600" height="140" fill="#080e1a" />
                <rect y="140" width="600" height="140" fill="url(#mcFloor)" />
                <line x1="180" y1="0" x2="270" y2="140" stroke="#334155" strokeWidth="1" />
                <line x1="420" y1="0" x2="330" y2="140" stroke="#334155" strokeWidth="1" />
                {/* HUD Crosshair */}
                <g transform="translate(300, 150)">
                  <circle r="16" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4,2" />
                  <line x1="-24" y1="0" x2="-6" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
                  <line x1="6" y1="0" x2="24" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
                  <line x1="0" y1="-24" x2="0" y2="-6" stroke="#38bdf8" strokeWidth="1.5" />
                  <line x1="0" y1="6" x2="0" y2="24" stroke="#38bdf8" strokeWidth="1.5" />
                </g>
              </svg>

              {/* Overlay */}
              <div style={{ position: 'absolute', top: 8, left: 10, display: 'flex', gap: 10, fontSize: '0.72rem', fontFamily: "'JetBrains Mono', monospace", color: '#fff' }}>
                <span style={{ color: '#ef4444', fontWeight: 800 }}>● LIVE</span>
                <span>FRONT CAM</span>
              </div>
              {lastAction && (
                <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', background: 'rgba(0,0,0,0.85)', padding: '6px 14px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontFamily: "'JetBrains Mono', monospace", color: 'var(--signal-blue)', border: '1px solid var(--outline)' }}>
                  {lastAction}
                </div>
              )}
            </div>

            {/* D-Pad Joystick */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-8)' }}>
              <div>
                <div className="type-label" style={{ textAlign: 'center', marginBottom: 'var(--space-2)' }}>DIRECTIONAL</div>
                <div className="joystick-grid">
                  <div />
                  <button className="btn btn-tonal" onClick={() => handleCommand('FORWARD')} disabled={!isOverrideActive}>▲</button>
                  <div />
                  <button className="btn btn-tonal" onClick={() => handleCommand('LEFT')} disabled={!isOverrideActive}>◀</button>
                  <button className="btn btn-danger" onClick={triggerEStop} style={{ fontSize: '0.7rem' }}>■</button>
                  <button className="btn btn-tonal" onClick={() => handleCommand('RIGHT')} disabled={!isOverrideActive}>▶</button>
                  <div />
                  <button className="btn btn-tonal" onClick={() => handleCommand('REVERSE')} disabled={!isOverrideActive}>▼</button>
                  <div />
                </div>
              </div>

              <div style={{ width: '180px' }}>
                <div className="type-label" style={{ marginBottom: 'var(--space-2)' }}>THROTTLE (PWM %)</div>
                <input
                  type="range" min="10" max="100" value={throttle}
                  onChange={e => setThrottle(Number(e.target.value))}
                  disabled={!isOverrideActive}
                  style={{ width: '100%', accentColor: 'var(--signal-blue)' }}
                />
                <div className="font-mono" style={{ textAlign: 'center', fontSize: '1.4rem', fontWeight: 800, color: 'var(--signal-blue)', marginTop: 'var(--space-2)' }}>
                  {throttle}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Telemetry Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">LIVE DRIVE TELEMETRY</div>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                { label: 'CURRENT SPEED', value: `${speed} m/s`, color: 'var(--signal-blue)' },
                { label: 'FRONT CLEARANCE', value: `${Math.round(telemetry.frontDist ?? 180)} cm`, color: (telemetry.frontDist ?? 180) < 30 ? 'var(--signal-red)' : 'var(--signal-green)' },
                { label: 'LEFT LATERAL', value: `${Math.round(telemetry.leftDist ?? 120)} cm`, color: 'var(--text-body)' },
                { label: 'RIGHT LATERAL', value: `${Math.round(telemetry.rightDist ?? 145)} cm`, color: 'var(--text-body)' },
                { label: 'YAW HEADING', value: `${(telemetry.yawAngle ?? 0).toFixed(1)}°`, color: 'var(--signal-blue)' },
                { label: 'BATTERY', value: `${telemetry.batteryPercent ?? 85}%`, color: (telemetry.batteryPercent ?? 85) > 30 ? '#4ade80' : '#f87171' },
              ].map(r => (
                <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                  <span style={{ color: 'var(--text-label)' }}>{r.label}</span>
                  <strong className="font-mono" style={{ color: r.color }}>{r.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">SAFETY PROTOCOL</div>
            </div>
            <div className="ops-card-body" style={{ fontSize: '0.78rem', color: 'var(--text-body)', lineHeight: 1.7 }}>
              <p>• Manual override isolates autonomous nav stack.</p>
              <p>• Ultrasonic E-Stop at &lt;25cm remains active.</p>
              <p>• Max manual speed capped at throttle % of 0.8 m/s.</p>
              <p>• Release override to resume A* route planning.</p>
            </div>
          </div>

          {state === 'ESTOP' && (
            <button className="btn btn-success" onClick={resumeFromEStop} style={{ width: '100%' }}>
              ▶ Clear E-Stop & Resume
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
