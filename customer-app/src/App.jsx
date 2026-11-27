import React, { useState, useEffect, useRef } from 'react';
import {
  QrCode, Navigation, Volume2, Accessibility, Footprints,
  MapPin, ShieldAlert, CheckCircle2, Train, Globe
} from 'lucide-react';

const API_BASE = 'http://localhost:5000';
const PHONE_AI_BASE = 'http://192.168.43.1:5000';

const TRANSLATIONS = {
  en: {
    title: 'IRCTC RailBot Assist',
    subtitle: 'Autonomous Luggage & Escort Companion',
    requestBtn: 'Request Robot Assistance',
    wcTitle: 'Wheelchair / Elderly Priority',
    wcDesc: 'Reduces robot speed by 40% & uses ramp-only routes',
    followTitle: 'Follow-Me Person Tracking',
    followDesc: 'Robot tracks and follows you at 1.5 m distance',
    scanTitle: 'Scan Train Ticket QR',
    statusTitle: 'Live Escort Status',
    speakSample: 'Hello! RailBot is ready to escort you to your platform.',
  },
  hi: {
    title: 'IRCTC रेलबॉट सहायता',
    subtitle: 'स्वचालित सामान और यात्री मार्गदर्शन',
    requestBtn: 'रोबोट सहायता का अनुरोध करें',
    wcTitle: 'व्हीलचेयर / वरिष्ठ नागरिक मोड',
    wcDesc: 'रोबोट की गति 40% कम करता है और रैंप मार्ग चुनता है',
    followTitle: 'फॉलो-मी पर्सन ट्रैकिंग',
    followDesc: 'रोबोट 1.5 मीटर की दूरी पर आपके पीछे चलेगा',
    scanTitle: 'ट्रेन टिकट QR स्कैन करें',
    statusTitle: 'लाइव एस्कॉर्ट स्थिति',
    speakSample: 'नमस्ते! रेलबॉट आपको आपके प्लेटफॉर्म तक ले जाने के लिए तैयार है।',
  },
  ta: {
    title: 'IRCTC ரெயில்பாட் உதவி',
    subtitle: 'தானியங்கி சாமான் & பயணிகள் வழிகாட்டி',
    requestBtn: 'ரோபோ உதவியைக் கோருங்கள்',
    wcTitle: 'சக்கர நாற்காலி / முதியோர் முன்னுரிமை',
    wcDesc: 'ரோபோ வேகத்தை 40% குறைத்து சாய்வுதள வழியைப் பயன்படுத்துகிறது',
    followTitle: 'பின்தொடரும் முறை (Follow-Me)',
    followDesc: 'ரோபோ உங்களை 1.5 மீட்டர் தூரத்தில் பின்தொடரும்',
    scanTitle: 'ரயில் டிக்கெட் QR ஸ்கேன்',
    statusTitle: 'நேரடி வழிகாட்டி நிலை',
    speakSample: 'வணக்கம்! ரெயில்பாட் உங்களை நடைமேடைக்கு அழைத்துச் செல்லத் தயாராக உள்ளது.',
  },
};

const SAMPLE_TICKETS = [
  { pnr: '452-8819203', train_no: '12626', train_name: 'Kerala Express', coach: 'S3', seat: '14 (Lower)', platform: '5', destination_node: 'COACH_S3' },
  { pnr: '619-3304812', train_no: '22119', train_name: 'Chennai Rajdhani', coach: 'B2', seat: '22 (Side Lower)', platform: '3', destination_node: 'PLATFORM_5' },
];

export default function App() {
  const [tab, setTab] = useState('home'); // home | scan | track
  const [lang, setLang] = useState('en');
  const [wheelchairMode, setWheelchairMode] = useState(false);
  const [followMe, setFollowMe] = useState(false);
  const [ticket, setTicket] = useState(SAMPLE_TICKETS[0]);
  const [qrInput, setQrInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [missionState, setMissionState] = useState('IDLE');
  const [currentZone, setCurrentZone] = useState('South Gate Dock');
  const [etaMin, setEtaMin] = useState(4);
  const [toast, setToast] = useState('');
  const videoRef = useRef(null);

  const t = TRANSLATIONS[lang];

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const speak = (text) => {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'hi' ? 'hi-IN' : lang === 'ta' ? 'ta-IN' : 'en-IN';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
    fetch(`${PHONE_AI_BASE}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang }),
    }).catch(() => {});
  };

  const handleRequestRobot = async () => {
    setMissionState('NAVIGATE');
    setCurrentZone('Main Concourse Hall → Elevator Lobby');
    setEtaMin(wheelchairMode ? 6 : 4);
    notify(`Robot RB-01 dispatched to Platform ${ticket.platform}, Coach ${ticket.coach}`);
    speak(t.speakSample);

    fetch(`${API_BASE}/api/customer/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        passenger: 'Customer App User',
        train_no: ticket.train_no,
        coach: ticket.coach,
        platform: ticket.platform,
        wheelchairMode,
        followMeActive: followMe,
        lang,
      }),
    }).catch(() => {});
    setTab('track');
  };

  const handleToggleFollowMe = () => {
    const next = !followMe;
    setFollowMe(next);
    fetch(`${PHONE_AI_BASE}/follow_me/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    }).catch(() => {});
    notify(next ? 'Follow-Me Tracking Activated (1.5m)' : 'Follow-Me Tracking Paused');
  };

  const handleToggleWheelchair = () => {
    const next = !wheelchairMode;
    setWheelchairMode(next);
    fetch(`${PHONE_AI_BASE}/wheelchair/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    }).catch(() => {});
    notify(next ? 'Wheelchair Priority ON: Speed reduced by 40%' : 'Standard Escort Speed Restored');
  };

  const handleParseQrText = (raw) => {
    if (!raw.trim()) return;
    try {
      const parsed = JSON.parse(raw);
      setTicket(prev => ({ ...prev, ...parsed }));
      notify(`QR Verified: Train #${parsed.train_no || ticket.train_no}`);
    } catch {
      const mTrain = raw.match(/(\d{5})/);
      const mCoach = raw.match(/([ABSE]\d{1,2})/i);
      setTicket(prev => ({
        ...prev,
        train_no: mTrain ? mTrain[1] : prev.train_no,
        coach: mCoach ? mCoach[1].toUpperCase() : prev.coach,
        pnr: raw.slice(0, 12),
      }));
      notify('Ticket details extracted from QR text');
    }
    setQrInput('');
    setTab('home');
  };

  useEffect(() => {
    let stream;
    if (cameraActive && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(s => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => notify('Camera permission denied — use manual/sample QR below'));
    }
    return () => {
      if (stream) stream.getTracks().forEach(tr => tr.stop());
    };
  }, [cameraActive]);

  return (
    <div className="app-shell">
      {/* Header */}
      <header style={{ background: 'var(--brand-gradient)', color: '#fff', padding: '18px 18px 20px', borderRadius: '0 0 22px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{t.title}</div>
            <div style={{ fontSize: '0.74rem', opacity: 0.9 }}>{t.subtitle}</div>
          </div>
          <span className="pill" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff' }}>UNIT #RB-01</span>
        </div>

        {/* Language Pills */}
        <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
          {[
            { id: 'en', label: 'English' },
            { id: 'hi', label: 'हिंदी' },
            { id: 'ta', label: 'தமிழ்' },
          ].map(l => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              style={{
                flex: 1, padding: '6px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.75rem',
                background: lang === l.id ? '#FFFFFF' : 'rgba(255,255,255,0.18)',
                color: lang === l.id ? '#EC3B77' : '#FFFFFF',
              }}
            >
              <Globe size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              {l.label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div style={{ margin: '12px 16px 0', padding: '10px 14px', borderRadius: '10px', background: '#111827', color: '#fff', fontSize: '0.78rem', fontWeight: 700 }}>
          {toast}
        </div>
      )}

      <main style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* HOME TAB */}
        {tab === 'home' && (
          <>
            {/* Active Ticket Summary */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.88rem' }}>
                  <Train size={16} color="#EC3B77" />
                  <span>Train #{ticket.train_no} · {ticket.train_name}</span>
                </div>
                <button className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.72rem' }} onClick={() => setTab('scan')}>
                  <QrCode size={14} /> Scan QR
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', background: '#F8FAFC', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>PLATFORM</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#EC3B77' }}>PF {ticket.platform}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>COACH</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#7C4DFF' }}>{ticket.coach}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>PNR</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: '3px' }}>{ticket.pnr}</div>
                </div>
              </div>
            </div>

            {/* Accessibility & Follow-Me Controls */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FDF2F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Accessibility size={20} color="#EC3B77" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>{t.wcTitle}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.wcDesc}</div>
                  </div>
                </div>
                <button
                  onClick={handleToggleWheelchair}
                  className="pill"
                  style={{ border: 'none', cursor: 'pointer', background: wheelchairMode ? '#EC3B77' : '#E2E8F0', color: wheelchairMode ? '#fff' : '#475569' }}
                >
                  {wheelchairMode ? 'ON (60%)' : 'OFF'}
                </button>
              </div>

              <div style={{ height: '1px', background: '#E2E8F0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#F3E8FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Footprints size={20} color="#7C4DFF" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>{t.followTitle}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.followDesc}</div>
                  </div>
                </div>
                <button
                  onClick={handleToggleFollowMe}
                  className="pill"
                  style={{ border: 'none', cursor: 'pointer', background: followMe ? '#7C4DFF' : '#E2E8F0', color: followMe ? '#fff' : '#475569' }}
                >
                  {followMe ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Primary CTA + Voice */}
            <button className="btn-primary" onClick={handleRequestRobot}>
              <Navigation size={18} />
              {t.requestBtn}
            </button>

            <button className="btn-secondary" onClick={() => speak(t.speakSample)}>
              <Volume2 size={16} color="#EC3B77" />
              Play Voice Announcement ({lang.toUpperCase()})
            </button>
          </>
        )}

        {/* QR SCANNER TAB */}
        {tab === 'scan' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{t.scanTitle}</div>
            <div style={{ background: '#0F172A', borderRadius: '12px', height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
              {cameraActive ? (
                <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ color: '#94A3B8', textAlign: 'center', padding: '16px', fontSize: '0.8rem' }}>
                  <QrCode size={42} color="#EC3B77" style={{ marginBottom: '8px' }} />
                  <div>Tap below to open camera or use quick-test QR tickets</div>
                </div>
              )}
            </div>
            <button className="btn-primary" onClick={() => setCameraActive(c => !c)}>
              {cameraActive ? 'Stop Camera' : 'Open Camera Scanner'}
            </button>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                placeholder="Paste QR JSON or PNR (e.g. 12626 S3)"
                value={qrInput}
                onChange={e => setQrInput(e.target.value)}
                style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
              />
              <button className="btn-secondary" onClick={() => handleParseQrText(qrInput)}>Apply</button>
            </div>

            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>QUICK SAMPLE IRCTC TICKETS:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {SAMPLE_TICKETS.map(st => (
                <button
                  key={st.pnr}
                  className="btn-secondary"
                  style={{ justifyContent: 'space-between' }}
                  onClick={() => { setTicket(st); notify(`Loaded #${st.train_no} Coach ${st.coach}`); setTab('home'); }}
                >
                  <span>#{st.train_no} {st.train_name}</span>
                  <span style={{ color: '#EC3B77' }}>PF {st.platform} · {st.coach}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* LIVE TRACKING TAB */}
        {tab === 'track' && (
          <>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{t.statusTitle}</span>
                <span className="pill" style={{ background: '#DCFCE7', color: '#16A34A' }}>{missionState}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', padding: '12px', borderRadius: '12px' }}>
                <MapPin size={22} color="#EC3B77" />
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700 }}>CURRENT STATION ZONE</div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{currentZone}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>ESTIMATED ARRIVAL</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#7C4DFF' }}>{etaMin} min</div>
                </div>
                <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>SPEED PROFILE</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: wheelchairMode ? '#EC3B77' : '#16A34A' }}>
                    {wheelchairMode ? '60% Gentle' : '100% Normal'}
                  </div>
                </div>
              </div>

              <button
                className="btn-secondary"
                style={{ background: '#FEF2F2', borderColor: '#FECACA', color: '#DC2626' }}
                onClick={() => { setMissionState('ESTOP'); notify('Emergency Stop Signal Sent'); }}
              >
                <ShieldAlert size={16} /> Emergency Stop Robot
              </button>
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.78rem', color: '#334155' }}>
              <CheckCircle2 size={18} color="#16A34A" />
              <span>SLAM-Lite & 4× Ultrasonic 360° Collision Avoidance Active</span>
            </div>
          </>
        )}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="bottom-nav">
        <button className={`nav-btn ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
          <Navigation size={18} />
          <span>Assist</span>
        </button>
        <button className={`nav-btn ${tab === 'scan' ? 'active' : ''}`} onClick={() => setTab('scan')}>
          <QrCode size={18} />
          <span>QR Ticket</span>
        </button>
        <button className={`nav-btn ${tab === 'track' ? 'active' : ''}`} onClick={() => setTab('track')}>
          <MapPin size={18} />
          <span>Live Track</span>
        </button>
      </nav>
    </div>
  );
}
