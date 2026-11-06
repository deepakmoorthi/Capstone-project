import React, { useState } from 'react';

export default function AlertLog({ alerts }) {
  const [filter, setFilter] = useState('all');

  const typeBadge = {
    info: 'badge-blue',
    success: 'badge-green',
    warning: 'badge-amber',
    danger: 'badge-red',
  };

  const fmt = (date) => {
    const d = new Date(date);
    const h = d.getHours().toString().padStart(2, '0');
    const m = d.getMinutes().toString().padStart(2, '0');
    const s = d.getSeconds().toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const filtered = alerts.filter(a => filter === 'all' || a.type === filter);

  return (
    <div className="ops-card">
      <div className="ops-card-header">
        <div className="ops-card-title">
          <span className="status-indicator pulse-cyan" />
          INCIDENT & RTOS AUDIT LOG
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['all', 'danger', 'warning', 'info'].map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`staff-tab-btn ${filter === t ? 'active' : ''}`}
              style={{ padding: '3px 8px', fontSize: '0.68rem', textTransform: 'uppercase' }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="ops-card-body" style={{ padding: '0', maxHeight: '420px', overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
          <thead>
            <tr style={{ background: 'rgba(10, 19, 36, 0.9)', borderBottom: '1px solid var(--border-subtle)' }}>
              <th style={{ padding: '10px 14px', textAlign: 'left', color: '#94a3b8', fontWeight: 700, fontSize: '0.68rem' }}>TIME (IST)</th>
              <th style={{ padding: '10px 14px', textAlign: 'left', color: '#94a3b8', fontWeight: 700, fontSize: '0.68rem' }}>LEVEL</th>
              <th style={{ padding: '10px 14px', textAlign: 'left', color: '#94a3b8', fontWeight: 700, fontSize: '0.68rem' }}>EVENT DETAILS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((alert, idx) => (
              <tr
                key={alert.id || idx}
                style={{
                  borderBottom: '1px solid var(--border-subtle)',
                  background: idx === 0 ? 'rgba(56, 189, 248, 0.08)' : idx % 2 === 0 ? 'rgba(255, 255, 255, 0.01)' : 'rgba(255, 255, 255, 0.03)',
                  transition: 'background 0.2s ease',
                }}
              >
                <td style={{ padding: '10px 14px', fontFamily: "'JetBrains Mono', monospace", color: '#94a3b8', whiteSpace: 'nowrap' }}>
                  {fmt(alert.time)}
                </td>
                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                  <span className={`badge-pill ${typeBadge[alert.type] || 'badge-gray'}`} style={{ fontSize: '0.68rem' }}>
                    {(alert.type || 'INFO').toUpperCase()}
                  </span>
                </td>
                <td style={{ padding: '10px 14px', color: idx === 0 ? '#38bdf8' : '#f1f5f9', fontWeight: idx === 0 ? 700 : 400 }}>
                  <span style={{ marginRight: '6px' }}>{alert.icon || '📌'}</span>
                  {alert.msg}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
