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
import AnalyticsOverview from './components/AnalyticsOverview';
import BatteryHealthPanel from './components/BatteryHealthPanel';
import SlamMapPanel from './components/SlamMapPanel';
import './index.css';

/* ---- Tiny connection indicator ---- */
function ConnDot({ label, online = true, warn = false }) {
  const cls = warn ? 'conn-dot-warn' : online ? 'conn-dot-online' : 'conn-dot-offline';
  const dot = warn ? 'pulse-amber' : online ? 'pulse-green' : 'pulse-red';
  return (
    <div className={`conn-dot ${cls}`}>
      <span className={`pulse-dot ${dot}`} />
      {label}
    </div>
  );
}

/* ================================================================
   TOP UTILITY BAR — Clean white SaaS header with telemetry & E-Stop
   ================================================================ */
function TopUtilityBar({ state, telemetry, role, backendStatus, onTriggerEStop, onResumeEStop }) {
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const stateBadgeClass = {
    IDLE: 'badge-gray', LOAD: 'badge-blue', PLAN: 'badge-indigo',
    NAVIGATE: 'badge-green', ARRIVE: 'badge-gold', RETURN: 'badge-amber', ESTOP: 'badge-red',
  }[state] || 'badge-gray';

  const statePulse = state === 'NAVIGATE' ? 'pulse-green' : state === 'ESTOP' ? 'pulse-red' : state === 'ARRIVE' ? 'pulse-amber' : 'pulse-blue';

  return (
    <header style={{
      background: '#FFFFFF',
      color: '#1E2532',
      borderBottom: '1px solid var(--outline)',
      padding: '0 24px',
      minHeight: '64px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
      flexWrap: 'wrap', gap: '10px',
      position: 'sticky', top: 0, zIndex: 100,
    }}>
      {/* Left: Station & Hardware Context */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '-0.01em', color: '#111827' }}>
              INDIAN RAILWAYS — ROBOT OPS CONSOLE
            </span>
            <span className="badge-pill badge-gold" style={{ fontSize: '0.60rem' }}>CRIS / NDLS</span>
            <span className="badge-pill badge-indigo" style={{ fontSize: '0.60rem' }}>MERN v2.1</span>
          </div>
          <div style={{ fontSize: '0.68rem', color: '#64748B', display: 'flex', gap: '8px', marginTop: '1px', alignItems: 'center' }}>
            <span>Station Ops · NDLS</span>
            <span style={{ color: '#CBD5E1' }}>|</span>
            <span className="font-mono" style={{ color: '#EC3B77', fontWeight: 700 }}>Unit #RB-01</span>
            <span style={{ color: '#CBD5E1' }}>|</span>
            <span>ESP32-S3 + STM32-F401RE</span>
          </div>
        </div>
      </div>

      {/* Center: Connection dots */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <ConnDot label="MERN API" online={backendStatus?.connected} warn={!backendStatus?.connected} />
        <ConnDot label="ESP32-S3" online />
        <ConnDot label="STM32" online />
        <ConnDot label="BLE" online warn={false} />
      </div>

      {/* Right: Telemetry pills + E-Stop + Clock */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{
          background: '#F8FAFC', padding: '5px 10px', borderRadius: '8px',
          fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '6px',
          border: '1px solid var(--outline)',
        }}>
          <span style={{ color: '#64748B', fontSize: '0.63rem', fontWeight: 700 }}>STATE</span>
          <span className={`badge-pill ${stateBadgeClass}`}>
            <span className={`pulse-dot ${statePulse}`} />
            {state}
          </span>
        </div>

        <div className="font-mono" style={{
          background: '#F8FAFC', padding: '5px 10px', borderRadius: '8px',
          fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '5px',
          border: '1px solid var(--outline)',
        }}>
          <span>{telemetry.batteryPercent > 50 ? '🔋' : '🪫'}</span>
          <strong style={{ color: telemetry.batteryPercent > 30 ? '#16A34A' : '#DC2626' }}>
            {telemetry.batteryPercent}%
          </strong>
          <span style={{ color: '#94A3B8', fontSize: '0.63rem' }}>({telemetry.batteryVoltage}V)</span>
        </div>

        <div className="font-mono" style={{
          background: '#F8FAFC', padding: '5px 10px', borderRadius: '8px',
          fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '5px',
          border: '1px solid var(--outline)',
        }}>
          <span style={{ color: '#64748B', fontSize: '0.63rem', fontWeight: 700 }}>MCU</span>
          <strong style={{ color: telemetry.temperature > 60 ? '#D97706' : '#0D9488' }}>
            {telemetry.temperature.toFixed(0)}°C
          </strong>
        </div>

        {role !== 'passenger' && (
          state === 'ESTOP' ? (
            <button onClick={onResumeEStop} className="btn btn-success" style={{ padding: '5px 14px', fontSize: '0.72rem', minHeight: '34px' }}>
              ▶ RESUME
            </button>
          ) : (
            <button onClick={onTriggerEStop} className="btn btn-danger" style={{ padding: '5px 14px', fontSize: '0.72rem', minHeight: '34px' }}>
              🛑 E-STOP
            </button>
          )
        )}

        <div style={{ textAlign: 'right', paddingLeft: '6px', borderLeft: '1px solid var(--outline)' }}>
          <div className="font-mono" style={{ fontWeight: 800, fontSize: '0.92rem', color: '#111827' }}>
            {clock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            <span style={{ color: '#EC3B77', fontSize: '0.62rem', marginLeft: '4px', fontWeight: 700 }}>IST</span>
          </div>
          <div style={{ fontSize: '0.60rem', color: '#94A3B8' }}>
            {clock.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
        </div>
      </div>
    </header>
  );
}

/* ================================================================
   KPI STRIP — Flybuy Vibrant Gradient Cards + Operational Metrics
   ================================================================ */
function ShiftMetrics({ robotStats, telemetry, state }) {
  const metrics = [
    {
      label: 'Passengers Assisted',
      val: robotStats.passengersServed,
      sub: '+8 last 2 hrs',
      icon: '👥',
      gradient: 'gradient-kpi-pink',
      trend: '▲ +12%',
    },
    {
      label: 'Completed Trips',
      val: robotStats.totalTrips,
      sub: '100% success rate',
      icon: '🎯',
      gradient: 'gradient-kpi-purple',
      trend: '▲ +3',
    },
    {
      label: 'Distance Covered',
      val: `${(robotStats.distanceCovered / 1000).toFixed(2)} km`,
      sub: 'All platforms',
      icon: '🛣️',
      gradient: 'gradient-kpi-sky',
      trend: 'Nominal',
    },
    {
      label: 'Escort Speed',
      val: `${telemetry.speedMps.toFixed(2)} m/s`,
      sub: state === 'NAVIGATE' ? 'PID active' : 'Docked',
      icon: '⚡',
      gradient: 'gradient-kpi-orange',
      trend: state === 'NAVIGATE' ? 'IN MOTION' : 'IDLE',
    },
    {
      label: 'Luggage Handled',
      val: `${robotStats.luggageHandled} bags`,
      sub: 'Load-cell active',
      icon: '🧳',
      gradient: 'gradient-kpi-teal',
      trend: 'Balanced',
    },
    {
      label: 'Obstacle Halts',
      val: robotStats.obstacleStopped,
      sub: 'Auto-recovered',
      icon: '🛡️',
      gradient: 'gradient-kpi-green',
      trend: robotStats.obstacleStopped > 2 ? 'Monitor' : 'Low',
    },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
      gap: '14px',
      marginBottom: '18px',
    }}>
      {metrics.map((m, i) => (
        <div
          key={m.label}
          className={`gradient-kpi-card ${m.gradient} animate-in delay-${Math.min(i + 1, 6)}`}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, opacity: 0.92 }}>{m.label}</div>
            <span style={{ fontSize: '1.25rem', opacity: 0.9 }}>{m.icon}</span>
          </div>
          <div className="font-mono" style={{ fontSize: '1.65rem', fontWeight: 800, lineHeight: 1.2, marginTop: '8px' }}>
            {m.val}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '0.68rem', opacity: 0.9 }}>
            <span>{m.sub}</span>
            <span style={{ background: 'rgba(255,255,255,0.22)', padding: '2px 7px', borderRadius: '999px', fontWeight: 700 }}>
              {m.trend}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ================================================================
   MAIN APP
   ================================================================ */
export default function App() {
  const [role, setRole]         = useState('operator');
  const [activeTab, setActiveTab] = useState('command');
  const robot = useRobotSimulator();

  const OPERATOR_TABS = [
    { id: 'command',   label: 'Ops Command',       icon: '🗺️' },
    { id: 'slam',      label: 'Indoor SLAM-Lite',  icon: '🧭' },
    { id: 'battery',   label: 'Battery Health',    icon: '🔋' },
    { id: 'analytics', label: 'Analytics & Traffic', icon: '📊' },
    { id: 'missions',  label: 'Mission Manager',   icon: '📋' },
    { id: 'camera',    label: 'Live Camera & AI',  icon: '📷' },
    { id: 'manual',    label: 'Manual Override',   icon: '🕹️' },
    { id: 'luggage',   label: 'Luggage',           icon: '🧳' },
    { id: 'telemetry', label: 'Sensor Diagnostics',icon: '⚙️' },
    { id: 'logs',      label: 'Passenger Records', icon: '🪪' },
    { id: 'alerts',    label: 'Incident Audit',    icon: '🛡️' },
  ];

  const TECHNICIAN_TABS = [
    { id: 'command',     label: 'System Overview',  icon: '🗺️' },
    { id: 'slam',        label: 'Indoor SLAM-Lite', icon: '🧭' },
    { id: 'battery',     label: 'Battery Health',   icon: '🔋' },
    { id: 'analytics',   label: 'Analytics & Traffic', icon: '📊' },
    { id: 'telemetry',   label: 'Sensor Diag',      icon: '⚙️' },
    { id: 'beacons',     label: 'BLE Localisation', icon: '📡' },
    { id: 'calibration', label: 'Calibration',      icon: '🔧' },
    { id: 'firmware',    label: 'Firmware Update',  icon: '💾' },
    { id: 'camera',      label: 'Camera & AI',      icon: '📷' },
    { id: 'alerts',      label: 'Event Log',        icon: '🛡️' },
  ];

  const tabs = role === 'operator' ? OPERATOR_TABS : role === 'technician' ? TECHNICIAN_TABS : [];

  useEffect(() => {
    if (role === 'operator') setActiveTab('command');
    else if (role === 'technician') setActiveTab('command');
    else setActiveTab('passenger_app');
  }, [role]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--surface-dim)' }}>

      {/* ============== LEFT SIDEBAR (Flybuy Brand Header + Clean White Nav) ============== */}
      <aside style={{
        width: '232px',
        flexShrink: 0,
        background: '#FFFFFF',
        borderRight: '1px solid var(--outline)',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh',
        zIndex: 110,
      }}>
        {/* Coral-Magenta to Violet Brand Block */}
        <div style={{
          background: 'var(--brand-gradient)',
          padding: '18px 18px',
          minHeight: '64px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: '#FFFFFF',
        }}>
          <div style={{
            width: '34px', height: '34px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.22)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: '0.82rem',
            border: '1.5px solid rgba(255,255,255,0.5)',
          }}>
            IR
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1.1 }}>RailBot.</div>
            <div style={{ fontSize: '0.62rem', opacity: 0.88, fontWeight: 600 }}>CRIS · NDLS Ops</div>
          </div>
        </div>

        {/* Role Switcher */}
        <div style={{ padding: '14px 12px 10px', borderBottom: '1px solid var(--outline-variant)' }}>
          <div className="type-label" style={{ paddingLeft: '6px', marginBottom: '8px', fontSize: '0.62rem' }}>
            ACTIVE ROLE
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {[
              { id: 'operator',   label: '👨‍✈️ Operator' },
              { id: 'technician', label: '🔧 Technician' },
              { id: 'passenger',  label: '📱 Passenger App' },
            ].map(r => (
              <button
                key={r.id}
                className={`role-chip ${role === r.id ? 'active' : ''}`}
                style={{ width: '100%', justifyContent: 'flex-start', borderRadius: '8px' }}
                onClick={() => setRole(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Items */}
        {role !== 'passenger' && (
          <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div className="type-label" style={{ paddingLeft: '10px', marginBottom: '6px', fontSize: '0.62rem' }}>
              CONSOLE MODULES
            </div>
            {tabs.map(t => (
              <button
                key={t.id}
                className={`sidebar-nav-item ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <span style={{ fontSize: '0.95rem' }}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        )}

        {/* Sidebar Footer Status */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid var(--outline-variant)', fontSize: '0.68rem', color: '#64748B' }}>
          <div style={{ fontWeight: 700, color: '#1E2532' }}>Team G42 · ECE · KARE</div>
          <div style={{ marginTop: '2px' }}>FreeRTOS 10.5 · MERN Stack</div>
        </div>
      </aside>

      {/* ============== RIGHT MAIN SHELL ============== */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>

        <TopUtilityBar
          state={robot.state} telemetry={robot.telemetry} role={role} backendStatus={robot.backendStatus}
          onTriggerEStop={robot.triggerEStop} onResumeEStop={robot.resumeFromEStop}
        />

        <main style={{ flex: 1, padding: '20px 24px', maxWidth: '1540px', width: '100%', margin: '0 auto' }}>

          {role !== 'passenger' && (
            <ShiftMetrics robotStats={robot.robotStats} telemetry={robot.telemetry} state={robot.state} />
          )}

          {/* PASSENGER — mobile app view */}
          {role === 'passenger' && (
            <PassengerMobileApp
              state={robot.state} telemetry={robot.telemetry}
              passenger={robot.passenger} pathProgress={robot.pathProgress}
              currentNode={robot.currentNode} startJourney={robot.startJourney}
              resetRobot={robot.resetRobot}
            />
          )}

          {/* 1. Operations Command / System Overview */}
          {role !== 'passenger' && activeTab === 'command' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <StateMachinePanel state={robot.state} />
              <div style={{ display: 'grid', gridTemplateColumns: '295px 1fr 295px', gap: '16px', alignItems: 'start' }}>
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
                  {/* Localization status card */}
                  <div className="ops-card card-accent-teal animate-in">
                    <div className="ops-card-header">
                      <div className="ops-card-title">
                        <span className="pulse-dot pulse-teal" />
                        LOCALIZATION STATUS
                      </div>
                      <span className="badge-pill badge-teal">TRILATERATION</span>
                    </div>
                    <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div>
                        <div className="type-label" style={{ marginBottom: '3px' }}>CURRENT NODE</div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#111827' }}>
                          {robot.currentNode?.label || 'South Gate (Dock)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#0D9488', fontWeight: 700, marginTop: '2px' }}>
                          ZONE: {robot.currentNode?.zone || 'Concourse Zone A'}
                        </div>
                      </div>
                      {robot.nextNode && (
                        <div style={{ paddingTop: '8px', borderTop: '1px solid var(--outline)' }}>
                          <div className="type-label" style={{ marginBottom: '3px' }}>NEXT WAYPOINT</div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#16A34A' }}>
                            → {robot.nextNode.label}
                          </div>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                        <div className="badge-pill badge-teal" style={{ fontSize: '0.62rem' }}>BLE × 3 BEACONS</div>
                        <div className="badge-pill badge-blue" style={{ fontSize: '0.62rem' }}>ERR &lt; 0.45m</div>
                      </div>
                    </div>
                  </div>

                  <AlertLog alerts={robot.alerts.slice(0, 5)} />
                </div>
              </div>

              {/* Exact Flybuy Analytics, Activities & Traffic Overview */}
              <AnalyticsOverview />
            </div>
          )}

          {/* Dedicated Indoor SLAM-Lite View */}
          {role !== 'passenger' && activeTab === 'slam' && (
            <SlamMapPanel telemetry={robot.telemetry} position={robot.position} state={robot.state} />
          )}

          {/* Dedicated Dashboard-Only Battery Health View */}
          {role !== 'passenger' && activeTab === 'battery' && (
            <BatteryHealthPanel telemetry={robot.telemetry} state={robot.state} />
          )}

          {/* Dedicated Analytics View */}
          {role !== 'passenger' && activeTab === 'analytics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="ops-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E2532' }}>Analytics & Fleet Performance</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Live passenger traffic, activity events, and station revenue estimation</div>
                </div>
                <span className="badge-pill badge-pink">METRICS LIVE</span>
              </div>
              <AnalyticsOverview />
            </div>
          )}

          {/* 2. Mission Manager */}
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

          {/* 4. Manual Override */}
          {role !== 'passenger' && activeTab === 'manual' && (
            <ManualControlPanel
              state={robot.state} telemetry={robot.telemetry}
              triggerEStop={robot.triggerEStop} resumeFromEStop={robot.resumeFromEStop}
            />
          )}

          {/* 5. Luggage Module */}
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
              <div className="ops-card card-accent-indigo">
                <div className="ops-card-header">
                  <div className="ops-card-title">KALMAN FILTER — RSSI SMOOTHING</div>
                  <span className="badge-pill badge-indigo">RECURSIVE LQE</span>
                </div>
                <div className="ops-card-body" style={{ fontSize: '0.8rem', color: '#475569', lineHeight: '1.7' }}>
                  <p>
                    Raw BLE RSSI readings are smoothed via a 1D Kalman filter running on the
                    <strong style={{ color: '#7C4DFF' }}> ESP32-S3 (LilyGO T-Display-S3)</strong> to
                    suppress indoor RF multipath reflections:
                  </p>
                  <div style={{
                    margin: '12px 0', padding: '14px',
                    background: '#F8FAFC',
                    border: '1px solid var(--accent-indigo-border)',
                    borderRadius: '8px',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.76rem', color: '#4F46E5', lineHeight: '2',
                  }}>
                    1. Innovation Gain: K_k = P_(k-1) / (P_(k-1) + R)<br />
                    2. Updated State: x̂_k = x̂_(k-1) + K_k · (z_k - x̂_(k-1))<br />
                    3. Error Covariance: P_k = (1 - K_k) · P_(k-1) + Q
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="badge-pill badge-indigo" style={{ fontSize: '0.65rem' }}>Q = 0.5 dBm²</span>
                    <span className="badge-pill badge-indigo" style={{ fontSize: '0.65rem' }}>R = 5.0 dBm²</span>
                    <span className="badge-pill badge-green" style={{ fontSize: '0.65rem' }}>Error &lt; 0.45 m</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. Calibration Panel */}
          {role !== 'passenger' && activeTab === 'calibration' && (
            <CalibrationPanel bleBeacons={robot.bleBeacons} />
          )}

          {/* 10. Firmware Update */}
          {role !== 'passenger' && activeTab === 'firmware' && <FirmwareUpdate />}

          {/* 11. Incident Audit */}
          {role !== 'passenger' && activeTab === 'alerts' && (
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
              <AlertLog alerts={robot.alerts} />
            </div>
          )}

        </main>

        {/* Footer */}
        <footer style={{
          background: '#FFFFFF',
          borderTop: '1px solid var(--outline)',
          padding: '10px 24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontSize: '0.68rem', color: '#64748B', flexWrap: 'wrap', gap: '8px',
        }}>
          <span>
            CENTRE FOR RAILWAY INFORMATION SYSTEMS (CRIS) · ROBOT OPS MONITORING SYSTEM
          </span>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span className="font-mono" style={{ color: '#334155', fontWeight: 600 }}>
              STM32 NUCLEO-F401RE + LilyGO T-Display-S3 / ESP32-S3 · MERN Stack
            </span>
            <span style={{ color: '#CBD5E1' }}>|</span>
            <span>Team G42 · ECE · KARE</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
