import React, { useState } from 'react';

export default function LuggageModule({ telemetry, state }) {
  const [latchState, setLatchState] = useState('CLOSED');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const weight = (telemetry.luggageWeight ?? 0).toFixed(1);
  const maxLoad = 30;
  const loadPct = Math.min(100, (weight / maxLoad) * 100);
  const isOverload = weight > maxLoad;

  const handleToggleLatch = () => {
    if (latchState === 'CLOSED') {
      setConfirmOpen(true);
    } else {
      setLatchState('CLOSING');
      setTimeout(() => { setLatchState('CLOSED'); setConfirmOpen(false); }, 1500);
    }
  };

  const confirmOpenLatch = () => {
    setLatchState('OPENING');
    setTimeout(() => { setLatchState('OPEN'); setConfirmOpen(false); }, 1200);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

      {/* Header */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className={`pulse-dot ${isOverload ? 'pulse-red' : 'pulse-green'}`} />
            LUGGAGE CARGO MODULE & LOAD TRAY SYSTEM
          </div>
          <span className={`badge-pill ${isOverload ? 'badge-red' : 'badge-green'}`}>
            {isOverload ? 'OVERLOAD WARNING' : 'LOAD SAFE'}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>

        {/* Cargo Status */}
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">LOAD CELL SENSOR (HX711 ADC)</div>
            <span className="badge-pill badge-blue">24-BIT</span>
          </div>
          <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

            {/* Weight Display */}
            <div style={{ textAlign: 'center' }}>
              <div className="type-label">MEASURED LUGGAGE WEIGHT</div>
              <div className="font-mono" style={{
                fontSize: '3.5rem', fontWeight: 900, lineHeight: 1,
                color: isOverload ? 'var(--signal-red)' : 'var(--signal-blue)',
                textShadow: isOverload ? '0 0 20px rgba(239,68,68,0.5)' : '0 0 20px rgba(56,189,248,0.3)',
                marginTop: 'var(--space-2)',
              }}>
                {weight} <span style={{ fontSize: '1.2rem', color: 'var(--text-label)' }}>kg</span>
              </div>
            </div>

            {/* Load Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 'var(--space-1)' }}>
                <span className="type-label">LOAD CAPACITY</span>
                <span className="font-mono" style={{ color: 'var(--text-label)' }}>{weight} / {maxLoad} kg</span>
              </div>
              <div className="progress-track">
                <div className={`progress-fill ${isOverload ? 'progress-fill-red' : 'progress-fill-green'}`} style={{ width: `${loadPct}%` }} />
              </div>
            </div>

            {/* Specs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
              {[
                { label: 'TARE WEIGHT', value: '0.8 kg', sub: 'Tray + Mount' },
                { label: 'MAX CAPACITY', value: '30 kg', sub: 'Safety Rated' },
                { label: 'RESOLUTION', value: '0.1 kg', sub: 'HX711 @ 80 SPS' },
                { label: 'BAGS DETECTED', value: state === 'NAVIGATE' ? '2 pcs' : '0 pcs', sub: 'Proximity Confirm' },
              ].map(s => (
                <div key={s.label} className="metric-card">
                  <div className="metric-label">{s.label}</div>
                  <div className="metric-value" style={{ color: 'var(--text-headline)', fontSize: '1rem' }}>{s.value}</div>
                  <div className="metric-sub">{s.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Latch Controls */}
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">CARGO BAY LATCH MECHANISM</div>
            <span className={`badge-pill ${latchState === 'OPEN' ? 'badge-amber' : 'badge-green'}`}>
              {latchState === 'OPENING' || latchState === 'CLOSING' ? '⏳ ' + latchState : latchState}
            </span>
          </div>
          <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

            {/* Visual Diagram */}
            <div style={{
              width: '100%', height: '180px', background: 'var(--surface-container-low)',
              borderRadius: 'var(--radius-sm)', border: '1px solid var(--outline)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="200" height="140" viewBox="0 0 200 140">
                <rect x="20" y="30" width="160" height="80" rx="8" fill="var(--surface-container-high)" stroke="var(--outline)" strokeWidth="1.5" />
                <text x="100" y="55" textAnchor="middle" fill="var(--text-label)" fontSize="10" fontWeight="700">LUGGAGE TRAY</text>
                <text x="100" y="75" textAnchor="middle" fill="var(--signal-blue)" fontSize="14" fontWeight="800" fontFamily="'JetBrains Mono', monospace">{weight} kg</text>
                {/* Latch indicator */}
                <rect x="75" y="110" width="50" height="14" rx="3"
                  fill={latchState === 'OPEN' ? 'var(--signal-amber-bg)' : 'var(--signal-green-bg)'}
                  stroke={latchState === 'OPEN' ? 'var(--signal-amber)' : 'var(--signal-green)'}
                  strokeWidth="1.5"
                />
                <text x="100" y="120" textAnchor="middle" fill={latchState === 'OPEN' ? '#fbbf24' : '#4ade80'} fontSize="8" fontWeight="800">
                  {latchState}
                </text>
                {/* Lock icon */}
                <text x="100" y="98" textAnchor="middle" fontSize="18">
                  {latchState === 'OPEN' ? '🔓' : '🔒'}
                </text>
              </svg>
            </div>

            {/* Safety Warning */}
            {confirmOpen && (
              <div style={{
                padding: 'var(--space-3)', background: 'var(--signal-amber-bg)',
                border: '1px solid var(--signal-amber-border)', borderRadius: 'var(--radius-sm)',
                color: '#fbbf24', fontSize: '0.8rem', fontWeight: 600,
              }}>
                ⚠️ Opening the cargo latch will release luggage retention. Please ensure the passenger has stepped aside before proceeding.
              </div>
            )}

            {/* Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {confirmOpen ? (
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-danger" style={{ flex: 1 }} onClick={confirmOpenLatch}>
                    🔓 Confirm Open Latch
                  </button>
                  <button className="btn btn-tonal" style={{ flex: 1 }} onClick={() => setConfirmOpen(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  className={`btn ${latchState === 'OPEN' ? 'btn-success' : 'btn-filled'}`}
                  style={{ width: '100%' }}
                  onClick={handleToggleLatch}
                  disabled={latchState === 'OPENING' || latchState === 'CLOSING'}
                >
                  {latchState === 'OPEN' ? '🔒 Close & Lock Latch' : '🔓 Open Cargo Latch'}
                </button>
              )}
            </div>

            {/* Safety Protocol */}
            <div style={{ fontSize: '0.75rem', color: 'var(--text-caption)', lineHeight: 1.7 }}>
              <strong>Safety Protocol:</strong>
              <br />• Servo actuator: SG90 micro servo (5V, 1.2 kg·cm torque)
              <br />• Auto-close after 30 seconds if no interaction
              <br />• Weight change &gt;2 kg during transit triggers tamper alarm
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
