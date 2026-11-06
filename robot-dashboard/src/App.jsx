import React, { useState, useEffect } from 'react';
import { useRobotSimulator } from './hooks/useRobotSimulator';
import StateMachinePanel from './components/StateMachinePanel';
import StationMap from './components/StationMap';
import TelemetryPanel from './components/TelemetryPanel';
import BLEBeaconPanel from './components/BLEBeaconPanel';
import ControlPanel from './components/ControlPanel';
import AlertLog from './components/AlertLog';
import CameraFeedPage from './components/CameraFeedPage';
import PassengerLogsPage from './components/PassengerLogsPage';
import RobotDisplayPage from './components/RobotDisplayPage';
import MissionManager from './components/MissionManager';
import ManualControlPanel from './components/ManualControlPanel';
import LuggageModule from './components/LuggageModule';
import CalibrationPanel from './components/CalibrationPanel';
import FirmwareUpdate from './components/FirmwareUpdate';
import PassengerMobileApp from './components/PassengerMobileApp';
import './index.css';

/* ================================================================
   NAVBAR — Sticky top header with IR branding, telemetry, E-Stop
   ================================================================ */
function RailwayStaffNavbar({ state, telemetry, role, onTriggerEStop, onResumeEStop }) {
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const stateBadgeClass = {
    IDLE: 'badge-gray', LOAD: 'badge-blue', PLAN: 'badge-blue',
    NAVIGATE: 'badge-green', ARRIVE: 'badge-gold', RETURN: 'badge-amber', ESTOP: 'badge-red',
  }[state] || 'badge-gray';

  return (
    <header style={{
      background: 'linear-gradient(90deg, #091326 0%, #0d1e3a 50%, #080f1d 100%)',
      color: '#ffffff', borderBottom: '3px solid #85181a',
      padding: '0 24px', minHeight: '64px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      boxShadow: 'var(--elevation-2)', flexWrap: 'wrap', gap: '10px',
      position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(12px)',
    }}>
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: '8px',
          background: 'linear-gradient(135deg, #85181a, #a81d20)',
          border: '1.5px solid #eab308', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontWeight: 900, fontSize: '0.85rem', color: '#fff',
          boxShadow: '0 0 14px rgba(234,179,8,0.35)',
        }}>IR</div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: 800, fontSize: '0.92rem', letterSpacing: '0.04em', color: '#f8fafc' }}>
              INDIAN RAILWAYS · ROBOT OPS CONSOLE
            </span>
            <span className="badge-pill badge-gold" style={{ fontSize: '0.6rem' }}>CRIS / NDLS</span>
          </div>
          <div style={{ fontSize: '0.68rem', color: '#94a3b8', display: 'flex', gap: '6px' }}>
            <span>Station Ops Division · NDLS</span>
            <span>·</span>
            <span className="font-mono" style={{ color: '#38bdf8' }}>Unit #RB-01</span>
          </div>
        </div>
      </div>

      {/* Telemetry Badges */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.66rem' }}>STATE:</span>
          <span className={`badge-pill ${stateBadgeClass}`}>
            <span className={`pulse-dot ${state === 'NAVIGATE' ? 'pulse-green' : state === 'ESTOP' ? 'pulse-red' : 'pulse-blue'}`} />
            {state}
          </span>
        </div>

        <div className="font-mono" style={{ background: 'rgba(255,255,255,0.05)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.66rem' }}>BATT:</span>
          <strong style={{ color: telemetry.batteryPercent > 30 ? '#4ade80' : '#f87171' }}>
            {telemetry.batteryPercent}% ({telemetry.batteryVoltage}V)
          </strong>
        </div>

        <div className="font-mono" style={{ background: 'rgba(255,255,255,0.05)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.66rem' }}>MCU:</span>
          <strong style={{ color: '#38bdf8' }}>{telemetry.temperature.toFixed(0)}°C</strong>
        </div>

        <div style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.4)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.72rem', color: '#86efac', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span className="pulse-dot pulse-green" />
          MQTT: ONLINE
        </div>

        {role !== 'passenger' && (
          state === 'ESTOP' ? (
            <button onClick={onResumeEStop} className="btn btn-success" style={{ padding: '5px 12px', fontSize: '0.72rem' }}>
              ▶ RESUME
            </button>
          ) : (
            <button onClick={onTriggerEStop} className="btn btn-danger" style={{ padding: '5px 12px', fontSize: '0.72rem' }}>
              🛑 E-STOP
            </button>
          )
        )}
      </div>

      {/* Clock */}
      <div style={{ textAlign: 'right' }}>
        <div className="font-mono" style={{ fontWeight: 800, fontSize: '0.95rem', color: '#f8fafc', textShadow: '0 0 10px rgba(255,255,255,0.15)' }}>
          {clock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} IST
        </div>
        <div style={{ fontSize: '0.62rem', color: '#94a3b8' }}>
          {clock.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </header>
  );
}

/* ================================================================
   KPI STRIP — Operational shift metrics
   ================================================================ */
function ShiftMetrics({ robotStats, telemetry, state }) {
  const metrics = [
    { label: 'PASSENGERS', val: robotStats.passengersServed, sub: '+8 in last 2 hrs', icon: '👥', color: '#38bdf8' },
    { label: 'COMPLETED TRIPS', val: robotStats.totalTrips, sub: '100% Success Rate', icon: '🎯', color: '#4ade80' },
    { label: 'DISTANCE', val: `${(robotStats.distanceCovered / 1000).toFixed(2)} km`, sub: 'Concourse & Platforms', icon: '🛣️', color: '#eab308' },
    { label: 'OBSTACLE HALTS', val: robotStats.obstacleStopped, sub: 'Auto-Recovered', icon: '🛡️', color: '#f87171' },
    { label: 'LUGGAGE', val: `${robotStats.luggageHandled} Bags`, sub: 'Load Cell Monitored', icon: '🧳', color: '#a78bfa' },
    { label: 'ESCORT SPEED', val: `${telemetry.speedMps.toFixed(2)} m/s`, sub: state === 'NAVIGATE' ? 'PID Active' : 'Docked', icon: '⚡', color: '#2dd4bf' },
  ];

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
      gap: '10px', padding: '12px 24px',
      background: 'rgba(10, 19, 36, 0.65)', borderBottom: '1px solid var(--outline)',
    }}>
      {metrics.map(m => (
        <div key={m.label} className="metric-card">
          <div className="metric-icon">{m.icon}</div>
          <div className="metric-label">{m.label}</div>
          <div className="metric-value" style={{ color: m.color }}>{m.val}</div>
          <div className="metric-sub">{m.sub}</div>
        </div>
      ))}
    </div>
  );
}

/* ================================================================
   MAIN APP — Role-based navigation
   ================================================================ */
export default function App() {
  const [role, setRole] = useState('operator');
  const [activeTab, setActiveTab] = useState('command');
  const robot = useRobotSimulator();

  const OPERATOR_TABS = [
    { id: 'command', label: 'Operations Command', icon: '🗺️' },
    { id: 'missions', label: 'Mission Manager', icon: '📋' },
    { id: 'camera', label: 'Live Camera Feed', icon: '📷' },
    { id: 'manual', label: 'Manual Override', icon: '🕹️' },
    { id: 'luggage', label: 'Luggage Module', icon: '🧳' },
    { id: 'telemetry', label: 'Sensor Diagnostics', icon: '⚙️' },
    { id: 'logs', label: 'Passenger Records', icon: '📋' },
    { id: 'alerts', label: 'Incident Audit', icon: '🛡️' },
  ];

  const TECHNICIAN_TABS = [
    { id: 'command', label: 'System Overview', icon: '🗺️' },
    { id: 'telemetry', label: 'Sensor Diagnostics', icon: '⚙️' },
    { id: 'beacons', label: 'BLE Localization', icon: '📡' },
    { id: 'calibration', label: 'Calibration', icon: '🔧' },
    { id: 'firmware', label: 'Firmware Update', icon: '💾' },
    { id: 'camera', label: 'Camera Feed', icon: '📷' },
    { id: 'alerts', label: 'Event Log', icon: '🛡️' },
  ];

  const tabs = role === 'operator' ? OPERATOR_TABS : role === 'technician' ? TECHNICIAN_TABS : [];

  // Reset tab when role changes
  useEffect(() => {
    if (role === 'operator') setActiveTab('command');
    else if (role === 'technician') setActiveTab('command');
    else setActiveTab('passenger_app');
  }, [role]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--surface-dim)' }}>

      {/* Navbar */}
      <RailwayStaffNavbar
        state={robot.state} telemetry={robot.telemetry} role={role}
        onTriggerEStop={robot.triggerEStop} onResumeEStop={robot.resumeFromEStop}
      />

      {/* Role Selector + KPI Strip */}
      {role !== 'passenger' && <ShiftMetrics robotStats={robot.robotStats} telemetry={robot.telemetry} state={robot.state} />}

      {/* Role Switcher + Tab Navigation */}
      <div style={{
        padding: '8px 24px', background: 'rgba(10,19,36,0.9)',
        borderBottom: '1px solid var(--outline)',
        display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
      }}>
        {/* Role Chips */}
        <div style={{ display: 'flex', gap: '6px', paddingRight: '14px', borderRight: '1px solid var(--outline)' }}>
          {[
            { id: 'operator', label: '👨‍✈️ Operator', desc: 'Full Control' },
            { id: 'technician', label: '🔧 Technician', desc: 'Calibrate & Debug' },
            { id: 'passenger', label: '📱 Passenger', desc: 'Mobile App' },
          ].map(r => (
            <button key={r.id} className={`role-chip ${role === r.id ? 'active' : ''}`}
              onClick={() => setRole(r.id)}>
              {r.label}
            </button>
          ))}
        </div>

        {/* Tab Navigation (Web Dashboard) */}
        {role !== 'passenger' && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', flex: 1 }}>
            {tabs.map(t => (
              <button key={t.id} className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}>
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ============== MAIN CONTENT AREA ============== */}
      <main style={{ flex: 1, padding: '20px 24px', maxWidth: '1600px', width: '100%', margin: '0 auto' }}>

        {/* =============================================
            PASSENGER ROLE → Mobile App
            ============================================= */}
        {role === 'passenger' && (
          <PassengerMobileApp
            state={robot.state} telemetry={robot.telemetry}
            passenger={robot.passenger} pathProgress={robot.pathProgress}
            currentNode={robot.currentNode} startJourney={robot.startJourney}
            resetRobot={robot.resetRobot}
          />
        )}

        {/* =============================================
            OPERATOR / TECHNICIAN — Tab Content
            ============================================= */}

        {/* 1. Operations Command / System Overview */}
        {role !== 'passenger' && activeTab === 'command' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <StateMachinePanel state={robot.state} />
            <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 300px', gap: '16px' }}>
              <ControlPanel
                state={robot.state} passenger={robot.passenger}
                pathProgress={robot.pathProgress} startJourney={robot.startJourney}
                triggerEStop={robot.triggerEStop} resumeFromEStop={robot.resumeFromEStop}
                resetRobot={robot.resetRobot}
              />
              <StationMap
                position={robot.position} state={robot.state}
                currentRoute={robot.currentRoute} routeIndex={robot.routeIndex}
                bleBeacons={robot.bleBeacons}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="ops-card">
                  <div className="ops-card-header">
                    <div className="ops-card-title">
                      <span className="pulse-dot pulse-green" />
                      LOCALIZATION STATUS
                    </div>
                    <span className="badge-pill badge-green">TRILATERATING</span>
                  </div>
                  <div className="ops-card-body">
                    <div className="type-label">CURRENT TRACK NODE</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                      {robot.currentNode?.label || 'South Gate (Dock)'}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700, marginTop: '2px' }}>
                      ZONE: {robot.currentNode?.zone || 'Concourse Zone A'}
                    </div>
                    {robot.nextNode && (
                      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--outline)' }}>
                        <div className="type-label">NEXT WAYPOINT:</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#4ade80', marginTop: '2px' }}>
                          → {robot.nextNode.label}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <AlertLog alerts={robot.alerts.slice(0, 5)} />
              </div>
            </div>
          </div>
        )}

        {/* 2. Mission Manager (Operator) */}
        {role !== 'passenger' && activeTab === 'missions' && (
          <MissionManager
            state={robot.state} passenger={robot.passenger}
            pathProgress={robot.pathProgress} startJourney={robot.startJourney}
            triggerEStop={robot.triggerEStop} resetRobot={robot.resetRobot}
          />
        )}

        {/* 3. Live Camera Feed */}
        {role !== 'passenger' && activeTab === 'camera' && (
          <CameraFeedPage
            state={robot.state} telemetry={robot.telemetry}
            passenger={robot.passenger} currentNode={robot.currentNode}
            nextNode={robot.nextNode}
          />
        )}

        {/* 4. Manual Override (Operator) */}
        {role !== 'passenger' && activeTab === 'manual' && (
          <ManualControlPanel
            state={robot.state} telemetry={robot.telemetry}
            triggerEStop={robot.triggerEStop} resumeFromEStop={robot.resumeFromEStop}
          />
        )}

        {/* 5. Luggage Module (Operator) */}
        {role !== 'passenger' && activeTab === 'luggage' && (
          <LuggageModule telemetry={robot.telemetry} state={robot.state} />
        )}

        {/* 6. Sensor Diagnostics */}
        {role !== 'passenger' && activeTab === 'telemetry' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px' }}>
            <TelemetryPanel telemetry={robot.telemetry} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <StateMachinePanel state={robot.state} />
              <AlertLog alerts={robot.alerts} />
            </div>
          </div>
        )}

        {/* 7. Passenger Records */}
        {role !== 'passenger' && activeTab === 'logs' && <PassengerLogsPage />}

        {/* 8. BLE Beacons (Technician) */}
        {role !== 'passenger' && activeTab === 'beacons' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <BLEBeaconPanel bleBeacons={robot.bleBeacons} />
            <div className="ops-card">
              <div className="ops-card-header">
                <div className="ops-card-title">KALMAN FILTER SPECIFICATION</div>
                <span className="badge-pill badge-blue">RECURSIVE LQE</span>
              </div>
              <div className="ops-card-body" style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: '1.7' }}>
                <p>Raw RSSI readings are smoothed via a 1D Kalman filter on the Raspberry Pi to mitigate indoor RF multipath reflections:</p>
                <div style={{ margin: '12px 0', padding: '14px', background: 'rgba(0,0,0,0.35)', border: '1px solid var(--outline)', borderRadius: '8px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#38bdf8', lineHeight: '1.9' }}>
                  1. Innovation Gain: K_k = P_(k-1) / (P_(k-1) + R)<br />
                  2. Updated State: x̂_k = x̂_(k-1) + K_k · (z_k - x̂_(k-1))<br />
                  3. Error Covariance: P_k = (1 - K_k) · P_(k-1) + Q
                </div>
                <p className="type-caption">
                  Parameters: Q = 0.5 dBm², R = 5.0 dBm². Position trilateration error &lt; 0.45m.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 9. Calibration Panel (Technician) */}
        {role !== 'passenger' && activeTab === 'calibration' && (
          <CalibrationPanel bleBeacons={robot.bleBeacons} />
        )}

        {/* 10. Firmware Update (Technician) */}
        {role !== 'passenger' && activeTab === 'firmware' && <FirmwareUpdate />}

        {/* 11. Incident Audit Trail */}
        {role !== 'passenger' && activeTab === 'alerts' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <AlertLog alerts={robot.alerts} />
          </div>
        )}

      </main>

      {/* Footer */}
      <footer style={{
        background: 'rgba(10,19,36,0.95)', borderTop: '1px solid var(--outline)',
        padding: '10px 24px', display: 'flex', justifyContent: 'space-between',
        fontSize: '0.7rem', color: '#64748b', flexWrap: 'wrap', gap: '8px',
      }}>
        <span>CENTRE FOR RAILWAY INFORMATION SYSTEMS (CRIS) · ROBOT OPS MONITORING</span>
        <span className="font-mono" style={{ color: '#94a3b8' }}>STM32 NUCLEO-F401RE + RASPBERRY PI 4 · FREERTOS 10.5</span>
      </footer>
    </div>
  );
}
