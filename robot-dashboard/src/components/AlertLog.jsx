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
    <div className="ops-card card-accent-red">
      <div className="ops-card-header">
        <div className="ops-card-title">
          <span className="pulse-dot pulse-red" />
          INCIDENT &amp; RTOS AUDIT LOG
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          {['all', 'danger', 'warning', 'info'].map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`nav-tab tab-alerts ${filter === t ? 'active' : ''}`}
              style={{ padding: '2px 8px', fontSize: '0.65rem', minHeight: '26px', textTransform: 'uppercase' }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="ops-card-body" style={{ padding: '0', maxHeight: '420px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>TIME (IST)</th>
              <th>LEVEL</th>
              <th>EVENT DETAILS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((alert, idx) => (
              <tr key={alert.id || idx} className={idx === 0 ? 'selected' : ''}>
                <td className="font-mono" style={{ color: '#64748B', whiteSpace: 'nowrap', fontSize: '0.74rem' }}>
                  {fmt(alert.time)}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <span className={`badge-pill ${typeBadge[alert.type] || 'badge-gray'}`} style={{ fontSize: '0.64rem' }}>
                    {(alert.type || 'INFO').toUpperCase()}
                  </span>
                </td>
                <td style={{ color: idx === 0 ? '#EC3B77' : '#334155', fontWeight: idx === 0 ? 700 : 500 }}>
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
