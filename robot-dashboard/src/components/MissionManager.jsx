import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

const SAMPLE_MISSIONS = [
  { id: 'M-001', origin: 'South Gate Dock', destination: 'Platform 5 · Coach S3', train: '#12626 Kerala Express', passenger: 'Mrs. Kavita Sundaram', status: 'COMPLETED', scheduled: '15:42', duration: '4:18', priority: 'HIGH' },
  { id: 'M-002', origin: 'Concourse Hall', destination: 'Platform 3 · Coach A2', train: '#22119 Chennai Central Express', passenger: 'Dr. Rajesh Mukherjee', status: 'COMPLETED', scheduled: '14:15', duration: '3:52', priority: 'NORMAL' },
  { id: 'M-003', origin: 'Ticket Counter', destination: 'Platform 7 · Coach S1', train: '#17229 Sabari Express', passenger: 'Mrs. Meera Patel', status: 'COMPLETED', scheduled: '13:05', duration: '5:10', priority: 'HIGH' },
];

export default function MissionManager({ state, passenger, pathProgress, startJourney, triggerEStop, resetRobot }) {
  const [missions, setMissions] = useState(SAMPLE_MISSIONS);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newDest, setNewDest] = useState('Platform 5');
  const [newCoach, setNewCoach] = useState('S3');
  const [newTrain, setNewTrain] = useState('12626');

  useEffect(() => {
    api.getMissions()
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setMissions(data.map(m => ({ ...m, id: m.missionId || m.id })));
        }
      })
      .catch(() => {});
  }, [state]);

  const statusBadge = {
    COMPLETED: 'badge-green',
    IN_PROGRESS: 'badge-blue',
    QUEUED: 'badge-amber',
    CANCELLED: 'badge-red',
    FAILED: 'badge-red',
  };

  const activeMission = passenger ? {
    id: `M-${String(missions.length + 1).padStart(3, '0')}`,
    origin: 'South Gate Dock',
    destination: `Platform 5 · Coach ${passenger.coachId}`,
    train: `#${passenger.trainNo}`,
    passenger: 'Current Passenger',
    status: state === 'ARRIVE' ? 'COMPLETED' : 'IN_PROGRESS',
    scheduled: 'NOW',
    duration: `${pathProgress}% complete`,
    priority: 'HIGH',
  } : null;

  const handleNewMission = () => {
    startJourney(newTrain, newCoach);
    setShowNewForm(false);
  };

  const allMissions = activeMission ? [activeMission, ...missions] : missions;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

      {/* Header Controls */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="pulse-dot pulse-blue" />
            MISSION DISPATCH & QUEUE MANAGER
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <span className="badge-pill badge-green">{missions.filter(m => m.status === 'COMPLETED').length} COMPLETED</span>
            <span className="badge-pill badge-blue">{activeMission ? '1 ACTIVE' : '0 ACTIVE'}</span>
          </div>
        </div>

        <div className="ops-card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div className="type-body">
            Manage scheduled and live passenger escort missions. Assign origin/destination, start/stop, and monitor completion.
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {state === 'IDLE' && (
              <button className="btn btn-filled" onClick={() => setShowNewForm(!showNewForm)}>
                {showNewForm ? '✕ Cancel' : '+ New Mission'}
              </button>
            )}
            {(state === 'NAVIGATE' || state === 'LOAD' || state === 'PLAN') && (
              <button className="btn btn-danger" onClick={triggerEStop}>🛑 Emergency Halt</button>
            )}
            <button className="btn btn-tonal" onClick={resetRobot}>🔄 Reset to Dock</button>
          </div>
        </div>
      </div>

      {/* New Mission Form */}
      {showNewForm && (
        <div className="ops-card" style={{ borderColor: 'var(--signal-blue)' }}>
          <div className="ops-card-header">
            <div className="ops-card-title">CREATE NEW ESCORT MISSION</div>
          </div>
          <div className="ops-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
            <div>
              <label className="type-label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>Train Number</label>
              <select className="input-field" value={newTrain} onChange={e => setNewTrain(e.target.value)}>
                <option value="12626">#12626 Kerala Express (PF 5)</option>
                <option value="22119">#22119 Chennai Central (PF 3)</option>
                <option value="17229">#17229 Sabari Express (PF 7)</option>
              </select>
            </div>
            <div>
              <label className="type-label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>Target Coach</label>
              <select className="input-field" value={newCoach} onChange={e => setNewCoach(e.target.value)}>
                {['S1','S2','S3','S4','B1','B2','A1','G1'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="type-label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>Destination Platform</label>
              <input className="input-field" value={newDest} onChange={e => setNewDest(e.target.value)} placeholder="e.g. Platform 5" />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button className="btn btn-filled" style={{ width: '100%' }} onClick={handleNewMission}>
                🚀 Dispatch Mission
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Mission Progress */}
      {activeMission && (
        <div className="ops-card" style={{ borderColor: 'var(--signal-green-border)' }}>
          <div className="ops-card-header">
            <div className="ops-card-title">
              <span className="pulse-dot pulse-green" />
              ACTIVE ESCORT IN PROGRESS
            </div>
            <span className="badge-pill badge-green">{state}</span>
          </div>
          <div className="ops-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--text-body)' }}>Train #{passenger.trainNo} → Coach {passenger.coachId}</span>
              <strong className="font-mono" style={{ color: '#16A34A' }}>{pathProgress}%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill progress-fill-green" style={{ width: `${pathProgress}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Missions Table */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">MISSION HISTORY & QUEUE</div>
          <span className="badge-pill badge-gray">{allMissions.length} TOTAL</span>
        </div>
        <div className="ops-card-body" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                {['Mission ID', 'Origin', 'Destination', 'Train', 'Status', 'Time / Duration', 'Priority'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allMissions.map((m, idx) => (
                <tr key={m.id + idx}>
                  <td className="font-mono" style={{ fontWeight: 700, color: 'var(--signal-blue)' }}>{m.id}</td>
                  <td>{m.origin}</td>
                  <td style={{ fontWeight: 600 }}>{m.destination}</td>
                  <td className="font-mono">{m.train}</td>
                  <td><span className={`badge-pill ${statusBadge[m.status] || 'badge-gray'}`}>{m.status}</span></td>
                  <td className="font-mono">{m.scheduled} / {m.duration}</td>
                  <td>
                    <span className={`badge-pill ${m.priority === 'HIGH' ? 'badge-amber' : 'badge-gray'}`}>
                      {m.priority}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
