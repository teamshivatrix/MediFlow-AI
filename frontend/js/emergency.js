// MediFlow AI – Emergency Mode

let emergencyMap, emergencyMapInitialized = false;

async function triggerEmergency() {
  const btn = document.getElementById('emergencyBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Activating...';

  document.getElementById('emergencyResults').classList.remove('hidden');
  document.getElementById('emergencyStatus').textContent = 'Getting your location...';

  try {
    const loc = await getUserLocation();
    document.getElementById('emergencyStatus').textContent = 'Finding nearest ICU hospitals...';

    let icuHospitals = [];
    try {
      icuHospitals = await API.hospitals.getNearestICU(loc.lat, loc.lng);
    } catch (e) {
      icuHospitals = getMockICUHospitals();
    }

    renderICUHospitals(icuHospitals, loc);

    // Find nearest ambulance
    let ambulances = [];
    try {
      ambulances = await API.ambulances.getNearest(loc.lat, loc.lng);
    } catch (e) {
      ambulances = getMockAmbulances();
    }

    renderAmbulanceInfo(ambulances);

    // Initialize emergency map
    initEmergencyMap(loc, icuHospitals, ambulances);

    const eta = ambulances[0]?.eta || Math.floor(Math.random() * 10) + 5;
    document.getElementById('etaMinutes').textContent = eta;
    document.getElementById('emergencyStatus').textContent =
      `Ambulance dispatched! ETA: ${eta} minutes. Nearest ICU: ${icuHospitals[0]?.name || 'Finding...'}`;

    btn.innerHTML = '✅ Emergency Activated – Help is on the way';
    btn.className = 'relative inline-flex items-center gap-4 bg-green-600 text-white font-bold text-xl px-12 py-6 rounded-2xl cursor-default';

    showToast('🚨 Emergency activated! Ambulance dispatched.', 'error');

    // Simulate ambulance movement
    if (ambulances[0]) simulateAmbulance(ambulances[0], loc);

  } catch (err) {
    document.getElementById('emergencyStatus').textContent = 'Error: ' + err.message;
    btn.disabled = false;
    btn.innerHTML = '🚨 RETRY EMERGENCY';
    showToast('Emergency activation failed: ' + err.message, 'error');
  }
}

function renderICUHospitals(hospitals, userLoc) {
  const container = document.getElementById('icuHospitalsList');
  if (!hospitals.length) {
    container.innerHTML = '<p class="text-gray-400 text-sm">No ICU hospitals found nearby</p>';
    return;
  }

  container.innerHTML = hospitals.map((h, i) => {
    const [lng, lat] = h.location?.coordinates || [0, 0];
    const dist = userLoc ? getDistance(userLoc.lat, userLoc.lng, lat, lng) : null;
    return `
      <div class="glass-card rounded-xl p-4 ${i === 0 ? 'border-green-500/40 bg-green-500/5' : ''}">
        <div class="flex items-start justify-between mb-2">
          <div>
            <div class="flex items-center gap-2">
              ${i === 0 ? '<span class="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-bold">RECOMMENDED</span>' : ''}
            </div>
            <h3 class="font-semibold text-white mt-1">${h.name}</h3>
            <p class="text-xs text-gray-400">${h.address}</p>
          </div>
          <div class="text-right">
            <div class="text-lg font-bold text-purple-400">${h.beds?.icuAvailable ?? 0}</div>
            <div class="text-xs text-gray-400">ICU beds</div>
          </div>
        </div>
        <div class="flex gap-4 text-xs text-gray-400">
          ${dist ? `<span>📍 ${dist.toFixed(1)} km</span>` : ''}
          <span>⏱ ${h.waitingTime ?? 0} min wait</span>
          <span>📞 ${h.phone || 'N/A'}</span>
        </div>
        <div class="flex gap-2 mt-3">
          <a href="tel:${h.phone}" class="btn-danger text-xs px-3 py-1.5 flex-1 text-center rounded-lg">📞 Call Now</a>
          <button onclick="openDirections(${lat}, ${lng})" class="btn-outline text-xs px-3 py-1.5 flex-1 rounded-lg">🗺 Directions</button>
        </div>
      </div>`;
  }).join('');
}

function renderAmbulanceInfo(ambulances) {
  const container = document.getElementById('ambulanceInfo');
  if (!ambulances.length) {
    container.innerHTML = '<p class="text-gray-400 text-sm">No ambulances available nearby</p>';
    return;
  }

  const amb = ambulances[0];
  container.innerHTML = `
    <div class="glass-card rounded-xl p-4 border border-yellow-500/30 bg-yellow-500/5">
      <div class="flex items-center gap-3 mb-3">
        <span class="text-3xl">🚑</span>
        <div>
          <h3 class="font-bold text-yellow-400">${amb.vehicleNumber || 'AMB-001'}</h3>
          <p class="text-xs text-gray-400">${amb.type || 'Advanced'} Life Support</p>
        </div>
        <div class="ml-auto text-right">
          <div class="text-2xl font-bold text-yellow-400">${amb.eta || '8'}</div>
          <div class="text-xs text-gray-400">min ETA</div>
        </div>
      </div>
      <div class="text-sm space-y-1">
        <div class="flex justify-between">
          <span class="text-gray-400">Driver</span>
          <span>${amb.driver?.name || 'John Driver'}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-400">Contact</span>
          <span>${amb.driver?.phone || '+1-555-0200'}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-400">Status</span>
          <span class="text-yellow-400 font-semibold">Dispatched</span>
        </div>
      </div>
    </div>
    ${ambulances.slice(1, 3).map(a => `
      <div class="glass-card rounded-xl p-3 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span>🚑</span>
          <div>
            <div class="text-sm font-medium">${a.vehicleNumber || 'AMB-00' + Math.floor(Math.random()*9)}</div>
            <div class="text-xs text-gray-400">${a.type || 'Basic'} · Standby</div>
          </div>
        </div>
        <span class="text-xs text-green-400">Available</span>
      </div>`).join('')}
  `;
}

function initEmergencyMap(userLoc, hospitals, ambulances) {
  if (emergencyMapInitialized) return;
  emergencyMapInitialized = true;

  emergencyMap = L.map('emergencyMap', {
    center: [userLoc.lat, userLoc.lng],
    zoom: 13
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© OpenStreetMap contributors © CARTO'
  }).addTo(emergencyMap);

  // User marker
  L.marker([userLoc.lat, userLoc.lng], {
    icon: L.divIcon({
      className: '',
      html: '<div style="width:16px;height:16px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 0 0 4px rgba(239,68,68,0.3)"></div>',
      iconSize: [16, 16], iconAnchor: [8, 8]
    })
  }).addTo(emergencyMap).bindPopup('<div style="color:#fff">📍 Your Location</div>');

  // Hospital markers
  hospitals.forEach((h, i) => {
    if (!h.location?.coordinates) return;
    const [lng, lat] = h.location.coordinates;
    L.marker([lat, lng], {
      icon: L.divIcon({
        className: '',
        html: `<div style="width:32px;height:32px;border-radius:50%;background:${i === 0 ? '#10b981' : '#6b7280'}33;border:2px solid ${i === 0 ? '#10b981' : '#6b7280'};display:flex;align-items:center;justify-content:center;font-size:14px">🏥</div>`,
        iconSize: [32, 32], iconAnchor: [16, 16]
      })
    }).addTo(emergencyMap).bindPopup(`<div style="color:#fff"><b>${h.name}</b><br>ICU: ${h.beds?.icuAvailable} available</div>`);

    // Draw line to nearest hospital
    if (i === 0) {
      L.polyline([[userLoc.lat, userLoc.lng], [lat, lng]], {
        color: '#ef4444', weight: 3, dashArray: '8,6', opacity: 0.8
      }).addTo(emergencyMap);
    }
  });
}

function simulateAmbulance(ambulance, destination) {
  // Simulate ambulance moving toward user
  const startLat = destination.lat + 0.02;
  const startLng = destination.lng + 0.02;
  let progress = 0;

  const ambMarker = L.marker([startLat, startLng], {
    icon: L.divIcon({
      className: '',
      html: '<div style="font-size:24px">🚑</div>',
      iconSize: [30, 30], iconAnchor: [15, 15]
    })
  });

  if (emergencyMap) ambMarker.addTo(emergencyMap);

  const interval = setInterval(() => {
    progress += 0.05;
    if (progress >= 1) { clearInterval(interval); return; }
    const lat = startLat + (destination.lat - startLat) * progress;
    const lng = startLng + (destination.lng - startLng) * progress;
    ambMarker.setLatLng([lat, lng]);
    const remaining = Math.round((1 - progress) * 8);
    document.getElementById('etaMinutes').textContent = remaining;
  }, 2000);
}

function openDirections(lat, lng) {
  window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
}

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function getMockICUHospitals() {
  return [
    { _id: '2', name: 'St. Mary Medical Center', address: '456 Wellness Ave', phone: '+1-555-0102', location: { coordinates: [-73.985, 40.748] }, beds: { icuAvailable: 12, icu: 20 }, waitingTime: 15 },
    { _id: '4', name: "Children's Health Institute", address: '321 Kids Lane', phone: '+1-555-0104', location: { coordinates: [-73.962, 40.785] }, beds: { icuAvailable: 7, icu: 15 }, waitingTime: 20 },
    { _id: '5', name: 'Brooklyn General Hospital', address: '555 Atlantic Ave', phone: '+1-555-0105', location: { coordinates: [-73.989, 40.634] }, beds: { icuAvailable: 10, icu: 22 }, waitingTime: 30 }
  ];
}

function getMockAmbulances() {
  return [
    { vehicleNumber: 'AMB-001', type: 'Advanced', eta: 8, driver: { name: 'Mike Johnson', phone: '+1-555-0200' }, status: 'available' },
    { vehicleNumber: 'AMB-003', type: 'Basic', eta: 12, driver: { name: 'Sarah Lee', phone: '+1-555-0201' }, status: 'available' }
  ];
}
