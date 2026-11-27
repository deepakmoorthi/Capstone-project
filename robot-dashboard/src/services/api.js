const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export const api = {
  getHealth: () => request('/health'),
  getMissions: () => request('/missions'),
  createMission: (payload) => request('/missions', { method: 'POST', body: JSON.stringify(payload) }),
  updateMission: (id, payload) => request(`/missions/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getAlerts: () => request('/alerts'),
  createAlert: (payload) => request('/alerts', { method: 'POST', body: JSON.stringify(payload) }),
  getPassengers: () => request('/passengers'),
  createPassenger: (payload) => request('/passengers', { method: 'POST', body: JSON.stringify(payload) }),
  getStats: () => request('/stats'),
  updateStats: (payload) => request('/stats', { method: 'PATCH', body: JSON.stringify(payload) }),
  postTelemetry: (payload) => request('/telemetry', { method: 'POST', body: JSON.stringify(payload) }),
};
