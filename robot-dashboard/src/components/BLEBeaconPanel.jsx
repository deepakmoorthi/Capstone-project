import React from 'react';

export default function BLEBeaconPanel({ bleBeacons }) {
  return (
    <div className="ops-card">
      <div className="ops-card-header">
        <div className="ops-card-title">
          <span className="status-indicator pulse-cyan" />
          BLE IBEACON LOCALIZATION ANCHORS (ESP32 NODES)
        </div>
        <span className="badge-pill badge-green">3 ANCHORS ONLINE (2.4 GHz)</span>
      </div>

      <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {bleBeacons.map(beacon => {
          const isStrong = beacon.filteredRssi > -65;
          const isModerate = beacon.filteredRssi > -75;
          const statusClass = isStrong ? 'badge-green' : isModerate ? 'badge-amber' : 'badge-red';

          // RSSI strength percentage (approx -90dBm to -40dBm)
          const pct = Math.min(100, Math.max(10, ((beacon.filteredRssi + 95) / 55) * 100));

          return (
            <div
              key={beacon.id}
              style={{
                padding: '14px 16px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                    {beacon.label}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontFamily: "'JetBrains Mono', monospace", marginTop: '2px' }}>
                    UUID: {beacon.uuid} · Zone: {beacon.zone}
                  </div>
                </div>
                <span className={`badge-pill ${statusClass}`}>
                  {isStrong ? 'EXCELLENT LINK' : isModerate ? 'STABLE' : 'WEAK SIGNAL'}
                </span>
              </div>

              {/* RSSI Signal Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#94a3b8', marginBottom: '4px' }}>
                  <span>RF Link Margin</span>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{beacon.filteredRssi} dBm</span>
                </div>
                <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: isStrong ? '#22c55e' : isModerate ? '#eab308' : '#ef4444',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
              </div>

              {/* Telemetry numbers */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(0, 0, 0, 0.3)', border: '1px solid var(--border-subtle)', borderRadius: '6px', padding: '10px' }}>
                <div>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8', fontWeight: 600 }}>RAW RSSI</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f8fafc', fontFamily: "'JetBrains Mono', monospace" }}>
                    {beacon.rssi} dBm
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8', fontWeight: 600 }}>KALMAN FILTERED</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#38bdf8', fontFamily: "'JetBrains Mono', monospace" }}>
                    {beacon.filteredRssi} dBm
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8', fontWeight: 600 }}>ESTIMATED DISTANCE</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#4ade80', fontFamily: "'JetBrains Mono', monospace" }}>
                    ~{beacon.distance} m
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
