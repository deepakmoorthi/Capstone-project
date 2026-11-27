import React, { useState, useEffect } from 'react';

const STATE_CONFIG = {
  IDLE: {
    label: 'IDLE (DOCKED)',
    badge: 'badge-gray',
    accent: 'card-accent-gold',
    color: '#9A9086',
    rtos: 'vSupervisorTask',
    priority: 'Priority 1 (Low)',
    cpuPct: 12,
    estDuration: 'Standby',
    desc: 'Unit parked at South Gate Charge Dock. Battery standby. Ready for dispatch.',
  },
  LOAD: {
    label: 'PASSENGER BOARDING',
    badge: 'badge-teal',
    accent: 'card-accent-teal',
    color: '#5E9E8B',
    rtos: 'vLoadCellTask',
    priority: 'Priority 2 (Normal)',
    cpuPct: 24,
    estDuration: '~15 s',
    desc: 'Passenger placing luggage on load tray. HX711 tare calibration in progress.',
  },
  PLAN: {
    label: 'ROUTE COMPUTATION',
    badge: 'badge-indigo',
    accent: 'card-accent-violet',
    color: '#B8866B',
    rtos: 'vNavPlanningTask',
    priority: 'Priority 3 (Elevated)',
    cpuPct: 48,
    estDuration: '< 1 s',
    desc: 'A* pathfinding algorithm calculating optimal accessible route on ESP32-S3.',
  },
  NAVIGATE: {
    label: 'IN TRANSIT (GUIDING)',
    badge: 'badge-green',
    accent: 'card-accent-green',
    color: '#6BA878',
    rtos: 'vMotorPIDTask',
    priority: 'Priority 4 (High)',
    cpuPct: 68,
    estDuration: '~90 s',
    desc: 'Autonomous guidance active. Dual closed-loop motor PID. 50Hz ultrasound scanning.',
  },
  ARRIVE: {
    label: 'ARRIVED AT DESTINATION',
    badge: 'badge-gold',
    accent: 'card-accent-gold',
    color: '#D49E48',
    rtos: 'vAudioVisionTask',
    priority: 'Priority 2 (Normal)',
    cpuPct: 31,
    estDuration: '~12 s',
    desc: 'Target platform coach reached. DFPlayer Mini multilingual departure broadcast active.',
  },
  RETURN: {
    label: 'RETURNING TO DOCK',
    badge: 'badge-amber',
    accent: 'card-accent-amber',
    color: '#D4944A',
    rtos: 'vReturnTransitTask',
    priority: 'Priority 3 (Elevated)',
    cpuPct: 54,
    estDuration: '~75 s',
    desc: 'Passenger disembarked. Unit returning along reverse topological route to docking bay.',
  },
  ESTOP: {
    label: 'EMERGENCY HALT (E-STOP)',
    badge: 'badge-red',
    accent: 'card-accent-red',
    color: '#C95B5B',
    rtos: 'vEmergencySafetyISR',
    priority: 'Priority MAX (ISR)',
    cpuPct: 95,
    estDuration: 'LOCKED',
    desc: 'Safety interlock triggered by ultrasonic obstruction detection (<25cm) or operator.',
  },
};

const STEPS = [
  { id: 'IDLE', color: '#9A9086' },
  { id: 'LOAD', color: '#5E9E8B' },
  { id: 'PLAN', color: '#B8866B' },
  { id: 'NAVIGATE', color: '#6BA878' },
  { id: 'ARRIVE', color: '#D49E48' },
  { id: 'RETURN', color: '#D4944A' },
];

export default function StateMachinePanel({ state }) {
  const current = STATE_CONFIG[state] || STATE_CONFIG.IDLE;
  const currentIdx = STEPS.findIndex(s => s.id === state);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    const timer = setInterval(() => setElapsedSec(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  const pulseClass = state === 'NAVIGATE'
    ? 'pulse-green'
    : state === 'ESTOP'
      ? 'pulse-red'
      : state === 'ARRIVE'
        ? 'pulse-amber'
        : 'pulse-blue';

  return (
    <div className={`ops-card ${current.accent}`}>
      <div className="ops-card-header">
        <div className="ops-card-title">
          <span className={`pulse-dot ${pulseClass}`} />
          ROBOT FINITE STATE MACHINE (FSM) &amp; RTOS MONITOR
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge-pill badge-gray" style={{ fontSize: '0.65rem' }}>
            ⏱ {elapsedSec}s / {current.estDuration}
          </span>
          <span className="font-mono" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#EC3B77' }}>
            {current.rtos}
          </span>
          <span style={{ fontSize: '0.68rem', color: '#64748B' }}>({current.priority})</span>
          <span className={`badge-pill ${current.badge}`}>{current.label}</span>
        </div>
      </div>

      <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ fontSize: '0.8rem', color: '#334155', display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
            <strong style={{ color: current.color }}>State Context:</strong>
            <span>{current.desc}</span>
          </div>

          {/* RTOS CPU Utilization bar */}
          <div style={{ minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', fontWeight: 700 }}>
              <span style={{ color: '#64748B' }}>STM32 RTOS TASK LOAD</span>
              <span className="font-mono" style={{ color: current.cpuPct > 80 ? '#DC2626' : '#EC3B77' }}>{current.cpuPct}%</span>
            </div>
            <div className="progress-track" style={{ height: '6px' }}>
              <div
                className={`progress-fill ${current.cpuPct > 80 ? 'progress-fill-red' : 'progress-fill-blue'}`}
                style={{ width: `${current.cpuPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Distinct colored Step Progression Bar */}
        <div style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', padding: '6px 0' }}>
          {STEPS.map((step, idx) => {
            const isCurrent = step.id === state;
            const isCompleted = currentIdx > idx;
            const isEstop = state === 'ESTOP';

            return (
              <React.Fragment key={step.id}>
                <div className="fsm-step">
                  <div
                    className={`fsm-step-circle ${isEstop ? 'estop' : isCurrent ? 'current' : isCompleted ? 'completed' : 'pending'}`}
                    style={
                      isCurrent && !isEstop
                        ? {
                            background: step.color,
                            borderColor: step.color,
                            color: '#FFFFFF',
                          }
                        : isCompleted
                          ? { borderColor: step.color, color: step.color, background: `${step.color}18` }
                          : {}
                    }
                  >
                    {isCompleted ? '✓' : idx + 1}
                  </div>
                  <span
                    className="fsm-step-label"
                    style={{
                      color: isCurrent ? step.color : isCompleted ? '#1E2532' : '#94A3B8',
                    }}
                  >
                    {step.id}
                  </span>
                </div>

                {idx < STEPS.length - 1 && (
                  <div
                    className={`fsm-connector ${isCompleted ? 'done' : 'pending'}`}
                    style={isCompleted ? { background: step.color } : {}}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {state === 'ESTOP' && (
          <div style={{
            padding: '12px 16px',
            background: 'var(--signal-red-bg)',
            border: '1px solid var(--signal-red-border)',
            borderRadius: '8px',
            color: '#B91C1C',
            fontSize: '0.8rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <span style={{ fontSize: '1.4rem' }}>🛑</span>
            <div>
              <div style={{ fontWeight: 800 }}>OBSTRUCTION SAFETY INTERLOCK ENGAGED</div>
              <div style={{ fontSize: '0.74rem', color: '#7F1D1D', marginTop: '2px' }}>
                Ultrasound sensor detects obstacle within 25 cm. Dual L298N H-bridges tristated until cleared.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
