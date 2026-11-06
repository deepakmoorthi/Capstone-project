import React, { useState } from 'react';
import { IconTrain, IconCheckCircle, IconBot } from './Icons';

const SCHEDULED_TRAINS = [
  { no: '12626', name: 'Kerala Express', platform: 5, coaches: ['S1','S2','S3','S4','B1','B2','A1'], dep: '14:35', status: 'BOARDING' },
  { no: '22119', name: 'Chennai Central Express', platform: 3, coaches: ['S1','S2','S3','B1','A1'], dep: '15:10', status: 'ON TIME' },
  { no: '17229', name: 'Sabari Express', platform: 7, coaches: ['S1','S2','S3','G1'], dep: '16:45', status: 'EXPECTED' },
];

export default function ControlPanel({ state, passenger, pathProgress, startJourney, triggerEStop, resumeFromEStop, resetRobot }) {
  const [selectedTrainNo, setSelectedTrainNo] = useState('12626');
  const [selectedCoach, setSelectedCoach] = useState('S3');
  const [teleopAction, setTeleopAction] = useState(null);

  const selectedTrain = SCHEDULED_TRAINS.find(t => t.no === selectedTrainNo) || SCHEDULED_TRAINS[0];
  const isMissionActive = state === 'NAVIGATE' || state === 'ARRIVE' || state === 'RETURN' || state === 'LOAD' || state === 'PLAN';

  const handleNudge = (direction) => {
    setTeleopAction(`MANUAL NUDGE: ${direction}`);
    setTimeout(() => setTeleopAction(null), 1200);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Train Dispatch Box */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <IconTrain size={16} color="#38bdf8" />
            PASSENGER ASSIST DISPATCH
          </div>
          <span className="badge-pill badge-gold">STATION DESK</span>
        </div>

        <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          
          {/* Train Select */}
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: '8px', letterSpacing: '0.04em' }}>
              SCHEDULED TRAIN DISPATCH TARGET
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {SCHEDULED_TRAINS.map(t => {
                const isSelected = selectedTrain.no === t.no;
                return (
                  <button
                    key={t.no}
                    disabled={isMissionActive}
                    onClick={() => { setSelectedTrainNo(t.no); setSelectedCoach(t.coaches[0]); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)'}`,
                      borderRadius: '8px',
                      cursor: isMissionActive ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: isSelected ? '#38bdf8' : '#f8fafc' }}>
                        #{t.no} - {t.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'flex', gap: '8px', marginTop: '2px' }}>
                        <span>PF {t.platform}</span>
                        <span>•</span>
                        <span>Dep: {t.dep} IST</span>
                      </div>
                    </div>
                    <span className={`badge-pill ${t.status === 'BOARDING' ? 'badge-green' : 'badge-blue'}`} style={{ fontSize: '0.68rem' }}>
                      {t.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coach Select */}
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: '8px', letterSpacing: '0.04em' }}>
              TARGET COACH BERTH
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {selectedTrain.coaches.map(c => {
                const isCActive = selectedCoach === c;
                return (
                  <button
                    key={c}
                    disabled={isMissionActive}
                    onClick={() => setSelectedCoach(c)}
                    style={{
                      padding: '6px 14px',
                      background: isCActive ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'rgba(255, 255, 255, 0.05)',
                      color: isCActive ? '#ffffff' : '#cbd5e1',
                      border: `1px solid ${isCActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)'}`,
                      borderRadius: '6px',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      fontFamily: "'JetBrains Mono', monospace",
                      cursor: isMissionActive ? 'not-allowed' : 'pointer',
                      boxShadow: isCActive ? '0 0 12px rgba(56, 189, 248, 0.35)' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Job Progress */}
          {passenger && (
            <div style={{
              padding: '12px 14px',
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: '8px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700 }}>
                <span style={{ color: '#f8fafc' }}>MISSION: #{passenger.trainNo} ({passenger.coachId})</span>
                <span style={{ color: '#4ade80', fontFamily: "'JetBrains Mono', monospace" }}>{pathProgress}%</span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', marginTop: '8px', overflow: 'hidden' }}>
                <div style={{ width: `${pathProgress}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8 0%, #22c55e 100%)', transition: 'width 0.4s ease' }} />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
            {state === 'IDLE' && (
              <button
                className="btn-ops btn-ops-primary"
                onClick={() => startJourney(selectedTrainNo, selectedCoach)}
                style={{ width: '100%', padding: '12px' }}
              >
                <span>🚀 DISPATCH ROBOT TO COACH {selectedCoach}</span>
              </button>
            )}

            {state === 'ESTOP' && (
              <button
                className="btn-ops btn-ops-success"
                onClick={resumeFromEStop}
                style={{ width: '100%', padding: '12px' }}
              >
                <span>▶ CLEAR SAFETY HALT & RESUME</span>
              </button>
            )}

            {(isMissionActive || state === 'ESTOP') && (
              <button
                className="btn-ops btn-ops-danger"
                onClick={triggerEStop}
                disabled={state === 'ESTOP'}
                style={{ width: '100%', padding: '12px' }}
              >
                <span>🛑 EMERGENCY STOP (E-STOP)</span>
              </button>
            )}

            <button
              className="btn-ops btn-ops-secondary"
              onClick={resetRobot}
              style={{ width: '100%' }}
            >
              <span>🔄 RE-CALIBRATE & RETURN TO DOCK</span>
            </button>
          </div>

        </div>
      </div>

      {/* Manual Staff Teleoperation Nudge Pad */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <IconBot size={15} color="#38bdf8" />
            MANUAL OVERRIDE TELEOP
          </div>
          <span className="badge-pill badge-gray">JOYSTICK</span>
        </div>
        
        <div className="ops-card-body" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: '10px' }}>
            Closed-loop micro-adjustments for station porters
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', maxWidth: '180px', margin: '0 auto' }}>
            <div />
            <button onClick={() => handleNudge('FORWARD')} className="btn-ops btn-ops-secondary" style={{ padding: '8px' }}>▲</button>
            <div />
            <button onClick={() => handleNudge('LEFT')} className="btn-ops btn-ops-secondary" style={{ padding: '8px' }}>◀</button>
            <button onClick={() => handleNudge('STOP')} className="btn-ops btn-ops-danger" style={{ padding: '8px', fontSize: '0.7rem' }}>■</button>
            <button onClick={() => handleNudge('RIGHT')} className="btn-ops btn-ops-secondary" style={{ padding: '8px' }}>▶</button>
            <div />
            <button onClick={() => handleNudge('REVERSE')} className="btn-ops btn-ops-secondary" style={{ padding: '8px' }}>▼</button>
            <div />
          </div>

          {teleopAction && (
            <div style={{ marginTop: '10px', fontSize: '0.72rem', color: '#38bdf8', fontFamily: "'JetBrains Mono', monospace" }}>
              {teleopAction} (PID override)
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
