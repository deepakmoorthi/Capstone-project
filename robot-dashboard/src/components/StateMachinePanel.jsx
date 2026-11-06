import React from 'react';

const STATE_CONFIG = {
  IDLE: { label: 'IDLE (DOCKED)', badge: 'badge-gray', rtos: 'vSupervisorTask', priority: 'Priority 1 (Low)', desc: 'Unit parked at South Gate Charge Dock. Battery standby. Ready for dispatch.' },
  LOAD: { label: 'PASSENGER BOARDING', badge: 'badge-blue', rtos: 'vLoadCellTask', priority: 'Priority 2 (Normal)', desc: 'Passenger placing luggage on load tray. HX711 tare calibration in progress.' },
  PLAN: { label: 'ROUTE COMPUTATION', badge: 'badge-blue', rtos: 'vNavPlanningTask', priority: 'Priority 3 (Elevated)', desc: 'A* pathfinding algorithm calculating optimal non-congested track route.' },
  NAVIGATE: { label: 'IN TRANSIT (GUIDING)', badge: 'badge-green', rtos: 'vMotorPIDTask', priority: 'Priority 4 (High)', desc: 'Autonomous guidance active. Dual closed-loop motor PID. 50Hz ultrasound scanning.' },
  ARRIVE: { label: 'ARRIVED AT DESTINATION', badge: 'badge-gold', rtos: 'vAudioVisionTask', priority: 'Priority 2 (Normal)', desc: 'Target platform coach reached. Multilingual departure announcement broadcast active.' },
  RETURN: { label: 'RETURNING TO DOCK', badge: 'badge-amber', rtos: 'vReturnTransitTask', priority: 'Priority 3 (Elevated)', desc: 'Passenger disembarked. Unit returning along reverse topological route to docking bay.' },
  ESTOP: { label: 'EMERGENCY HALT (E-STOP)', badge: 'badge-red', rtos: 'vEmergencySafetyISR', priority: 'Priority MAX (ISR)', desc: 'Safety interlock triggered by ultrasonic obstruction detection (<25cm) or operator.' },
};

const STEPS = ['IDLE', 'LOAD', 'PLAN', 'NAVIGATE', 'ARRIVE', 'RETURN'];

export default function StateMachinePanel({ state }) {
  const current = STATE_CONFIG[state] || STATE_CONFIG.IDLE;
  const currentIdx = STEPS.indexOf(state);

  return (
    <div className="ops-card">
      <div className="ops-card-header">
        <div className="ops-card-title">
          <span className={`status-indicator ${state === 'NAVIGATE' ? 'pulse-green' : state === 'ESTOP' ? 'pulse-red' : 'pulse-cyan'}`} />
          ROBOT FINITE STATE MACHINE (FSM) & RTOS MONITOR
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>RTOS Task:</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: '#38bdf8' }}>{current.rtos}</span>
          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({current.priority})</span>
          <span className={`badge-pill ${current.badge}`}>{current.label}</span>
        </div>
      </div>

      <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ fontSize: '0.82rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <strong style={{ color: '#38bdf8' }}>State Context:</strong>
          <span>{current.desc}</span>
        </div>

        {/* Step Progression Bar with modern glow */}
        <div style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', padding: '10px 0' }}>
          {STEPS.map((s, idx) => {
            const isCurrent = s === state;
            const isCompleted = currentIdx > idx;

            return (
              <React.Fragment key={s}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: isCurrent ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : isCompleted ? '#166534' : 'rgba(255, 255, 255, 0.05)',
                    color: isCurrent || isCompleted ? '#ffffff' : '#64748b',
                    border: `2px solid ${isCurrent ? '#38bdf8' : isCompleted ? '#22c55e' : 'rgba(255, 255, 255, 0.12)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    fontFamily: "'JetBrains Mono', monospace",
                    boxShadow: isCurrent ? '0 0 16px rgba(56, 189, 248, 0.5)' : 'none',
                    transition: 'all 0.3s ease',
                  }}>
                    {isCompleted ? '✓' : idx + 1}
                  </div>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: isCurrent ? 800 : 600,
                    color: isCurrent ? '#38bdf8' : isCompleted ? '#4ade80' : '#64748b',
                  }}>
                    {s}
                  </span>
                </div>

                {idx < STEPS.length - 1 && (
                  <div style={{
                    flex: 1,
                    minWidth: '24px',
                    height: '3px',
                    background: isCompleted ? '#22c55e' : 'rgba(255, 255, 255, 0.1)',
                    margin: '0 8px',
                    borderRadius: '2px',
                    boxShadow: isCompleted ? '0 0 8px rgba(34, 197, 94, 0.4)' : 'none',
                  }} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {state === 'ESTOP' && (
          <div style={{
            padding: '12px 16px',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '8px',
            color: '#f87171',
            fontSize: '0.82rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)',
          }}>
            <span style={{ fontSize: '1.4rem' }}>🛑</span>
            <div>
              <div style={{ fontWeight: 800 }}>OBSTRUCTION SAFETY INTERLOCK ENGAGED</div>
              <div style={{ fontSize: '0.75rem', color: '#fca5a5', marginTop: '2px' }}>
                Ultrasound sensor detects obstacle within 25 cm. Dual L298N H-bridges tristated until cleared.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
