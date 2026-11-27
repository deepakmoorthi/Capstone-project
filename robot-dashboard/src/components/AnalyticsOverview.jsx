import React, { useState } from 'react';

/**
 * AnalyticsOverview - Replicating the exact lower half of the Flybuy reference image:
 * 1. Recent Activities feed with timestamp and colored circular icon badges
 * 2. Spline multi-curve chart with Daily/Weekly/Monthly/Yearly tabs and bottom 4 metric badges
 * 3. Donut Traffic / Station Allocation chart with percentage breakdown and pagination
 */

export default function AnalyticsOverview() {
  const [timeFilter, setTimeFilter] = useState('MONTHLY');

  const activities = [
    {
      time: '45 Mins Ago',
      title: 'Task Updated',
      desc: 'Nikolai Updated a Task',
      color: '#7C4DFF',
      icon: '📋',
    },
    {
      time: '1 Day Ago',
      title: 'Deal Added',
      desc: 'Panshi Updated a Task',
      color: '#0284C7',
      icon: '⚡',
    },
    {
      time: '35 Mins Ago',
      title: 'Published Article',
      desc: 'Rasel Published an article',
      color: '#EA580C',
      icon: '📑',
    },
    {
      time: '1 Day Ago',
      title: 'Dock Updated',
      desc: 'Reshmi Updated a Task',
      color: '#8B5CF6',
      icon: '🔌',
    },
    {
      time: '2 Days Ago',
      title: 'Replied Comment',
      desc: 'Jonathan Added a Comment',
      color: '#10B981',
      icon: '💬',
    },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '290px 1fr 280px',
      gap: '16px',
      marginTop: '16px',
    }}>

      {/* 1. Recent Activities Panel */}
      <div className="ops-card animate-in" style={{ padding: '20px' }}>
        <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1E2532', marginBottom: '16px' }}>
          Recent Activities
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {activities.map((act, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '0.68rem', color: '#64748B', width: '75px', flexShrink: 0, fontWeight: 500 }}>
                {act.time}
              </div>

              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: act.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                flexShrink: 0,
                boxShadow: `0 4px 10px ${act.color}40`,
              }}>
                {act.icon}
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1E2532', lineHeight: 1.2 }}>
                  {act.title}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#94A3B8', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {act.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Middle Spline Graph & Financial/Ops KPI Badges */}
      <div className="ops-card animate-in" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        
        {/* Time Tabs */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
          {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(t => (
            <button
              key={t}
              onClick={() => setTimeFilter(t)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                color: timeFilter === t ? '#EC3B77' : '#94A3B8',
                borderBottom: timeFilter === t ? '2px solid #EC3B77' : '2px solid transparent',
                paddingBottom: '4px',
                transition: 'all 0.2s ease',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Spline SVG Chart */}
        <div style={{ height: '170px', width: '100%', position: 'relative', marginTop: '10px' }}>
          <svg width="100%" height="100%" viewBox="0 0 500 170" preserveAspectRatio="none">
            <defs>
              <linearGradient id="splinePinkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EC3B77" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#EC3B77" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid horizontal guidelines */}
            <line x1="30" y1="20" x2="490" y2="20" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="30" y1="55" x2="490" y2="55" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="30" y1="90" x2="490" y2="90" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="30" y1="125" x2="490" y2="125" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="30" y1="150" x2="490" y2="150" stroke="#E2E8F0" strokeWidth="1" />

            {/* Left Y-axis labels */}
            <text x="15" y="24" fill="#94A3B8" fontSize="9" textAnchor="middle">35</text>
            <text x="15" y="59" fill="#94A3B8" fontSize="9" textAnchor="middle">25</text>
            <text x="15" y="94" fill="#94A3B8" fontSize="9" textAnchor="middle">15</text>
            <text x="15" y="129" fill="#94A3B8" fontSize="9" textAnchor="middle">5</text>
            <text x="15" y="153" fill="#94A3B8" fontSize="9" textAnchor="middle">0</text>

            {/* X-axis Month labels */}
            <text x="50" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">Jan</text>
            <text x="135" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">Feb</text>
            <text x="220" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">Mar</text>
            <text x="305" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">Apr</text>
            <text x="390" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">May</text>
            <text x="470" y="165" fill="#94A3B8" fontSize="9" textAnchor="middle">Jun</text>

            {/* Pink Area Gradient under Curve 1 */}
            <path
              d="M 50 140 Q 90 90 135 110 T 220 70 T 305 105 T 390 35 T 470 145 L 470 150 L 50 150 Z"
              fill="url(#splinePinkGrad)"
            />

            {/* Spline Curve 1 (Orange/Coral Pink) */}
            <path
              d="M 50 140 Q 90 90 135 110 T 220 70 T 305 105 T 390 35 T 470 145"
              fill="none"
              stroke="#F97316"
              strokeWidth="2.5"
            />

            {/* Spline Curve 2 (Vibrant Magenta/Purple) */}
            <path
              d="M 50 148 Q 110 130 180 120 T 280 95 T 350 40 T 410 70 T 470 140"
              fill="none"
              stroke="#B73E9D"
              strokeWidth="2.5"
            />

            {/* Key Dot Anchors on Chart */}
            <circle cx="220" cy="70" r="4.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="305" cy="95" r="4.5" fill="#7C4DFF" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="350" cy="40" r="5" fill="#EC3B77" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>

        {/* 4 Bottom Financial/Telemetry Badges */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '10px',
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid #F1F5F9',
        }}>
          {[
            { label: 'Wallet Ballance', val: '$3,545.67', icon: '💳', color: '#EC3B77' },
            { label: 'Referral Earning', val: '$1535.67', icon: '💛', color: '#F59E0B' },
            { label: 'Estimate Sale', val: '$2725.25', icon: '📊', color: '#7C4DFF' },
            { label: 'Earning', val: '$65,478.85', icon: '📈', color: '#0EA5E9' },
          ].map(b => (
            <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.1rem' }}>{b.icon}</span>
              <div>
                <div style={{ fontSize: '0.62rem', color: '#64748B', fontWeight: 600 }}>{b.label}</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#1E2532' }}>{b.val}</div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* 3. Traffic Donut Chart Panel */}
      <div className="ops-card animate-in" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1E2532' }}>
          Traffic
        </div>

        {/* Donut SVG */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '10px 0' }}>
          <svg width="140" height="140" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle cx="50" cy="50" r="36" fill="transparent" stroke="#F1F5F9" strokeWidth="14" />

            {/* Segment 1: Youtube Pink (65%) */}
            <circle
              cx="50" cy="50" r="36" fill="transparent"
              stroke="#EC3B77"
              strokeWidth="14"
              strokeDasharray="147 226"
              strokeDashoffset="0"
              transform="rotate(-90 50 50)"
            />

            {/* Segment 2: Facebook Yellow (30%) */}
            <circle
              cx="50" cy="50" r="36" fill="transparent"
              stroke="#F59E0B"
              strokeWidth="14"
              strokeDasharray="68 226"
              strokeDashoffset="-147"
              transform="rotate(-90 50 50)"
            />

            {/* Segment 3: Direct Search Blue (10%) */}
            <circle
              cx="50" cy="50" r="36" fill="transparent"
              stroke="#7C4DFF"
              strokeWidth="14"
              strokeDasharray="23 226"
              strokeDashoffset="-215"
              transform="rotate(-90 50 50)"
            />
          </svg>
        </div>

        {/* Percentage Breakdown Legend */}
        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center', marginBottom: '8px' }}>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1E2532' }}>30%</div>
            <div style={{ fontSize: '0.64rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center', marginTop: '2px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B' }} />
              Facebook
            </div>
          </div>

          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1E2532' }}>65%</div>
            <div style={{ fontSize: '0.64rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center', marginTop: '2px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EC3B77' }} />
              Youtube
            </div>
          </div>

          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1E2532' }}>10%</div>
            <div style={{ fontSize: '0.64rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center', marginTop: '2px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#7C4DFF' }} />
              Direct
            </div>
          </div>
        </div>

        {/* Pagination Dots (< 1 2 3 4 5 6 >) */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', fontSize: '0.68rem', color: '#94A3B8', borderTop: '1px solid #F1F5F9', paddingTop: '10px' }}>
          <span style={{ cursor: 'pointer' }}>‹</span>
          <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#EC3B77', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>1</span>
          <span style={{ cursor: 'pointer' }}>2</span>
          <span style={{ cursor: 'pointer' }}>3</span>
          <span style={{ cursor: 'pointer' }}>4</span>
          <span style={{ cursor: 'pointer' }}>5</span>
          <span style={{ cursor: 'pointer' }}>6</span>
          <span style={{ cursor: 'pointer' }}>›</span>
        </div>

      </div>

    </div>
  );
}
