import React, { useState } from 'react';

export default function CameraFeedPage({ state, telemetry, passenger, currentNode, nextNode }) {
  const [opticalFilter, setOpticalFilter] = useState('STANDARD'); // STANDARD | HIGH_CONTRAST | EDGE_DETECT | NIGHT_VISION

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* CCTV / Optical Stream Top Controls */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="status-indicator pulse-green" />
            ROBOT UNIT-01 FORWARD OPTICAL NAVIGATION STREAM (SONY IMX219)
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span className="badge-pill badge-green">LIVE RTSP :8554</span>
            <span style={{ fontSize: '0.75rem', fontFamily: "'JetBrains Mono', monospace", color: '#94a3b8' }}>
              1080p @ 30 FPS · H.264 · 4.2 Mbps
            </span>
          </div>
        </div>

        <div className="ops-card-body" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(10, 19, 36, 0.6)', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
            <strong style={{ color: '#38bdf8' }}>Camera Mount:</strong> Forward 15° Pitch · AprilTag Tag36h11 & YOLOv8 Obstacle Model Active
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['STANDARD', 'HIGH_CONTRAST', 'EDGE_DETECT', 'NIGHT_VISION'].map(f => (
              <button
                key={f}
                onClick={() => setOpticalFilter(f)}
                className={`btn-ops ${opticalFilter === f ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
                style={{ padding: '4px 12px', fontSize: '0.72rem' }}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Stream & Telemetry Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '16px' }}>
        
        {/* CCTV Optical Viewport */}
        <div className="ops-card" style={{ border: '1px solid rgba(56, 189, 248, 0.3)' }}>
          <div style={{ position: 'relative', width: '100%', height: '500px', background: '#060b14', overflow: 'hidden' }}>
            
            {/* Realistic Station Optical Vector View */}
            <svg width="100%" height="100%" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
              <defs>
                <linearGradient id="stationFloorDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#111c30" />
                  <stop offset="100%" stopColor="#070c18" />
                </linearGradient>
                <linearGradient id="stationCeilingDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#070d18" />
                  <stop offset="100%" stopColor="#14233c" />
                </linearGradient>
              </defs>

              {/* Ceiling & Floor */}
              <rect x="0" y="0" width="800" height="240" fill="url(#stationCeilingDark)" />
              <rect x="0" y="240" width="800" height="240" fill="url(#stationFloorDark)" />

              {/* Concourse Perspective Lines */}
              <line x1="260" y1="30" x2="380" y2="240" stroke="#334155" strokeWidth="1.5" />
              <line x1="540" y1="30" x2="420" y2="240" stroke="#334155" strokeWidth="1.5" />
              <line x1="0" y1="480" x2="380" y2="240" stroke="#1e293b" strokeWidth="1" />
              <line x1="800" y1="480" x2="420" y2="240" stroke="#1e293b" strokeWidth="1" />

              {/* Station Overhead Directional Signboard */}
              <g transform="translate(320, 85)">
                <rect width="160" height="42" rx="4" fill="#002b49" stroke="#eab308" strokeWidth="1.5" />
                <text x="80" y="20" fill="#ffffff" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif">
                  PLATFORM 5 →
                </text>
                <text x="80" y="34" fill="#cbd5e1" fontSize="8" textAnchor="middle">
                  KERALA EXP · COACH S1-S5
                </text>
              </g>

              {/* Cleared Driving Pathway on Concourse Floor */}
              <polygon
                points="280,480 520,480 415,245 385,245"
                fill="rgba(34, 197, 94, 0.12)"
                stroke="#22c55e"
                strokeWidth="1.5"
                strokeDasharray="6,4"
              />

              {/* AprilTag Fiducial Visual Marker on Station Pillar */}
              <g transform="translate(190, 170)">
                <rect width="44" height="44" fill="#000000" stroke="#ffffff" strokeWidth="2" />
                <rect x="7" y="7" width="9" height="9" fill="#ffffff" />
                <rect x="28" y="7" width="9" height="9" fill="#ffffff" />
                <rect x="18" y="18" width="9" height="9" fill="#ffffff" />
                <rect x="28" y="28" width="9" height="9" fill="#ffffff" />
                
                {/* Detection Bounding Box */}
                <rect x="-4" y="-4" width="52" height="52" fill="none" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="3,2" />
                <text x="22" y="-8" fill="#22c55e" fontSize="8.5" fontWeight="800" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                  APRILTAG #104 [GATE 3]
                </text>
              </g>

              {/* Simulated Passenger Vision Bounding Box (YOLO AI) */}
              <g transform="translate(480, 210)">
                <rect width="60" height="120" rx="4" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4,2" />
                <rect x="0" y="-16" width="60" height="16" rx="2" fill="#0284c7" />
                <text x="30" y="-4" fill="#ffffff" fontSize="7.5" fontWeight="800" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                  PASSENGER 96%
                </text>
              </g>

              {/* Robot Central Steering Crosshair HUD */}
              <g transform="translate(400, 260)">
                <circle r="22" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4,2" />
                <line x1="-30" y1="0" x2="-8" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
                <line x1="8" y1="0" x2="30" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
                <line x1="0" y1="-30" x2="0" y2="-8" stroke="#38bdf8" strokeWidth="1.5" />
                <line x1="0" y1="8" x2="0" y2="30" stroke="#38bdf8" strokeWidth="1.5" />
              </g>

              {/* Shaders and Filters */}
              {opticalFilter === 'HIGH_CONTRAST' && (
                <rect width="800" height="480" fill="rgba(255, 255, 255, 0.08)" style={{ mixBlendMode: 'color-dodge' }} />
              )}
              {opticalFilter === 'EDGE_DETECT' && (
                <rect width="800" height="480" fill="rgba(56, 189, 248, 0.12)" style={{ mixBlendMode: 'overlay' }} />
              )}
              {opticalFilter === 'NIGHT_VISION' && (
                <rect width="800" height="480" fill="rgba(34, 197, 94, 0.15)" style={{ mixBlendMode: 'color-dodge' }} />
              )}
            </svg>

            {/* Live Camera Feed Timestamp Overlay (CCTV Standard) */}
            <div style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              background: 'rgba(0, 0, 0, 0.8)',
              padding: '6px 12px',
              borderRadius: '6px',
              color: '#ffffff',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.74rem',
              display: 'flex',
              gap: '12px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}>
              <span style={{ color: '#ef4444', fontWeight: 800 }}>● REC (CAM-01)</span>
              <span>1080p 29.8 FPS</span>
              <span>SHUTTER 1/60s</span>
            </div>

            {/* Bottom Status Ribbon */}
            <div style={{
              position: 'absolute',
              bottom: '12px',
              left: '12px',
              right: '12px',
              background: 'rgba(10, 19, 36, 0.9)',
              padding: '10px 16px',
              borderRadius: '8px',
              color: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              fontFamily: "'JetBrains Mono', monospace",
              border: '1px solid var(--border-subtle)',
            }}>
              <div>
                <span>TARGET: </span>
                <strong style={{ color: '#38bdf8' }}>{currentNode?.label || 'South Gate'}</strong>
              </div>
              <div>
                <span>SONAR CLEARANCE: </span>
                <strong style={{ color: telemetry.frontDist < 30 ? '#ef4444' : '#4ade80' }}>
                  {Math.round(telemetry.frontDist ?? 180)} cm
                </strong>
              </div>
              <div>
                <span>ESCORT SPEED: </span>
                <strong style={{ color: '#38bdf8' }}>{(telemetry.speedMps ?? 0).toFixed(2)} m/s</strong>
              </div>
            </div>

          </div>
        </div>

        {/* Video Telemetry Specifications */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">FIDUCIAL ODOMETRY ACCURACY</div>
              <span className="badge-pill badge-green">LOCKED</span>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Detected Tag ID:</span>
                <strong style={{ color: '#f8fafc' }}>#104 (Pillar 3 Gate)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Estimated Distance:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#38bdf8' }}>2.41 meters</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Yaw Pose Offset:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#38bdf8' }}>+3.2° off-axis</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Drift Correction:</span>
                <strong style={{ color: '#4ade80', fontFamily: "'JetBrains Mono', monospace" }}>0.04m (Kalman OK)</strong>
              </div>
            </div>
          </div>

          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">CSI CAMERA HARDWARE</div>
              <span className="badge-pill badge-gray">SONY IMX219</span>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Sensor Resolution:</span>
                <strong style={{ color: '#f8fafc' }}>8.08 Megapixels</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Focal Length:</span>
                <strong style={{ color: '#f8fafc' }}>3.04 mm (120° FOV)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Interface Bus:</span>
                <strong style={{ color: '#38bdf8' }}>2-Lane MIPI CSI-2</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Inference Latency:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#4ade80' }}>18.2 ms (OpenCV)</strong>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
