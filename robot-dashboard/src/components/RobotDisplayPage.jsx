import React, { useState, useEffect } from 'react';
import { IconBot, IconLuggage, IconTrain, IconMapPin, IconShieldAlert, IconCheckCircle, IconPlay } from './Icons';

export default function RobotDisplayPage({ state, telemetry, passenger, currentNode, nextNode, pathProgress }) {
  const [viewMode, setViewMode] = useState('onboard'); // 'onboard' (7" Kiosk) or 'mobile' (Passenger Phone App)
  const [lang, setLang] = useState('EN');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioFeedback, setAudioFeedback] = useState('');
  const [luggageAlertDismissed, setLuggageAlertDismissed] = useState(false);

  const texts = {
    EN: {
      brand: 'INDIAN RAILWAYS',
      unitName: 'RAILBOT UNIT #01',
      title: 'PASSENGER ASSIST & LUGGAGE ESCORT ROBOT',
      greeting: state === 'NAVIGATE'
        ? `Guiding to Coach ${passenger?.coachId || 'S3'}, Platform 5 · Please follow behind safely.`
        : state === 'ARRIVE'
        ? `You have reached Coach ${passenger?.coachId || 'S3'} on Platform 5! Please collect your baggage.`
        : state === 'LOAD'
        ? 'Welcome! Please place baggage onto the robot tray and verify coach destination.'
        : 'Docked & Ready. Scan your PNR or select train to begin.',
      coachLabel: 'DESTINATION COACH',
      platformLabel: 'PLATFORM NUMBER',
      weightLabel: 'MEASURED BAGGAGE WEIGHT',
      speedLabel: 'WALKING SPEED PACE',
      audioBtn: 'PLAY AUDIO ANNOUNCEMENT',
      audioPlaying: 'BROADCASTING VOICE...',
      etaLabel: 'ESTIMATED ARRIVAL',
      safetyTip: 'Maintain a 1-meter safe distance behind the robot at all times.',
      mobileTitle: 'IRCTC RailBot Companion',
      mobileSubtitle: 'Live Luggage & Platform Escort',
      geofenceStatus: 'LUGGAGE SECURE IN TRAY',
      callPorter: 'ASSISTANT SUMMONED',
    },
    HI: {
      brand: 'भारतीय रेल',
      unitName: 'रेल-बॉट इकाई #01',
      title: 'यात्री सहायता एवं सामान ढुलाई रोबोट',
      greeting: state === 'NAVIGATE'
        ? `कोच ${passenger?.coachId || 'S3'}, प्लेटफॉर्म 5 की ओर चल रहे हैं · कृपया रोबोट के पीछे सुरक्षित चलें।`
        : state === 'ARRIVE'
        ? `आप प्लेटफॉर्म 5 पर कोच ${passenger?.coachId || 'S3'} के समक्ष पहुंच गए हैं! कृपया सामान उतार लें।`
        : state === 'LOAD'
        ? 'स्वागत है! कृपया सामान ट्रे पर रखें और अपने डिब्बे की पुष्टि करें।`'
        : 'तैयार है। यात्रा शुरू करने हेतु अपना पीएनआर स्कैन करें।',
      coachLabel: 'गंतव्य कोच',
      platformLabel: 'प्लेटफॉर्म संख्या',
      weightLabel: 'मापा गया सामान वजन',
      speedLabel: 'चलने की गति',
      audioBtn: 'ध्वनि उद्घोषणा सुनें (हिंदी वॉइस)',
      audioPlaying: 'उद्घोषणा प्रसारित हो रही है...',
      etaLabel: 'अनुमानित समय',
      safetyTip: 'रोबोट से 1 मीटर की सुरक्षित दूरी बनाकर चलें।',
      mobileTitle: 'आईआरसीटीसी रेल-बॉट साथी ऐप',
      mobileSubtitle: 'लाइव सामान व प्लेटफॉर्म ट्रैकिंग',
      geofenceStatus: 'सामान सुरक्षित व निगरानी में',
      callPorter: 'सहायक को संदेश भेजा गया',
    },
    TA: {
      brand: 'இந்திய ரயில்வே',
      unitName: 'ரயில்பாட் பிரிவு #01',
      title: 'பயணிகள் வழிகாட்டுதல் & சுமை உதவி ரோபோ',
      greeting: state === 'NAVIGATE'
        ? `பெட்டி ${passenger?.coachId || 'S3'}, நடைமேடை 5 நோக்கி வழிகாட்டுகிறது · தயவுசெய்து பின்னால் பாதுகாப்பாக வரவும்.`
        : state === 'ARRIVE'
        ? `நடைமேடை 5, பெட்டி ${passenger?.coachId || 'S3'} அடைந்தது! உங்கள் உடமைகளை எடுத்துக்கொள்ளலாம்.`
        : state === 'LOAD'
        ? 'நல்வரவு! சுமையை தட்டில் வைத்து உங்கள் ரயில் பெட்டியை சரிபார்க்கவும்.'
        : 'தயார் நிலையில் உள்ளது. பயணத்தைத் தொடங்க PNR ஸ்கேன் செய்யவும்.',
      coachLabel: 'சேரும் பெட்டி',
      platformLabel: 'நடைமேடை எண்',
      weightLabel: 'சுமை எடை',
      speedLabel: 'நடக்கும் வேகம்',
      audioBtn: 'குரல் வழிகாட்டுதல் ஒலிக்க (தமிழ்)',
      audioPlaying: 'குரல் ஒலிக்கிறது...',
      etaLabel: 'சேரும் நேரம்',
      safetyTip: 'ரோபோவிற்குப் பின்னால் 1 மீட்டர் இடைவெளி விட்டு வரவும்.',
      mobileTitle: 'IRCTC ரயில்பாட் துணை ஆப்',
      mobileSubtitle: 'நிகழ்நேர லக்கேஜ் வழிகாட்டி',
      geofenceStatus: 'சுமை பாதுகாப்பாக உள்ளது',
      callPorter: 'உதவியாளர் அழைக்கப்பட்டுள்ளார்',
    },
  }[lang];

  const handlePlayVoice = () => {
    setIsPlayingAudio(true);
    const spokenText = lang === 'HI'
      ? (state === 'NAVIGATE'
          ? `यात्री कृपया ध्यान दें, रेल बॉट आपको प्लेटफॉर्म पाँच, कोच ${passenger?.coachId || 'S3'} की ओर ले जा रहा है। कृपया पीछे चलें।`
          : state === 'ARRIVE'
          ? `आप कोच ${passenger?.coachId || 'S3'} पर पहुंच चुके हैं। भारतीय रेल में आपकी यात्रा मंगलमय हो।`
          : `भारतीय रेल यात्री सहायता सेवा में आपका स्वागत है।`)
      : lang === 'TA'
      ? (state === 'NAVIGATE'
          ? `பயணிகள் கவனத்திற்கு: ரயில்பாட் உங்களை நடைமேடை ஐந்து, பெட்டி ${passenger?.coachId || 'S3'} நோக்கி அழைத்துச் செல்கிறது.`
          : state === 'ARRIVE'
          ? `நீங்கள் நடைமேடை ஐந்து, பெட்டி ${passenger?.coachId || 'S3'} அடைந்துவிட்டீர்கள்.`
          : `இந்திய ரயில்வே பயணிகள் உதவிக்கு நல்வரவு.`)
      : (state === 'NAVIGATE'
          ? `Attention passenger: RailBot is escorting you to Coach ${passenger?.coachId || 'S3'} on Platform 5. Please follow at a safe distance.`
          : state === 'ARRIVE'
          ? `You have reached Platform 5, Coach ${passenger?.coachId || 'S3'}. Indian Railways wishes you a pleasant and safe journey!`
          : `Welcome to Indian Railways passenger assistance. Please place your luggage on the load tray.`);

    setAudioFeedback(spokenText);

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => setIsPlayingAudio(false), 3500);
    }
  };

  const currentCoach = passenger?.coachId || 'S3';
  const currentTrain = passenger?.trainNo || '12626';
  const luggageWeight = Number(telemetry.luggageWeight ?? 14.2).toFixed(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* View Switcher Top Ribbon: Onboard Display vs Passenger Smartphone Companion */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="status-indicator pulse-cyan" />
            PASSENGER INTERFACE EXPERIENCE SELECTOR
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setViewMode('onboard')}
              className={`staff-tab-btn ${viewMode === 'onboard' ? 'active' : ''}`}
            >
              🖥️ Onboard 7" Touchscreen Mirror (In-Robot)
            </button>
            <button
              onClick={() => setViewMode('mobile')}
              className={`staff-tab-btn ${viewMode === 'mobile' ? 'active' : ''}`}
            >
              📱 Passenger Mobile Companion App
            </button>
          </div>
        </div>

        <div className="ops-card-body" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {viewMode === 'onboard'
              ? 'Showing real-time LilyGO T-Display-S3 1.9" IPS TFT Display mounted on the chassis.'
              : 'Showing mobile web view accessible to passenger via QR code on IRCTC ticket / SMS.'}
          </div>

          {/* Language Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>LANGUAGE:</span>
            {['EN', 'HI', 'TA'].map(l => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`btn-ops ${lang === l ? 'btn-ops-primary' : 'btn-ops-secondary'}`}
                style={{ padding: '4px 12px', fontSize: '0.74rem', fontWeight: 700 }}
              >
                {l === 'EN' ? 'ENGLISH' : l === 'HI' ? 'हिंदी' : 'தமிழ்'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODE 1: PHYSICAL 7" ONBOARD TOUCHSCREEN DISPLAY (IN-APP)   */}
      {/* ========================================================= */}
      {viewMode === 'onboard' && (
        <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
          
          {/* Bezel frame imitating physical industrial 7" display */}
          <div style={{
            background: '#FFFFFF',
            border: '12px solid #E2E8F0',
            borderRadius: '24px',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
            position: 'relative',
          }}>
            
            {/* Screen Top Bar */}
            <div style={{
              background: 'linear-gradient(90deg, #EC3B77 0%, #7C4DFF 100%)',
              color: '#FFFFFF',
              padding: '14px 24px',
              borderBottom: '2px solid rgba(255,255,255,0.2)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: '2px solid #FFFFFF',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontWeight: 900,
                  fontSize: '0.9rem',
                  letterSpacing: '0.05em',
                }}>
                  IR
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.04em' }}>
                    {texts.brand} · {texts.title}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#F8FAFC', fontFamily: "'JetBrains Mono', monospace" }}>
                    UNIT ID: NDLS-RB-01 · PLATFORM ASSIST DIVISION
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className={`badge-pill ${state === 'NAVIGATE' ? 'badge-green' : state === 'ARRIVE' ? 'badge-gold' : 'badge-blue'}`} style={{ fontSize: '0.82rem', padding: '6px 14px' }}>
                  <span className={`status-indicator ${state === 'NAVIGATE' ? 'pulse-green' : 'pulse-cyan'}`} />
                  {state === 'NAVIGATE' ? 'IN TRANSIT (GUIDING)' : state}
                </span>
              </div>
            </div>

            {/* Screen Main Content */}
            <div style={{ padding: '24px', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Dynamic Greeting & Destination Banner */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '16px',
                padding: '20px 24px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                position: 'relative',
              }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E2532', lineHeight: 1.4 }}>
                  {texts.greeting}
                </div>
                
                <div style={{ fontSize: '0.82rem', color: '#EC3B77', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🛡️</span>
                  <span>{texts.safetyTip}</span>
                </div>

                {/* Live Route Step Progression */}
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px' }}>
                    <span style={{ color: '#64748B' }}>
                      TRAIN #{currentTrain} · KERALA EXPRESS
                    </span>
                    <span style={{ color: '#10B981', fontFamily: "'JetBrains Mono', monospace" }}>
                      {pathProgress}% COMPLETED
                    </span>
                  </div>

                  {/* High visual progress bar */}
                  <div style={{ height: '14px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden', padding: '2px', border: '1px solid #CBD5E1' }}>
                    <div style={{
                      width: `${pathProgress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #EC3B77 0%, #10B981 100%)',
                      borderRadius: '999px',
                      transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                    }} />
                  </div>

                  {/* Waypoint Chips */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '0.72rem', color: '#64748B' }}>
                    <span style={{ color: pathProgress >= 15 ? '#EC3B77' : 'inherit', fontWeight: pathProgress >= 15 ? 700 : 400 }}>📍 South Gate</span>
                    <span style={{ color: pathProgress >= 40 ? '#EC3B77' : 'inherit', fontWeight: pathProgress >= 40 ? 700 : 400 }}>🏛️ Concourse</span>
                    <span style={{ color: pathProgress >= 65 ? '#EC3B77' : 'inherit', fontWeight: pathProgress >= 65 ? 700 : 400 }}>🌉 Ramp Overbridge</span>
                    <span style={{ color: pathProgress >= 90 ? '#10B981' : 'inherit', fontWeight: pathProgress >= 90 ? 700 : 400 }}>🚉 Platform 5</span>
                    <span style={{ color: pathProgress >= 100 ? '#10B981' : 'inherit', fontWeight: 800 }}>🎯 Coach {currentCoach}</span>
                  </div>
                </div>
              </div>

              {/* Three High-Contrast Large Touch Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                
                {/* 1. Destination Coach */}
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#EC3B77', letterSpacing: '0.06em' }}>
                    {texts.coachLabel}
                  </div>
                  <div style={{ fontSize: '3rem', fontWeight: 900, color: '#1E2532', marginTop: '4px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace" }}>
                    {currentCoach}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '6px' }}>
                    Platform 5 Track Side
                  </div>
                </div>

                {/* 2. Baggage Weight */}
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7C4DFF', letterSpacing: '0.06em' }}>
                    {texts.weightLabel}
                  </div>
                  <div style={{ fontSize: '3rem', fontWeight: 900, color: '#7C4DFF', marginTop: '4px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace" }}>
                    {luggageWeight} <span style={{ fontSize: '1.2rem', color: '#64748B' }}>kg</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, marginTop: '6px' }}>
                    ✓ Load Cell Balanced
                  </div>
                </div>

                {/* 3. Escort Speed Pace */}
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '16px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10B981', letterSpacing: '0.06em' }}>
                    {texts.speedLabel}
                  </div>
                  <div style={{ fontSize: '3rem', fontWeight: 900, color: '#10B981', marginTop: '4px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace" }}>
                    {(telemetry.speedMps ?? 0.35).toFixed(2)} <span style={{ fontSize: '1.2rem', color: '#64748B' }}>m/s</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '6px' }}>
                    Safe Walking Escort Pace
                  </div>
                </div>

              </div>

              {/* Bottom Interactive Touch Bar: Audio Voice Broadcaster & Help */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                padding: '16px 20px',
                borderRadius: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {isPlayingAudio ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '30px' }}>
                      <div className="soundwave-bar" />
                      <div className="soundwave-bar" />
                      <div className="soundwave-bar" />
                      <div className="soundwave-bar" />
                      <div className="soundwave-bar" />
                      <div className="soundwave-bar" />
                    </div>
                  ) : (
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(236, 59, 119, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EC3B77' }}>
                      🔊
                    </div>
                  )}

                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E2532' }}>
                      ONBOARD 3W VOICE BROADCAST (TTS ASSISTANT)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      {audioFeedback || 'Spoken multilingual announcements for platform travelers.'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={handlePlayVoice}
                    className="btn-ops btn-ops-primary"
                    style={{ padding: '12px 22px', fontSize: '0.85rem', fontWeight: 800 }}
                  >
                    <span>{isPlayingAudio ? '🔊 ' + texts.audioPlaying : '📢 ' + texts.audioBtn}</span>
                  </button>

                  <button
                    onClick={() => alert('Station porters and station master staff alerted via CRIS MQTT.')}
                    className="btn-ops btn-ops-secondary"
                    style={{ padding: '12px 18px', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    🆘 Staff Help
                  </button>
                </div>
              </div>

            </div>

            {/* Screen Bezel Bottom Stamp */}
            <div style={{ background: '#F8FAFC', padding: '10px 24px', display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748B', borderTop: '1px solid #E2E8F0' }}>
              <span>LILYGO T-DISPLAY-S3 · 1.9" IPS TFT · 170×320 ST7789</span>
              <span>IRCTC PASSENGER ASSIST PROJECT</span>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* MODE 2: PASSENGER MOBILE COMPANION APP                     */}
      {/* ========================================================= */}
      {viewMode === 'mobile' && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
          
          <div className="phone-mockup-frame">
            {/* Phone Speaker & Camera Notch */}
            <div className="phone-speaker" />

            {/* Mobile App Header */}
            <div style={{
              background: 'linear-gradient(135deg, #EC3B77 0%, #7C4DFF 100%)',
              padding: '16px 20px',
              color: '#FFFFFF',
              borderBottom: '2px solid rgba(255,255,255,0.2)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ background: '#FFFFFF', color: '#EC3B77', fontWeight: 800, fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px' }}>
                    IRCTC
                  </span>
                  <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>RailBot Companion</span>
                </div>
                <span className="badge-pill badge-green" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                  <span className="status-indicator pulse-green" /> CONNECTED
                </span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#F8FAFC', marginTop: '4px' }}>
                Live Digital Luggage Escort · PNR: 428-9102481
              </div>
            </div>

            {/* Mobile App Scrollable View */}
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '560px', overflowY: 'auto', background: '#F8FAFC' }}>
              
              {/* Digital Boarding Pass Card */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '16px',
                padding: '16px',
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed #E2E8F0', paddingBottom: '10px' }}>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>TRAIN</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#1E2532' }}>#12626 Kerala Exp</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>DESTINATION</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#EC3B77' }}>Platform 5</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '12px', textAlign: 'center' }}>
                  <div style={{ background: '#F8FAFC', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.62rem', color: '#64748B' }}>COACH</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#EC3B77' }}>{currentCoach}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.62rem', color: '#64748B' }}>BERTH</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1E2532' }}>32 (Lower)</div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.62rem', color: '#64748B' }}>STATUS</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#10B981', marginTop: '4px' }}>CONFIRMED</div>
                  </div>
                </div>
              </div>

              {/* Robot Distance & Escort Status */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '16px',
                padding: '16px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(236, 59, 119, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
                    🤖
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#EC3B77' }}>
                      ROBOT DISTANCE TO YOU
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1E2532' }}>
                      ~1.2 meters ahead
                    </div>
                  </div>
                  <span className="badge-pill badge-green" style={{ fontSize: '0.65rem' }}>SYNCED</span>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B', marginBottom: '4px' }}>
                    <span>Route Completion</span>
                    <strong style={{ color: '#10B981' }}>{pathProgress}%</strong>
                  </div>
                  <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${pathProgress}%`, height: '100%', background: 'linear-gradient(90deg, #EC3B77, #10B981)', transition: 'width 0.4s ease' }} />
                  </div>
                </div>
              </div>

              {/* Luggage Security Geofence Box */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '16px',
                padding: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🔒</span> {texts.geofenceStatus}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#1E2532', fontWeight: 800, marginTop: '2px' }}>
                    Load Tray: {luggageWeight} kg (2 Bags)
                  </div>
                </div>
                <button
                  onClick={() => alert('Baggage geofence is armed. An alarm will trigger if weight deviates by >2kg.')}
                  style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10B981', color: '#047857', padding: '6px 12px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  ARMED ✓
                </button>
              </div>

              {/* Quick Action Buttons for Passenger */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  onClick={handlePlayVoice}
                  className="btn-ops btn-ops-primary"
                  style={{ padding: '10px', fontSize: '0.75rem' }}
                >
                  🔊 Audio Guide
                </button>

                <button
                  onClick={() => alert('RailBot beacon light and gentle chime activated so you can spot it in the crowd!')}
                  className="btn-ops btn-ops-secondary"
                  style={{ padding: '10px', fontSize: '0.75rem' }}
                >
                  🔔 Ring Robot Bell
                </button>
              </div>

            </div>

            {/* Phone Home Bar */}
            <div style={{ height: '24px', background: '#F8FAFC', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ width: '100px', height: '4px', background: '#CBD5E1', borderRadius: '2px' }} />
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
