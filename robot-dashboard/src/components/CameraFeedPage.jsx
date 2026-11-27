import React, { useState } from 'react';

export default function CameraFeedPage({ state, telemetry, passenger, currentNode, nextNode }) {
  const [opticalFilter, setOpticalFilter] = useState('STANDARD'); // STANDARD | HIGH_CONTRAST | EDGE_DETECT | NIGHT_VISION
  const [useLivePhoneStream, setUseLivePhoneStream] = useState(false);
  const [phoneIp, setPhoneIp] = useState('192.168.43.1');
  const [wheelchairMode, setWheelchairMode] = useState(false);
  const [followMeActive, setFollowMeActive] = useState(false);
  const [ttsLang, setTtsLang] = useState('en');
  const [ttsMsg, setTtsMsg] = useState('Welcome to RailBot. Proceeding safely to Platform 5.');

  const toggleWheelchair = () => {
    const next = !wheelchairMode;
    setWheelchairMode(next);
    fetch(`http://${phoneIp}:5000/wheelchair/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    }).catch(() => {});
  };

  const toggleFollowMe = () => {
    const next = !followMeActive;
    setFollowMeActive(next);
    fetch(`http://${phoneIp}:5000/follow_me/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    }).catch(() => {});
  };

  const triggerTTS = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(ttsMsg);
      utter.lang = ttsLang === 'hi' ? 'hi-IN' : ttsLang === 'ta' ? 'ta-IN' : 'en-IN';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
    fetch(`http://${phoneIp}:5000/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: ttsMsg, lang: ttsLang }),
    }).catch(() => {});
  };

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
            <span style={{ fontSize: '0.75rem', fontFamily: "'JetBrains Mono', monospace", color: '#9A9086' }}>
              1080p @ 30 FPS · H.264 · 4.2 Mbps
            </span>
          </div>
        </div>

        <div className="ops-card-body" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.8rem', color: '#475569' }}>
            <strong style={{ color: '#EC3B77' }}>Phone AI Vision:</strong>
            <input
              value={phoneIp}
              onChange={e => setPhoneIp(e.target.value)}
              style={{ width: '115px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace' }}
              title="Phone Hotspot IP"
            />
            <button
              onClick={() => setUseLivePhoneStream(v => !v)}
              className={`btn-ops ${useLivePhoneStream ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
              style={{ padding: '5px 12px', fontSize: '0.72rem', borderRadius: '6px' }}
            >
              {useLivePhoneStream ? '📡 Live Phone MJPEG ON' : '🖥️ Switch to Live Phone Stream'}
            </button>
            <button
              onClick={toggleWheelchair}
              className={`btn-ops ${wheelchairMode ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
              style={{ padding: '5px 12px', fontSize: '0.72rem', borderRadius: '6px' }}
            >
              ♿ Wheelchair Adapt {wheelchairMode ? '(60% PWM)' : 'OFF'}
            </button>
            <button
              onClick={toggleFollowMe}
              className={`btn-ops ${followMeActive ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
              style={{ padding: '5px 12px', fontSize: '0.72rem', borderRadius: '6px' }}
            >
              🚶 Follow-Me {followMeActive ? 'ON' : 'OFF'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['STANDARD', 'HIGH_CONTRAST', 'EDGE_DETECT', 'NIGHT_VISION'].map(f => (
              <button
                key={f}
                onClick={() => setOpticalFilter(f)}
                className={`btn-ops ${opticalFilter === f ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
                style={{ padding: '5px 14px', fontSize: '0.72rem', borderRadius: '6px' }}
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
        <div className="ops-card" style={{ border: '1px solid #E2E8F0', overflow: 'hidden' }}>
          <div style={{ position: 'relative', width: '100%', height: '500px', background: '#0F172A', overflow: 'hidden', borderRadius: '8px' }}>
            
            {useLivePhoneStream ? (
              <img
                src={`http://${phoneIp}:5000/stream`}
                alt="Phone AI Live MJPEG Stream"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={() => setUseLivePhoneStream(false)}
              />
            ) : (
            /* Realistic Station Optical Vector View */
            <svg width="100%" height="100%" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
              <defs>
                <linearGradient id="stationFloorDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                <linearGradient id="stationCeilingDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#1E293B" />
                </linearGradient>
              </defs>

              {/* Ceiling & Floor */}
              <rect x="0" y="0" width="800" height="240" fill="url(#stationCeilingDark)" />
              <rect x="0" y="240" width="800" height="240" fill="url(#stationFloorDark)" />

              {/* Concourse Perspective Lines */}
              <line x1="260" y1="30" x2="380" y2="240" stroke="#334155" strokeWidth="1.5" />
              <line x1="540" y1="30" x2="420" y2="240" stroke="#334155" strokeWidth="1.5" />
              <line x1="0" y1="480" x2="380" y2="240" stroke="#1E293B" strokeWidth="1" />
              <line x1="800" y1="480" x2="420" y2="240" stroke="#1E293B" strokeWidth="1" />

              {/* Station Overhead Directional Signboard */}
              <g transform="translate(320, 85)">
                <rect width="160" height="42" rx="6" fill="#1E293B" stroke="#EC3B77" strokeWidth="1.5" />
                <text x="80" y="20" fill="#FFFFFF" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif">
                  PLATFORM 5 →
                </text>
                <text x="80" y="34" fill="#94A3B8" fontSize="8" textAnchor="middle">
                  KERALA EXP · COACH S1-S5
                </text>
              </g>

              {/* Cleared Driving Pathway on Concourse Floor */}
              <polygon
                points="280,480 520,480 415,245 385,245"
                fill="rgba(16, 185, 129, 0.15)"
                stroke="#10B981"
                strokeWidth="1.5"
                strokeDasharray="6,4"
              />

              {/* AprilTag Fiducial Visual Marker on Station Pillar */}
              <g transform="translate(190, 170)">
                <rect width="44" height="44" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                <rect x="7" y="7" width="9" height="9" fill="#FFFFFF" />
                <rect x="28" y="7" width="9" height="9" fill="#FFFFFF" />
                <rect x="18" y="18" width="9" height="9" fill="#FFFFFF" />
                <rect x="28" y="28" width="9" height="9" fill="#FFFFFF" />
                
                {/* Detection Bounding Box */}
                <rect x="-4" y="-4" width="52" height="52" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="3,2" />
                <text x="22" y="-8" fill="#10B981" fontSize="8.5" fontWeight="800" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                  APRILTAG #104 [GATE 3]
                </text>
              </g>

              {/* Simulated Passenger Vision Bounding Box (YOLO AI) */}
              <g transform="translate(480, 210)">
                <rect width="60" height="120" rx="4" fill="none" stroke="#EC3B77" strokeWidth="1.5" strokeDasharray="4,2" />
                <rect x="0" y="-16" width="60" height="16" rx="2" fill="#EC3B77" />
                <text x="30" y="-4" fill="#FFFFFF" fontSize="7.5" fontWeight="800" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                  PASSENGER 96%
                </text>
              </g>

              {/* Robot Central Steering Crosshair HUD */}
              <g transform="translate(400, 260)">
                <circle r="22" fill="none" stroke="#EC3B77" strokeWidth="1" strokeDasharray="4,2" />
                <line x1="-30" y1="0" x2="-8" y2="0" stroke="#EC3B77" strokeWidth="1.5" />
                <line x1="8" y1="0" x2="30" y2="0" stroke="#EC3B77" strokeWidth="1.5" />
                <line x1="0" y1="-30" x2="0" y2="-8" stroke="#EC3B77" strokeWidth="1.5" />
                <line x1="0" y1="8" x2="0" y2="30" stroke="#EC3B77" strokeWidth="1.5" />
              </g>

              {/* Shaders and Filters */}
              {opticalFilter === 'HIGH_CONTRAST' && (
                <rect width="800" height="480" fill="rgba(255, 255, 255, 0.1)" style={{ mixBlendMode: 'color-dodge' }} />
              )}
              {opticalFilter === 'EDGE_DETECT' && (
                <rect width="800" height="480" fill="rgba(236, 59, 119, 0.15)" style={{ mixBlendMode: 'overlay' }} />
              )}
              {opticalFilter === 'NIGHT_VISION' && (
                <rect width="800" height="480" fill="rgba(16, 185, 129, 0.18)" style={{ mixBlendMode: 'color-dodge' }} />
              )}
            </svg>
            )}

            {/* Live Camera Feed Timestamp Overlay (CCTV Standard) */}
            <div style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              background: 'rgba(15, 23, 42, 0.85)',
              padding: '6px 12px',
              borderRadius: '6px',
              color: '#FFFFFF',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.74rem',
              display: 'flex',
              gap: '12px',
              border: '1px solid rgba(255,255,255,0.12)',
            }}>
              <span style={{ color: '#EF4444', fontWeight: 800 }}>● REC (CAM-01)</span>
              <span>1080p 29.8 FPS</span>
              <span>SHUTTER 1/60s</span>
            </div>

            {/* Bottom Status Ribbon */}
            <div style={{
              position: 'absolute',
              bottom: '12px',
              left: '12px',
              right: '12px',
              background: 'rgba(15, 23, 42, 0.92)',
              padding: '10px 16px',
              borderRadius: '8px',
              color: '#F8FAFC',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              fontFamily: "'JetBrains Mono', monospace",
              border: '1px solid rgba(255,255,255,0.12)',
            }}>
              <div>
                <span>TARGET: </span>
                <strong style={{ color: '#EC3B77' }}>{currentNode?.label || 'South Gate'}</strong>
              </div>
              <div>
                <span>SONAR CLEARANCE: </span>
                <strong style={{ color: telemetry.frontDist < 30 ? '#EF4444' : '#10B981' }}>
                  {Math.round(telemetry.frontDist ?? 180)} cm
                </strong>
              </div>
              <div>
                <span>ESCORT SPEED: </span>
                <strong style={{ color: '#7C4DFF' }}>{(telemetry.speedMps ?? 0).toFixed(2)} m/s</strong>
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
                <span style={{ color: '#64748B' }}>Detected Tag ID:</span>
                <strong style={{ color: '#1E2532' }}>#104 (Pillar 3 Gate)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Estimated Distance:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#EC3B77' }}>2.41 meters</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Yaw Pose Offset:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#7C4DFF' }}>+3.2° off-axis</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Drift Correction:</span>
                <strong style={{ color: '#10B981', fontFamily: "'JetBrains Mono', monospace" }}>0.04m (Kalman OK)</strong>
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
                <span style={{ color: '#64748B' }}>Sensor Resolution:</span>
                <strong style={{ color: '#1E2532' }}>8.08 Megapixels</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Focal Length:</span>
                <strong style={{ color: '#1E2532' }}>3.04 mm (120° FOV)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Interface Bus:</span>
                <strong style={{ color: '#EC3B77' }}>2-Lane MIPI CSI-2</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Inference Latency:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#10B981' }}>18.2 ms (OpenCV)</strong>
              </div>
            </div>
          </div>

          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">MULTILINGUAL REAL-TIME TTS</div>
              <span className="badge-pill badge-pink">{ttsLang.toUpperCase()}</span>
            </div>
            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[{ id: 'en', l: 'EN' }, { id: 'hi', l: 'हिंदी' }, { id: 'ta', l: 'தமிழ்' }].map(x => (
                  <button
                    key={x.id}
                    onClick={() => setTtsLang(x.id)}
                    className={`btn-ops ${ttsLang === x.id ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
                    style={{ flex: 1, padding: '4px 8px', fontSize: '0.72rem' }}
                  >
                    {x.l}
                  </button>
                ))}
              </div>
              <input
                value={ttsMsg}
                onChange={e => setTtsMsg(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.75rem' }}
              />
              <button onClick={triggerTTS} className="btn-ops btn-ops-primary" style={{ padding: '7px 12px', fontSize: '0.74rem' }}>
                🔊 Broadcast Voice Announcement
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
