// MediFlow AI – API Client

const API = {
  token: localStorage.getItem('mediflow_token'),

  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (this.token) h['Authorization'] = `Bearer ${this.token}`;
    return h;
  },

  async get(path) {
    const res = await fetch(`${CONFIG.API_BASE}${path}`, { headers: this.headers() });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },

  async post(path, body) {
    const res = await fetch(`${CONFIG.API_BASE}${path}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `API error ${res.status}`);
    }
    return res.json();
  },

  async put(path, body) {
    const res = await fetch(`${CONFIG.API_BASE}${path}`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },

  // Convenience methods
  hospitals: {
    getAll: () => API.get('/hospitals'),
    getById: (id) => API.get(`/hospitals/${id}`),
    getStats: () => API.get('/hospitals/stats'),
    getNearest: (lat, lng, maxDist) => API.get(`/hospitals/nearest?lat=${lat}&lng=${lng}&maxDistance=${maxDist || 50000}`),
    getNearestICU: (lat, lng) => API.get(`/hospitals/nearest-icu?lat=${lat}&lng=${lng}`)
  },

  patients: {
    getAll: (params = '') => API.get(`/patients${params}`),
    getById: (id) => API.get(`/patients/${id}`),
    getStats: () => API.get('/patients/stats'),
    create: (data) => API.post('/patients', data)
  },

  appointments: {
    getAll: (params = '') => API.get(`/appointments${params}`),
    book: (data) => API.post('/appointments', data),
    getQueue: (doctorId, date) => API.get(`/appointments/queue?doctor=${doctorId}&date=${date}`),
    cancel: (id) => API.put(`/appointments/${id}/cancel`, {})
  },

  ambulances: {
    getAll: () => API.get('/ambulances'),
    getNearest: (lat, lng) => API.get(`/ambulances/nearest?lat=${lat}&lng=${lng}`)
  },

  medicines: {
    search: (q) => API.get(`/medicines/search?q=${encodeURIComponent(q)}`),
    getAll: (params = '') => API.get(`/medicines${params}`)
  },

  doctors: {
    getAll: (params = '') => API.get(`/doctors${params}`)
  },

  ml: {
    symptomCheck: (data) => API.post('/ml/symptom-check', data),
    triage: (data) => API.post('/ml/triage', data),
    predictLoad: (data) => API.post('/ml/predict-load', data),
    recommendHospital: (data) => API.post('/ml/recommend-hospital', data)
  },

  dashboard: {
    overview: () => API.get('/dashboard/overview'),
    charts: (days = 7) => API.get(`/dashboard/charts?days=${days}`)
  },

  alerts: {
    getAll: (params = '') => API.get(`/alerts${params}`)
  },

  auth: {
    login: (email, password) => API.post('/auth/login', { email, password }),
    setToken(token) { API.token = token; localStorage.setItem('mediflow_token', token); },
    logout() { API.token = null; localStorage.removeItem('mediflow_token'); }
  }
};

// ─── Toast Notifications ──────────────────────────────────────────────────
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ─── Geolocation Helper ───────────────────────────────────────────────────
function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      // Fallback to New York
      resolve({ lat: 40.7128, lng: -74.006 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: 40.7128, lng: -74.006 }) // fallback
    );
  });
}

// ─── Format Helpers ───────────────────────────────────────────────────────
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getLoadColor(status) {
  return status === 'available' ? '#10b981' : status === 'medium' ? '#f59e0b' : '#ef4444';
}

function getLoadBadge(status) {
  const map = { available: 'badge-available', medium: 'badge-medium', overloaded: 'badge-overloaded' };
  return `<span class="badge ${map[status] || 'badge-available'}">${status}</span>`;
}
