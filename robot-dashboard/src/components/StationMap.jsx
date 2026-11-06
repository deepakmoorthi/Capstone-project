import React from 'react';
import { IconMapPin } from './Icons';

const WAYPOINTS = {
  ENTRANCE: { x: 80, y: 380, label: 'South Gate (Dock)', zone: 'Concourse' },
  MAIN_HALL: { x: 220, y: 320, label: 'Central Hall', zone: 'Concourse' },
  TICKET_COUNTER: { x: 220, y: 200, label: 'Ticket Hub', zone: 'Concourse' },
  ELEVATOR_LOBBY: { x: 380, y: 320, label: 'Elevator', zone: 'Concourse' },
  RAMP_TOP: { x: 380, y: 200, label: 'Overbridge Ramp', zone: 'Platform Area' },
  PLATFORM_5: { x: 560, y: 200, label: 'Platform 5 Track', zone: 'Platform Area' },
  COACH_S3: { x: 680, y: 200, label: 'Coach S3 Berth', zone: 'Boarding Bay' },
};

const EDGES = [
  ['ENTRANCE', 'MAIN_HALL'],
  ['MAIN_HALL', 'TICKET_COUNTER'],
  ['MAIN_HALL', 'ELEVATOR_LOBBY'],
  ['ELEVATOR_LOBBY', 'RAMP_TOP'],
  ['RAMP_TOP', 'PLATFORM_5'],
  ['PLATFORM_5', 'COACH_S3'],
  ['TICKET_COUNTER', 'RAMP_TOP'],
];

const BEACONS = [
  { id: 'B01', x: 80, y: 380, label: 'ESP32-B01 (Gate)' },
  { id: 'B02', x: 380, y: 320, label: 'ESP32-B02 (Elevator)' },
  { id: 'B03', x: 560, y: 200, label: 'ESP32-B03 (PF 5)' },
];

export default function StationMap({ position, state, currentRoute, routeIndex, bleBeacons }) {
  const robotX = position?.x || 80;
  const robotY = position?.y || 380;
  const isMoving = state === 'NAVIGATE' || state === 'RETURN';

  return (
    <div className="ops-card">
      <div className="ops-card-header">
        <div className="ops-card-title">
          <IconMapPin size={16} color="#38bdf8" />
          STATION CONCOURSE 2D TOPOLOGICAL SCHEMATIC
        </div>
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center', fontSize: '0.72rem', color: '#94a3b8' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#38bdf8' }} /> Waypoint
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '14px', height: '3px', background: '#22c55e' }} /> Active Path
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#eab308' }} /> BLE Anchor
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="status-indicator pulse-cyan" /> Unit #01
          </span>
        </div>
      </div>

      <div className="ops-card-body" style={{ padding: '0', background: '#080e18' }}>
        <svg width="100%" viewBox="0 0 760 480" style={{ display: 'block', background: 'radial-gradient(circle at 50% 50%, #0c182c 0%, #060b14 100%)' }}>
          <defs>
            <pattern id="stationGridDark" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
            </pattern>
            
            <linearGradient id="trainGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#85181a" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>

            <filter id="glowGreen" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background grid */}
          <rect width="760" height="480" fill="url(#stationGridDark)" />

          {/* Station Outer Boundary */}
          <rect x="20" y="20" width="720" height="440" rx="8" fill="none" stroke="rgba(56, 189, 248, 0.2)" strokeWidth="1.5" />

          {/* Zone Dividers */}
          <line x1="450" y1="20" x2="450" y2="460" stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1.5" strokeDasharray="6,4" />
          <text x="235" y="45" fill="#94a3b8" fontSize="11" fontWeight="800" letterSpacing="0.08em" textAnchor="middle">
            PASSENGER CONCOURSE (ZONE A)
          </text>
          <text x="590" y="45" fill="#94a3b8" fontSize="11" fontWeight="800" letterSpacing="0.08em" textAnchor="middle">
            PLATFORM 5 TRACK BAY (ZONE B)
          </text>

          {/* Concourse Architectural Rooms */}
          <rect x="140" y="100" width="150" height="70" rx="6" fill="rgba(15, 23, 42, 0.6)" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />
          <text x="215" y="135" fill="#cbd5e1" fontSize="11" textAnchor="middle" fontWeight="700">Ticket & Help Hub</text>
          <text x="215" y="150" fill="#64748b" fontSize="9" textAnchor="middle">IRCTC Touch Kiosks</text>

          <rect x="35" y="310" width="100" height="120" rx="6" fill="rgba(15, 23, 42, 0.6)" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />
          <text x="85" y="360" fill="#cbd5e1" fontSize="11" textAnchor="middle" fontWeight="700">South Entrance</text>
          <text x="85" y="375" fill="#38bdf8" fontSize="9" textAnchor="middle">Robot Dock Station</text>

          {/* Platform 5 Track Line & Train Graphic */}
          <g>
            {/* Railroad Track Ties */}
            <rect x="475" y="115" width="255" height="58" rx="6" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(56, 189, 248, 0.3)" strokeWidth="1" />
            <line x1="475" y1="126" x2="730" y2="126" stroke="#475569" strokeWidth="2" />
            <line x1="475" y1="162" x2="730" y2="162" stroke="#475569" strokeWidth="2" />

            <text x="495" y="148" fill="#eab308" fontSize="11" fontWeight="800">PF 5</text>

            {/* Coach Units */}
            {[
              { id: 'ENG', name: 'LOCO', isTarget: false },
              { id: 'S1', name: 'S1', isTarget: false },
              { id: 'S2', name: 'S2', isTarget: false },
              { id: 'S3', name: 'S3', isTarget: true },
              { id: 'S4', name: 'S4', isTarget: false },
              { id: 'B1', name: 'B1', isTarget: false },
            ].map((coach, idx) => {
              const cx = 535 + idx * 32;
              return (
                <g key={coach.id}>
                  <rect
                    x={cx}
                    y={130}
                    width={28}
                    height={30}
                    rx="4"
                    fill={coach.isTarget ? 'rgba(34, 197, 94, 0.25)' : 'rgba(30, 41, 59, 0.8)'}
                    stroke={coach.isTarget ? '#22c55e' : '#64748b'}
                    strokeWidth={coach.isTarget ? 2 : 1}
                  />
                  {coach.isTarget && (
                    <circle cx={cx + 14} cy={122} r="4" fill="#22c55e" filter="url(#glowGreen)" />
                  )}
                  <text
                    x={cx + 14}
                    y={149}
                    fill={coach.isTarget ? '#4ade80' : '#f1f5f9'}
                    fontSize="9.5"
                    fontWeight="800"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {coach.name}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Edges / Corridor Paths */}
          {EDGES.map(([from, to], i) => {
            const f = WAYPOINTS[from];
            const t2 = WAYPOINTS[to];
            if (!f || !t2) return null;
            const isOnRoute = currentRoute.includes(from) && currentRoute.includes(to);
            const fromIdx = currentRoute.indexOf(from);
            const toIdx = currentRoute.indexOf(to);
            const isTraversed = isOnRoute && fromIdx < routeIndex && toIdx <= routeIndex;
            const isActive = isOnRoute && (fromIdx === routeIndex - 1 || toIdx === routeIndex);

            return (
              <line
                key={i}
                x1={f.x} y1={f.y} x2={t2.x} y2={t2.y}
                stroke={isTraversed ? '#22c55e' : isActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.12)'}
                strokeWidth={isActive ? 3.5 : isTraversed ? 2.5 : 1.5}
                strokeDasharray={isActive ? '8,4' : 'none'}
                className={isActive && isMoving ? 'animated-path' : ''}
              />
            );
          })}

          {/* BLE Anchor Beacons with Signal Radius Rings */}
          {BEACONS.map(b => (
            <g key={b.id}>
              {/* Radio wave simulation circle */}
              <circle cx={b.x} cy={b.y} r="28" fill="none" stroke="rgba(234, 179, 8, 0.15)" strokeWidth="1" strokeDasharray="3,3" />
              <circle cx={b.x} cy={b.y} r="8" fill="rgba(234, 179, 8, 0.2)" stroke="#eab308" strokeWidth="1.5" />
              <circle cx={b.x} cy={b.y} r="3" fill="#eab308" />
              <text x={b.x} y={b.y + 20} fill="#fde047" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                {b.id}
              </text>
            </g>
          ))}

          {/* Waypoints */}
          {Object.entries(WAYPOINTS).map(([key, wp]) => {
            const isOnRoute = currentRoute.includes(key);
            const wpIdx = currentRoute.indexOf(key);
            const isReached = wpIdx < routeIndex;
            const isCurrent = wpIdx === routeIndex;

            const strokeColor = isReached ? '#22c55e' : isCurrent ? '#38bdf8' : isOnRoute ? '#e2e8f0' : '#475569';
            const fillColor = isReached ? 'rgba(34, 197, 94, 0.3)' : isCurrent ? 'rgba(56, 189, 248, 0.3)' : '#0f172a';

            return (
              <g key={key}>
                <circle cx={wp.x} cy={wp.y} r={isCurrent ? 12 : 7} fill={fillColor} stroke={strokeColor} strokeWidth={isCurrent ? 2.5 : 1.5} />
                <circle cx={wp.x} cy={wp.y} r={isCurrent ? 4 : 2.5} fill={strokeColor} />
                <text x={wp.x} y={wp.y + 22} fill="#cbd5e1" fontSize="9" fontWeight="600" textAnchor="middle">
                  {wp.label}
                </text>
              </g>
            );
          })}

          {/* Robot Actual Location Marker with Radar Wave */}
          <g transform={`translate(${robotX}, ${robotY})`}>
            {/* Pulsing Outer Radar Circle */}
            <circle r="24" fill="none" stroke={state === 'ESTOP' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(34, 197, 94, 0.4)'} strokeWidth="1.5" strokeDasharray="4,2" />
            
            {/* Robot Core Body */}
            <circle r="14" fill={state === 'ESTOP' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(34, 197, 94, 0.3)'} stroke={state === 'ESTOP' ? '#ef4444' : '#22c55e'} strokeWidth="2" />
            <circle r="5" fill={state === 'ESTOP' ? '#ef4444' : '#22c55e'} />
            
            {/* Heading Pointer Arrow */}
            <polygon points="0,-16 -4,-10 4,-10" fill={state === 'ESTOP' ? '#ef4444' : '#22c55e'} />

            {/* Label Tag */}
            <g transform="translate(0, -26)">
              <rect x="-42" y="-14" width="84" height="16" rx="4" fill="#0f172a" stroke={state === 'ESTOP' ? '#ef4444' : '#38bdf8'} strokeWidth="1" />
              <text y="-3" fill="#ffffff" fontSize="8.5" fontWeight="800" textAnchor="middle" fontFamily="'JetBrains Mono', monospace">
                RB-01 [{Math.round(robotX)},{Math.round(robotY)}]
              </text>
            </g>
          </g>
        </svg>

        {/* Coordinates Status Bar */}
        <div style={{
          padding: '10px 18px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'rgba(10, 19, 36, 0.8)',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: '#94a3b8',
          fontFamily: "'JetBrains Mono', monospace",
          flexWrap: 'wrap',
          gap: '8px',
        }}>
          <div>
            <span>CURRENT NODE: </span>
            <strong style={{ color: '#38bdf8' }}>{WAYPOINTS[currentRoute[routeIndex]]?.label || 'South Gate'}</strong>
          </div>
          <div>
            <span>ODOMETRY POSITION: </span>
            <strong style={{ color: '#f8fafc' }}>X={Math.round(robotX)}m, Y={Math.round(robotY)}m</strong>
          </div>
          <div>
            <span>SAFETY INTERLOCK: </span>
            <strong style={{ color: state === 'ESTOP' ? 'var(--sig-red)' : 'var(--sig-green)' }}>
              {state === 'ESTOP' ? '🛑 ENGAGED (HALTED)' : '✓ NORMAL (CLEAR)'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
