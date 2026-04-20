// MediFlow AI – Frontend Configuration
const CONFIG = {
  API_BASE: 'http://localhost:5000/api',
  ML_BASE: 'http://localhost:8000',
  REFRESH_INTERVAL: 30000, // 30 seconds
  MAP_CENTER: [40.7128, -74.006], // New York default
  MAP_ZOOM: 12
};

// Chart.js global defaults
if (typeof Chart !== 'undefined') {
  Chart.defaults.color = '#9ca3af';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
  Chart.defaults.font.family = 'Inter, sans-serif';
}
