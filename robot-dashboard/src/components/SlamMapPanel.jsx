import React, { useState, useEffect } from 'react';

/**
 * Indoor SLAM-Lite (Simultaneous Localization and Mapping) Panel
 * Renders a 24x24 2D Occupancy Grid built from 4x HC-SR04 ultrasonics + MPU-6050 yaw + AprilTag anchors.
 */
const GRID_SIZE = 24;

export default function SlamMapPanel({ telemetry, position, state }) {
  // 0 = unknown, 1 = free, 2 = obstacle
  const [grid, setGrid] = useState(() => {
    const g = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    g[12][12] = 1;
    return g;
  });

  // Map StationMap position (80..680, 200..440) into 24x24 grid
  const rx = Math.max(1, Math.min(GRID_SIZE - 2, Math.round(((position?.x || 80) / 760) * GRID_SIZE)));
  const ry = Math.max(1, Math.min(GRID_SIZE - 2, Math.round(((position?.y || 380) / 480) * GRID_SIZE)));
  const yawRad = ((telemetry?.yawAngle || 0) * Math.PI) / 180;

  useEffect(() => {
    setGrid(prev => {
      const next = prev.map(row => [...row]);
      const castRay = (angle, distCm) => {
        const steps = Math.min(7, Math.max(1, Math.floor((distCm || 120) / 45)));
        for (let s = 0; s < steps; s++) {
          const gx = Math.round(rx + Math.cos(angle) * s);
          const gy = Math.round(ry + Math.sin(angle) * s);
          if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
            next[gy][gx] = 1;
          }
        }
        if (distCm < 240) {
          const ox = Math.round(rx + Math.cos(angle) * steps);
          const oy = Math.round(ry + Math.sin(angle) * steps);
          if (ox >= 0 && ox < GRID_SIZE && oy >= 0 && oy < GRID_SIZE) {
            next[oy][ox] = 2;
          }
        }
      };

      castRay(yawRad, telemetry?.frontDist ?? 180);
      castRay(yawRad - Math.PI / 2, telemetry?.leftDist ?? 120);
      castRay(yawRad + Math.PI / 2, telemetry?.rightDist ?? 145);
      castRay(yawRad + Math.PI, 160);
      next[ry][rx] = 1;
      return next;
    });
  }, [rx, ry, yawRad, telemetry?.frontDist, telemetry?.leftDist, telemetry?.rightDist]);

  const resetMap = () => {
    const g = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    g[ry][rx] = 1;
    setGrid(g);
  };

  let freeCount = 0;
  let obsCount = 0;
  grid.forEach(r => r.forEach(c => { if (c === 1) freeCount++; if (c === 2) obsCount++; }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="ops-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E2532' }}>
            Indoor SLAM-Lite — 2D Occupancy Grid Mapping
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
            Real-time 24×24 grid (50 cm/cell) fused from 4× HC-SR04 Ultrasonics, MPU-6050 IMU & AprilTag Anchors
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span className="badge-pill badge-teal">EXPLORED: {freeCount} CELLS</span>
          <span className="badge-pill badge-pink">WALLS: {obsCount} CELLS</span>
          <button onClick={resetMap} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.74rem' }}>
            ↺ Reset Grid
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '16px' }}>
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">LIVE OCCUPANCY GRID (24×24 · 12m × 12m)</div>
            <div style={{ display: 'flex', gap: '10px', fontSize: '0.7rem', color: '#64748B' }}>
              <span>⬜ Unknown</span>
              <span style={{ color: '#10B981', fontWeight: 700 }}>🟩 Free</span>
              <span style={{ color: '#EF4444', fontWeight: 700 }}>🟥 Obstacle</span>
              <span style={{ color: '#EC3B77', fontWeight: 700 }}>🤖 Robot</span>
            </div>
          </div>
          <div className="ops-card-body" style={{ display: 'flex', justifyContent: 'center', background: '#0F172A', borderRadius: '0 0 12px 12px' }}>
            <svg width="420" height="420" viewBox={`0 0 ${GRID_SIZE * 18} ${GRID_SIZE * 18}`}>
              {grid.map((row, y) =>
                row.map((cell, x) => {
                  const fill = cell === 2 ? '#EF4444' : cell === 1 ? '#10B981' : '#1E293B';
                  const opacity = cell === 0 ? 0.6 : cell === 1 ? 0.35 : 0.9;
                  return (
                    <rect
                      key={`${x}-${y}`}
                      x={x * 18 + 1}
                      y={y * 18 + 1}
                      width="16"
                      height="16"
                      rx="2"
                      fill={fill}
                      fillOpacity={opacity}
                    />
                  );
                })
              )}
              {/* Robot pose marker */}
              <g transform={`translate(${rx * 18 + 9}, ${ry * 18 + 9}) rotate(${telemetry?.yawAngle || 0})`}>
                <circle r="8" fill="#EC3B77" stroke="#FFFFFF" strokeWidth="2" />
                <polygon points="12,0 4,-4 4,4" fill="#FACC15" />
              </g>
            </svg>
          </div>
        </div>

        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">SLAM-LITE SENSOR FUSION STATE</div>
            <span className="badge-pill badge-indigo">{state}</span>
          </div>
          <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem' }}>
            <div style={{ padding: '12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid var(--outline)' }}>
              <div className="type-label">ESTIMATED GRID POSE</div>
              <div className="font-mono" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#EC3B77', marginTop: '4px' }}>
                X: {rx} · Y: {ry} · θ: {Number(telemetry?.yawAngle || 0).toFixed(1)}°
              </div>
            </div>
            <div style={{ padding: '12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid var(--outline)' }}>
              <div className="type-label">MCU MEMORY FOOTPRINT</div>
              <div className="font-mono" style={{ fontSize: '1rem', fontWeight: 700, color: '#0D9488', marginTop: '4px' }}>
                576 Bytes (uint8_t slamGrid[24][24])
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
                Fits comfortably inside ESP32-S3 SRAM alongside NimBLE & A* planner.
              </div>
            </div>
            <div style={{ padding: '12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid var(--outline)' }}>
              <div className="type-label">LOOP CLOSURE / CORRECTION</div>
              <div style={{ fontSize: '0.76rem', color: '#334155', marginTop: '4px', lineHeight: 1.5 }}>
                AprilTag markers (#101, #104, #105) detected by the phone camera reset accumulated wheel-odometry drift automatically.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
