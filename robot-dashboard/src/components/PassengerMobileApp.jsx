import React, { useState } from 'react';

/**
 * PassengerMobileApp — Full mobile companion app rendered inside a phone frame mockup.
 * Screens: Welcome → Destination Selector → Mission Status → Luggage → Settings/Help
 */

const DESTINATIONS = [
  { id: 'pf1', name: 'Platform 1', zone: 'East Wing', distance: '180m', eta: '3 min' },
  { id: 'pf3', name: 'Platform 3', zone: 'Central', distance: '120m', eta: '2 min' },
  { id: 'pf5', name: 'Platform 5', zone: 'West Wing', distance: '250m', eta: '4 min' },
  { id: 'pf7', name: 'Platform 7', zone: 'Far West', distance: '320m', eta: '5 min' },
  { id: 'exit_south', name: 'South Gate Exit', zone: 'Concourse', distance: '80m', eta: '1 min' },
  { id: 'exit_north', name: 'North Gate Exit', zone: 'Concourse', distance: '150m', eta: '2 min' },
  { id: 'lounge', name: 'Waiting Lounge', zone: 'Central', distance: '60m', eta: '1 min' },
  { id: 'restroom', name: 'Restrooms', zone: 'East Wing', distance: '90m', eta: '1 min' },
];

export default function PassengerMobileApp({ state, telemetry, passenger, pathProgress, currentNode, startJourney, resetRobot }) {
  const [screen, setScreen] = useState('welcome'); // welcome | destination | status | luggage | settings
  const [selectedDest, setSelectedDest] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lang, setLang] = useState('EN');
  const [luggageLatched, setLuggageLatched] = useState(true);

  const filteredDests = DESTINATIONS.filter(d =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.zone.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isActive = state === 'NAVIGATE' || state === 'LOAD' || state === 'PLAN';
  const luggageWeight = (telemetry.luggageWeight ?? 0).toFixed(1);

  // Auto-switch to status screen when mission starts
  if (isActive && screen === 'destination') {
    // Will switch on next render
  }

  const handleRequestRobot = () => {
    if (!selectedDest) return;
    startJourney('12626', 'S3');
    setScreen('status');
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-4) 0' }}>
      <div className="phone-frame">
        <div className="phone-notch" />

        {/* ===================== WELCOME SCREEN ===================== */}
        {screen === 'welcome' && (
          <div style={{ padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '520px', textAlign: 'center', gap: 'var(--space-5)' }}>
            
            {/* Brand */}
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #EC3B77, #7C4DFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', boxShadow: '0 8px 24px rgba(236,59,119,0.3)', border: '2.5px solid #FFFFFF' }}>
                <span style={{ fontSize: '2.2rem' }}>🤖</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--text-display)' }}>
                IRCTC RailBot
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-label)', marginTop: 'var(--space-1)' }}>
                Autonomous Passenger Assistance
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.6, maxWidth: '280px' }}>
              Need help finding your platform or carrying luggage? Our robot assistant will escort you safely through the station.
            </div>

            <button className="btn btn-filled" style={{ width: '100%', padding: 'var(--space-4)', fontSize: '1rem', fontWeight: 800 }}
              onClick={() => setScreen('destination')}>
              🚉 Request Robot Assistance
            </button>

            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              {['EN', 'HI', 'TA'].map(l => (
                <button key={l} className={`role-chip ${lang === l ? 'active' : ''}`}
                  onClick={() => setLang(l)} style={{ minHeight: '32px', padding: '4px 12px', fontSize: '0.75rem' }}>
                  {l === 'EN' ? 'English' : l === 'HI' ? 'हिंदी' : 'தமிழ்'}
                </button>
              ))}
            </div>

            <div style={{ fontSize: '0.7rem', color: 'var(--text-caption)', marginTop: 'var(--space-2)' }}>
              Indian Railways · CRIS · NDLS Station
            </div>
          </div>
        )}

        {/* ===================== DESTINATION SELECTOR ===================== */}
        {screen === 'destination' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '540px' }}>
            
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #EC3B77, #7C4DFF)', padding: 'var(--space-3) var(--space-4)', borderBottom: '2px solid rgba(255,255,255,0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={() => setScreen('welcome')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.2rem' }}>←</button>
                <span style={{ fontWeight: 800, color: '#fff' }}>Select Destination</span>
                <div style={{ width: '24px' }} />
              </div>
            </div>

            {/* Search */}
            <div style={{ padding: 'var(--space-3) var(--space-4)' }}>
              <input
                className="input-field" placeholder="Search platform, gate, or zone..."
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ fontSize: '0.82rem' }}
              />
            </div>

            {/* Destination List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '0 var(--space-4)' }}>
              {filteredDests.map(d => {
                const isSelected = selectedDest?.id === d.id;
                return (
                  <div key={d.id} onClick={() => setSelectedDest(d)} style={{
                    padding: 'var(--space-3)', marginBottom: 'var(--space-2)',
                    background: isSelected ? 'rgba(212,148,74,0.12)' : 'var(--surface-container-low)',
                    border: `1px solid ${isSelected ? 'var(--signal-blue)' : 'var(--outline)'}`,
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', transition: 'all 0.2s ease',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: isSelected ? 'var(--signal-blue)' : 'var(--text-title)', fontSize: '0.88rem' }}>
                          📍 {d.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-caption)', marginTop: '2px' }}>
                          {d.zone} · {d.distance}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="font-mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8CC998' }}>~{d.eta}</div>
                        {isSelected && <span style={{ fontSize: '0.75rem', color: 'var(--signal-blue)' }}>✓</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Request Button */}
            <div style={{ padding: 'var(--space-3) var(--space-4)', borderTop: '1px solid var(--outline)' }}>
              <button className="btn btn-filled" style={{ width: '100%', padding: 'var(--space-3)', fontWeight: 800 }}
                disabled={!selectedDest} onClick={handleRequestRobot}>
                {selectedDest ? `🚀 Request Robot to ${selectedDest.name}` : 'Select a destination'}
              </button>
            </div>
          </div>
        )}

        {/* ===================== MISSION STATUS (LIVE TRACKING) ===================== */}
        {screen === 'status' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '540px' }}>

            {/* Status Header */}
            <div style={{ background: 'linear-gradient(135deg, #EC3B77, #7C4DFF)', padding: 'var(--space-3) var(--space-4)', borderBottom: '2px solid rgba(255,255,255,0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="pulse-dot pulse-green" /> Live Escort Tracking
                </span>
                <span className="badge-pill badge-green" style={{ fontSize: '0.65rem' }}>{state}</span>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              
              {/* Map placeholder */}
              <div style={{
                height: '160px', background: 'var(--surface-container-low)',
                borderRadius: 'var(--radius-sm)', border: '1px solid var(--outline)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="280" height="140" viewBox="0 0 280 140">
                  <rect width="280" height="140" rx="4" fill="var(--surface-container-lowest)" />
                  <line x1="30" y1="70" x2="250" y2="70" stroke="var(--outline)" strokeWidth="2" />
                  {/* Waypoints */}
                  <circle cx="30" cy="70" r="6" fill="#8CC998" stroke="#6BA878" strokeWidth="1.5" />
                  <circle cx="100" cy="70" r="5" fill={pathProgress > 30 ? '#8CC998' : 'var(--surface-container-high)'} stroke="var(--outline)" strokeWidth="1" />
                  <circle cx="170" cy="70" r="5" fill={pathProgress > 60 ? '#8CC998' : 'var(--surface-container-high)'} stroke="var(--outline)" strokeWidth="1" />
                  <circle cx="250" cy="70" r="8" fill={pathProgress >= 100 ? '#8CC998' : 'var(--surface-container-high)'} stroke={pathProgress >= 100 ? '#6BA878' : '#D49E48'} strokeWidth="2" />
                  {/* Robot position */}
                  <circle cx={30 + (220 * pathProgress / 100)} cy="70" r="10" fill="rgba(212,148,74,0.28)" stroke="#D4944A" strokeWidth="2" />
                  <circle cx={30 + (220 * pathProgress / 100)} cy="70" r="4" fill="#D4944A" />
                  {/* Labels */}
                  <text x="30" y="95" textAnchor="middle" fill="var(--text-caption)" fontSize="8">Start</text>
                  <text x="250" y="95" textAnchor="middle" fill="var(--ir-gold)" fontSize="8" fontWeight="700">Coach S3</text>
                  <text x={30 + (220 * pathProgress / 100)} y="50" textAnchor="middle" fill="var(--signal-blue)" fontSize="8" fontWeight="700">🤖 Robot</text>
                </svg>
              </div>

              {/* ETA & Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-2)', textAlign: 'center' }}>
                <div className="metric-card" style={{ padding: 'var(--space-2)' }}>
                  <div className="metric-label" style={{ fontSize: '0.6rem' }}>ETA</div>
                  <div className="font-mono" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#8CC998' }}>
                    {Math.max(0, Math.round((100 - pathProgress) * 0.12))} min
                  </div>
                </div>
                <div className="metric-card" style={{ padding: 'var(--space-2)' }}>
                  <div className="metric-label" style={{ fontSize: '0.6rem' }}>DISTANCE</div>
                  <div className="font-mono" style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--signal-blue)' }}>
                    {Math.max(0, Math.round((100 - pathProgress) * 2.5))}m
                  </div>
                </div>
                <div className="metric-card" style={{ padding: 'var(--space-2)' }}>
                  <div className="metric-label" style={{ fontSize: '0.6rem' }}>BATTERY</div>
                  <div className="font-mono" style={{ fontSize: '1.1rem', fontWeight: 800, color: telemetry.batteryPercent > 30 ? '#8CC998' : '#E07E7E' }}>
                    {telemetry.batteryPercent}%
                  </div>
                </div>
              </div>

              {/* Progress */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 'var(--space-1)' }}>
                  <span style={{ color: 'var(--text-label)' }}>Route Progress</span>
                  <span className="font-mono" style={{ color: '#8CC998' }}>{pathProgress}%</span>
                </div>
                <div className="progress-track" style={{ height: '8px' }}>
                  <div className="progress-fill progress-fill-green" style={{ width: `${pathProgress}%` }} />
                </div>
              </div>

              {/* Current Location */}
              <div className="metric-card">
                <div className="metric-label">CURRENT LOCATION</div>
                <div style={{ fontWeight: 700, color: 'var(--text-title)', marginTop: '2px' }}>
                  📍 {currentNode?.label || 'South Gate'}
                </div>
                <div className="metric-sub">Zone: {currentNode?.zone || 'Concourse'}</div>
              </div>

              {/* Luggage Status */}
              <div className="metric-card" style={{ borderColor: 'var(--signal-green-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>🔒 LUGGAGE SECURE</div>
                    <div style={{ fontWeight: 700, color: 'var(--text-title)', marginTop: '2px' }}>
                      {luggageWeight} kg (2 bags)
                    </div>
                  </div>
                  <span className="badge-pill badge-green" style={{ fontSize: '0.65rem' }}>ARMED</span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
                <button className="btn btn-tonal" onClick={() => setScreen('luggage')}>
                  🧳 Luggage
                </button>
                <button className="btn btn-danger" style={{ fontSize: '0.78rem' }} onClick={() => { resetRobot(); setScreen('welcome'); }}>
                  ✕ Cancel Trip
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================== LUGGAGE ATTACH/RELEASE ===================== */}
        {screen === 'luggage' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '540px' }}>
            <div style={{ background: 'linear-gradient(135deg, #2B3445, #1E2532)', padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--outline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <button onClick={() => setScreen('status')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.2rem' }}>←</button>
                <span style={{ fontWeight: 800, color: '#fff' }}>Luggage Bay</span>
              </div>
            </div>

            <div style={{ flex: 1, padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-4)', textAlign: 'center' }}>
              
              <div style={{ fontSize: '3.5rem' }}>{luggageLatched ? '🔒' : '🔓'}</div>
              
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-display)' }}>
                  Cargo Bay is {luggageLatched ? 'Locked' : 'Open'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', marginTop: 'var(--space-1)' }}>
                  Weight: {luggageWeight} kg
                </div>
              </div>

              {!luggageLatched && (
                <div style={{ padding: 'var(--space-3)', background: 'var(--signal-amber-bg)', border: '1px solid var(--signal-amber-border)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: '#E6B86A', width: '100%' }}>
                  ⚠️ Please step aside before closing the cargo bay latch.
                </div>
              )}

              <button
                className={`btn ${luggageLatched ? 'btn-filled' : 'btn-success'}`}
                style={{ width: '100%', padding: 'var(--space-4)', fontSize: '1rem' }}
                onClick={() => setLuggageLatched(!luggageLatched)}
              >
                {luggageLatched ? '🔓 Open Cargo Bay' : '🔒 Close & Lock'}
              </button>

              <div className="type-caption" style={{ lineHeight: 1.6, maxWidth: '280px' }}>
                Place your luggage on the robot tray before locking. The load cell sensor will verify the weight. An alarm sounds if luggage is removed during transit.
              </div>
            </div>
          </div>
        )}

        {/* ===================== SETTINGS / HELP ===================== */}
        {screen === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '540px' }}>
            <div style={{ background: 'var(--surface-container-low)', padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--outline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <button onClick={() => setScreen('welcome')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.2rem' }}>←</button>
                <span style={{ fontWeight: 800, color: '#fff' }}>Settings & Help</span>
              </div>
            </div>
            <div style={{ flex: 1, padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                { label: 'Language', value: lang === 'EN' ? 'English' : lang === 'HI' ? 'हिंदी' : 'தமிழ்' },
                { label: 'Sound Alerts', value: 'Enabled' },
                { label: 'High Contrast Mode', value: 'Off' },
                { label: 'Text Size', value: 'Normal' },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3)', background: 'var(--surface-container-low)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--outline)' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-title)' }}>{s.label}</span>
                  <span style={{ color: 'var(--signal-blue)', fontWeight: 600 }}>{s.value} ›</span>
                </div>
              ))}

              <div style={{ marginTop: 'auto', textAlign: 'center' }}>
                <div className="type-caption">Indian Railways · CRIS · v2.4.1</div>
                <div className="type-caption" style={{ marginTop: 'var(--space-1)' }}>Need help? Call 139 (Railway Enquiry)</div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Nav Bar */}
        <div style={{
          display: 'flex', borderTop: '1px solid var(--outline)',
          background: 'var(--surface-container-low)',
        }}>
          {[
            { id: 'welcome', icon: '🏠', label: 'Home' },
            { id: 'destination', icon: '📍', label: 'Destination' },
            { id: 'status', icon: '🤖', label: 'Status' },
            { id: 'luggage', icon: '🧳', label: 'Luggage' },
            { id: 'settings', icon: '⚙️', label: 'Settings' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setScreen(tab.id)} style={{
              flex: 1, padding: '8px 4px', background: 'none', border: 'none',
              cursor: 'pointer', textAlign: 'center', minHeight: 'var(--touch-target)',
              color: screen === tab.id ? 'var(--signal-blue)' : 'var(--text-caption)',
              transition: 'color 0.2s ease',
            }}>
              <div style={{ fontSize: '1.1rem' }}>{tab.icon}</div>
              <div style={{ fontSize: '0.6rem', fontWeight: 700, marginTop: '2px' }}>{tab.label}</div>
            </button>
          ))}
        </div>

        <div className="phone-home-bar" />
      </div>
    </div>
  );
}
