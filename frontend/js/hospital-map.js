// MediFlow AI – Hospital Map

let map, userMarker, hospitalMarkers = [];
let allHospitals = [];
let userLocation = null;

// Initialize map
map = L.map('map', {
  center: CONFIG.MAP_CENTER,
  zoom: CONFIG.MAP_ZOOM,
  zoomControl: true
});

// Dark tile layer
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
  attribution: '© OpenStreetMap contributors © CARTO',
  maxZoom: 19
}).addTo(map);

// Custom marker icons
function createHospitalIcon(status) {
  const colors = { available: '#10b981', medium: '#f59e0b', overloaded: '#ef4444' };
  const color = colors[status] || '#10b981';
  return L.divIcon({
    className: '',
    html: `
      <div style="
        width:36px; height:36px; border-radius:50%;
        background:${color}22; border:2px solid ${color};
        display:flex; align-items:center; justify-content:center;
        box-shadow: 0 0 12px ${color}66;
      ">
        <svg width="18" height="18" fill="${color}" viewBox="0 0 24 24">
          <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
        </svg>
      </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20]
  });
}

function createUserIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        width:20px; height:20px; border-radius:50%;
        background:#06b6d4; border:3px solid #fff;
        box-shadow: 0 0 0 4px rgba(6,182,212,0.3);
      "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
}

async function loadHospitals() {
  try {
    allHospitals = await API.hospitals.getAll();
  } catch (e) {
    // Mock data fallback
    allHospitals = getMockHospitals();
  }
  renderHospitalList(allHospitals);
  renderHospitalMarkers(allHospitals);
}

function renderHospitalMarkers(hospitals) {
  // Clear existing markers
  hospitalMarkers.forEach(m => map.removeLayer(m));
  hospitalMarkers = [];

  hospitals.forEach(h => {
    if (!h.location?.coordinates) return;
    const [lng, lat] = h.location.coordinates;
    const marker = L.marker([lat, lng], { icon: createHospitalIcon(h.loadStatus) })
      .addTo(map)
      .bindPopup(buildPopupHTML(h));

    marker.on('click', () => showMapInfo(h));
    hospitalMarkers.push(marker);
  });
}

function buildPopupHTML(h) {
  const occ = h.beds?.total > 0
    ? Math.round(((h.beds.total - h.beds.available) / h.beds.total) * 100)
    : 0;
  return `
    <div style="min-width:200px; font-family:Inter,sans-serif;">
      <h3 style="font-weight:700; font-size:14px; margin-bottom:8px; color:#fff">${h.name}</h3>
      <div style="font-size:12px; color:#9ca3af; margin-bottom:6px">${h.address}</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:12px;">
        <div><span style="color:#9ca3af">Beds:</span> <span style="color:#fff">${h.beds?.available}/${h.beds?.total}</span></div>
        <div><span style="color:#9ca3af">ICU:</span> <span style="color:#fff">${h.beds?.icuAvailable}/${h.beds?.icu}</span></div>
        <div><span style="color:#9ca3af">Wait:</span> <span style="color:#fff">${h.waitingTime} min</span></div>
        <div><span style="color:#9ca3af">Load:</span> <span style="color:${getLoadColor(h.loadStatus)}">${h.loadStatus}</span></div>
      </div>
    </div>`;
}

function renderHospitalList(hospitals) {
  const container = document.getElementById('hospitalList');
  if (!hospitals.length) {
    container.innerHTML = '<p class="text-gray-500 text-sm p-4">No hospitals found</p>';
    return;
  }

  container.innerHTML = hospitals.map(h => {
    const occ = h.beds?.total > 0
      ? Math.round(((h.beds.total - h.beds.available) / h.beds.total) * 100)
      : 0;
    const colorClass = h.loadStatus === 'available' ? 'progress-green' :
                       h.loadStatus === 'medium' ? 'progress-yellow' : 'progress-red';
    const dist = h._distance ? `${(h._distance / 1000).toFixed(1)} km` : '';

    return `
      <div class="glass-card rounded-xl p-4 cursor-pointer hover:border-cyan-500/30 transition-all"
           onclick="focusHospital('${h._id}', ${h.location?.coordinates?.[1]}, ${h.location?.coordinates?.[0]})">
        <div class="flex items-start justify-between mb-2">
          <div class="flex-1 min-w-0">
            <h3 class="font-semibold text-sm text-white truncate">${h.name}</h3>
            <p class="text-xs text-gray-500 truncate">${h.address}</p>
          </div>
          ${getLoadBadge(h.loadStatus)}
        </div>
        <div class="grid grid-cols-3 gap-2 text-xs mb-2">
          <div class="text-center">
            <div class="font-bold text-white">${h.beds?.available ?? 0}</div>
            <div class="text-gray-500">Beds</div>
          </div>
          <div class="text-center">
            <div class="font-bold text-purple-400">${h.beds?.icuAvailable ?? 0}</div>
            <div class="text-gray-500">ICU</div>
          </div>
          <div class="text-center">
            <div class="font-bold text-yellow-400">${h.waitingTime ?? 0}m</div>
            <div class="text-gray-500">Wait</div>
          </div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill ${colorClass}" style="width:${occ}%"></div>
        </div>
        <div class="flex justify-between text-xs text-gray-500 mt-1">
          <span>${occ}% occupied</span>
          ${dist ? `<span>📍 ${dist}</span>` : ''}
        </div>
      </div>`;
  }).join('');
}

function focusHospital(id, lat, lng) {
  if (!lat || !lng) return;
  map.flyTo([lat, lng], 15, { duration: 1 });
  const h = allHospitals.find(h => h._id === id);
  if (h) showMapInfo(h);
}

function showMapInfo(h) {
  const panel = document.getElementById('mapInfo');
  document.getElementById('mapInfoName').textContent = h.name;
  document.getElementById('mapInfoContent').innerHTML = `
    <div class="space-y-2 text-sm">
      <div class="flex justify-between"><span class="text-gray-400">Type</span><span>${h.type}</span></div>
      <div class="flex justify-between"><span class="text-gray-400">Available Beds</span><span class="text-green-400">${h.beds?.available}/${h.beds?.total}</span></div>
      <div class="flex justify-between"><span class="text-gray-400">ICU Available</span><span class="text-purple-400">${h.beds?.icuAvailable}/${h.beds?.icu}</span></div>
      <div class="flex justify-between"><span class="text-gray-400">Wait Time</span><span class="text-yellow-400">${h.waitingTime} min</span></div>
      <div class="flex justify-between"><span class="text-gray-400">Phone</span><span>${h.phone || 'N/A'}</span></div>
      <div class="flex justify-between"><span class="text-gray-400">Rating</span><span>⭐ ${h.rating?.toFixed(1)}</span></div>
    </div>
  `;
  document.getElementById('mapInfoDirections').onclick = () => {
    const [lng, lat] = h.location.coordinates;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
  };
  panel.classList.remove('hidden');
}

async function locateUser() {
  try {
    userLocation = await getUserLocation();
    if (userMarker) map.removeLayer(userMarker);
    userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: createUserIcon() })
      .addTo(map)
      .bindPopup('<div style="color:#fff;font-size:12px">📍 Your Location</div>');
    map.flyTo([userLocation.lat, userLocation.lng], 13, { duration: 1.5 });

    // Load nearest hospitals
    try {
      const nearest = await API.hospitals.getNearest(userLocation.lat, userLocation.lng);
      allHospitals = nearest;
      renderHospitalList(nearest);
      renderHospitalMarkers(nearest);
    } catch (e) {
      console.log('Using all hospitals');
    }
    showToast('Location found! Showing nearest hospitals.', 'success');
  } catch (e) {
    showToast('Could not get location', 'error');
  }
}

function filterHospitals(type) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active', 'bg-cyan-500/20', 'text-cyan-400'));
  document.querySelector(`[data-filter="${type}"]`)?.classList.add('active', 'bg-cyan-500/20', 'text-cyan-400');

  let filtered = allHospitals;
  if (type === 'available') filtered = allHospitals.filter(h => h.loadStatus === 'available');
  if (type === 'icu') filtered = allHospitals.filter(h => h.beds?.icuAvailable > 0);

  renderHospitalList(filtered);
  renderHospitalMarkers(filtered);
}

// Search
document.getElementById('searchInput')?.addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  const filtered = allHospitals.filter(h =>
    h.name.toLowerCase().includes(q) || h.city?.toLowerCase().includes(q) || h.address?.toLowerCase().includes(q)
  );
  renderHospitalList(filtered);
  renderHospitalMarkers(filtered);
});

function getMockHospitals() {
  return [
    { _id: '1', name: 'MediFlow Central Hospital', address: '123 Healthcare Blvd', city: 'New York', type: 'General', location: { coordinates: [-74.006, 40.7128] }, beds: { total: 200, available: 45, icu: 30, icuAvailable: 8 }, loadStatus: 'medium', waitingTime: 25, rating: 4.5, phone: '+1-555-0101' },
    { _id: '2', name: 'St. Mary Medical Center', address: '456 Wellness Ave', city: 'New York', type: 'Specialty', location: { coordinates: [-73.985, 40.748] }, beds: { total: 150, available: 80, icu: 20, icuAvailable: 12 }, loadStatus: 'available', waitingTime: 15, rating: 4.7, phone: '+1-555-0102' },
    { _id: '3', name: 'Riverside Trauma Center', address: '789 River Road', city: 'New York', type: 'Trauma', location: { coordinates: [-73.944, 40.678] }, beds: { total: 100, available: 10, icu: 25, icuAvailable: 2 }, loadStatus: 'overloaded', waitingTime: 45, rating: 4.2, phone: '+1-555-0103' },
    { _id: '4', name: "Children's Health Institute", address: '321 Kids Lane', city: 'New York', type: 'Children', location: { coordinates: [-73.962, 40.785] }, beds: { total: 80, available: 35, icu: 15, icuAvailable: 7 }, loadStatus: 'available', waitingTime: 20, rating: 4.8, phone: '+1-555-0104' },
    { _id: '5', name: 'Brooklyn General Hospital', address: '555 Atlantic Ave', city: 'New York', type: 'General', location: { coordinates: [-73.989, 40.634] }, beds: { total: 180, available: 60, icu: 22, icuAvailable: 10 }, loadStatus: 'medium', waitingTime: 30, rating: 4.3, phone: '+1-555-0105' }
  ];
}

loadHospitals();
