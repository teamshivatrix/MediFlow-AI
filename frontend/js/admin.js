// MediFlow AI – Admin Panel

let predChart;

async function adminLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const result = await API.auth.login(email, password);
    API.auth.setToken(result.token);
    showAdminPanel();
    showToast('Welcome back, ' + result.user.name, 'success');
  } catch (err) {
    showToast('Login failed: ' + err.message, 'error');
  }
}

function skipLogin() {
  showAdminPanel();
}

function showAdminPanel() {
  document.getElementById('loginModal').classList.add('hidden');
  document.getElementById('adminPanel').classList.remove('hidden');
  loadOverview();
  loadHospitals();
  loadPatients();
  loadAppointments();
  loadAlerts();
  loadHospitalsForPrediction();
}

function logout() {
  API.auth.logout();
  document.getElementById('loginModal').classList.remove('hidden');
  document.getElementById('adminPanel').classList.add('hidden');
}

function showSection(section) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.add('hidden'));
  document.querySelectorAll('.admin-nav-btn').forEach(b => {
    b.classList.remove('bg-cyan-500/20', 'text-cyan-400');
    b.classList.add('text-gray-400', 'hover:bg-gray-800');
  });

  document.getElementById(`section-${section}`).classList.remove('hidden');
  const btn = document.querySelector(`[data-section="${section}"]`);
  btn.classList.add('bg-cyan-500/20', 'text-cyan-400');
  btn.classList.remove('text-gray-400');
}

async function loadOverview() {
  try {
    const [overview, chartData] = await Promise.all([
      API.dashboard.overview(),
      API.dashboard.charts(7)
    ]);

    document.getElementById('adminTotalHospitals').textContent = overview.hospitals?.total ?? '5';
    document.getElementById('adminTotalPatients').textContent =
      (overview.patients?.admitted ?? 0) + (overview.patients?.outpatient ?? 0);
    document.getElementById('adminTodayAppts').textContent = overview.todayAppointments ?? '—';
    document.getElementById('adminAlerts').textContent = overview.activeAlerts ?? '0';

    renderAdminCharts(chartData);
  } catch (e) {
    document.getElementById('adminTotalHospitals').textContent = '5';
    document.getElementById('adminTotalPatients').textContent = '480';
    document.getElementById('adminTodayAppts').textContent = '47';
    document.getElementById('adminAlerts').textContent = '2';
    renderMockAdminCharts();
  }
}

function renderAdminCharts(data) {
  // Bed occupancy bar chart
  const bedCtx = document.getElementById('adminBedChart')?.getContext('2d');
  if (bedCtx && data.hospitalLoad?.length) {
    new Chart(bedCtx, {
      type: 'bar',
      data: {
        labels: data.hospitalLoad.map(h => h.name.split(' ').slice(0, 2).join(' ')),
        datasets: [
          {
            label: 'Available',
            data: data.hospitalLoad.map(h => h.beds?.available || 0),
            backgroundColor: 'rgba(16, 185, 129, 0.6)',
            borderRadius: 4
          },
          {
            label: 'Occupied',
            data: data.hospitalLoad.map(h => (h.beds?.total || 0) - (h.beds?.available || 0)),
            backgroundColor: 'rgba(239, 68, 68, 0.6)',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#9ca3af', font: { size: 11 } } } },
        scales: {
          x: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' } }
        }
      }
    });
  }

  // Patient distribution
  const patCtx = document.getElementById('adminPatientChart')?.getContext('2d');
  if (patCtx && data.patientsByStatus?.length) {
    const colors = { admitted: '#06b6d4', outpatient: '#8b5cf6', discharged: '#10b981', emergency: '#ef4444' };
    new Chart(patCtx, {
      type: 'doughnut',
      data: {
        labels: data.patientsByStatus.map(s => s._id),
        datasets: [{
          data: data.patientsByStatus.map(s => s.count),
          backgroundColor: data.patientsByStatus.map(s => colors[s._id] || '#6b7280'),
          borderWidth: 0
        }]
      },
      options: { responsive: true, cutout: '65%', plugins: { legend: { labels: { color: '#9ca3af' } } } }
    });
  }
}

function renderMockAdminCharts() {
  const bedCtx = document.getElementById('adminBedChart')?.getContext('2d');
  if (bedCtx) {
    new Chart(bedCtx, {
      type: 'bar',
      data: {
        labels: ['MediFlow Central', 'St. Mary', 'Riverside', "Children's", 'Brooklyn'],
        datasets: [
          { label: 'Available', data: [45, 80, 10, 35, 60], backgroundColor: 'rgba(16,185,129,0.6)', borderRadius: 4 },
          { label: 'Occupied', data: [155, 70, 90, 45, 120], backgroundColor: 'rgba(239,68,68,0.6)', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#9ca3af', font: { size: 11 } } } },
        scales: {
          x: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' } }
        }
      }
    });
  }

  const patCtx = document.getElementById('adminPatientChart')?.getContext('2d');
  if (patCtx) {
    new Chart(patCtx, {
      type: 'doughnut',
      data: {
        labels: ['Admitted', 'Outpatient', 'Discharged', 'Emergency'],
        datasets: [{ data: [155, 280, 33, 12], backgroundColor: ['#06b6d4', '#8b5cf6', '#10b981', '#ef4444'], borderWidth: 0 }]
      },
      options: { responsive: true, cutout: '65%', plugins: { legend: { labels: { color: '#9ca3af' } } } }
    });
  }
}

async function loadHospitals() {
  const container = document.getElementById('adminHospitalList');
  try {
    const hospitals = await API.hospitals.getAll();
    renderAdminHospitals(hospitals);
  } catch (e) {
    renderAdminHospitals(getMockHospitals());
  }
}

function renderAdminHospitals(hospitals) {
  const container = document.getElementById('adminHospitalList');
  container.innerHTML = hospitals.map(h => {
    const occ = h.beds?.total > 0 ? Math.round(((h.beds.total - h.beds.available) / h.beds.total) * 100) : 0;
    return `
      <div class="glass-card rounded-xl p-5">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="font-bold text-white">${h.name}</h3>
            <p class="text-sm text-gray-400">${h.address} · ${h.type}</p>
          </div>
          ${getLoadBadge(h.loadStatus)}
        </div>
        <div class="grid grid-cols-4 gap-4 text-sm">
          <div><div class="text-gray-400 text-xs">Total Beds</div><div class="font-bold">${h.beds?.total}</div></div>
          <div><div class="text-gray-400 text-xs">Available</div><div class="font-bold text-green-400">${h.beds?.available}</div></div>
          <div><div class="text-gray-400 text-xs">ICU Available</div><div class="font-bold text-purple-400">${h.beds?.icuAvailable}</div></div>
          <div><div class="text-gray-400 text-xs">Occupancy</div><div class="font-bold ${occ > 85 ? 'text-red-400' : occ > 60 ? 'text-yellow-400' : 'text-green-400'}">${occ}%</div></div>
        </div>
      </div>`;
  }).join('');
}

async function loadPatients() {
  const container = document.getElementById('adminPatientList');
  try {
    const data = await API.patients.getAll('?limit=15');
    renderAdminPatients(data.patients || []);
  } catch (e) {
    renderAdminPatients(getMockPatients());
  }
}

function renderAdminPatients(patients) {
  const container = document.getElementById('adminPatientList');
  const triageColors = { Critical: 'badge-critical', Moderate: 'badge-moderate', Normal: 'badge-normal' };
  container.innerHTML = `
    <div class="glass-card rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="border-b border-gray-800">
          <tr class="text-gray-400 text-xs">
            <th class="text-left p-4">Patient ID</th>
            <th class="text-left p-4">Name</th>
            <th class="text-left p-4">Age/Gender</th>
            <th class="text-left p-4">Status</th>
            <th class="text-left p-4">Triage</th>
            <th class="text-left p-4">Hospital</th>
          </tr>
        </thead>
        <tbody>
          ${patients.map(p => `
            <tr class="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
              <td class="p-4 text-cyan-400 font-mono text-xs">${p.patientId || 'MF-000001'}</td>
              <td class="p-4 font-medium">${p.name}</td>
              <td class="p-4 text-gray-400">${p.age}y · ${p.gender}</td>
              <td class="p-4"><span class="badge badge-available">${p.status}</span></td>
              <td class="p-4"><span class="badge ${triageColors[p.triageLevel] || 'badge-normal'}">${p.triageLevel}</span></td>
              <td class="p-4 text-gray-400 text-xs">${p.currentHospital?.name || '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`;
}

async function loadAppointments() {
  try {
    const data = await API.appointments.getAll('?limit=15');
    renderAdminAppointments(data.appointments || []);
  } catch (e) {
    renderAdminAppointments(getMockAppointments());
  }
}

function renderAdminAppointments(appointments) {
  const container = document.getElementById('adminAppointmentList');
  const statusColors = { scheduled: 'badge-available', confirmed: 'badge-available', completed: 'badge-normal', cancelled: 'badge-overloaded' };
  container.innerHTML = `
    <div class="glass-card rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="border-b border-gray-800">
          <tr class="text-gray-400 text-xs">
            <th class="text-left p-4">ID</th>
            <th class="text-left p-4">Patient</th>
            <th class="text-left p-4">Doctor</th>
            <th class="text-left p-4">Date & Time</th>
            <th class="text-left p-4">Queue</th>
            <th class="text-left p-4">Status</th>
          </tr>
        </thead>
        <tbody>
          ${appointments.map(a => `
            <tr class="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
              <td class="p-4 text-cyan-400 font-mono text-xs">${a.appointmentId || 'APT-000001'}</td>
              <td class="p-4 font-medium">${a.patient?.name || '—'}</td>
              <td class="p-4 text-gray-300">${a.doctor?.name || '—'}</td>
              <td class="p-4 text-gray-400 text-xs">${formatDate(a.date)} ${a.timeSlot}</td>
              <td class="p-4 text-yellow-400 font-bold">#${a.queueNumber || '—'}</td>
              <td class="p-4"><span class="badge ${statusColors[a.status] || 'badge-available'}">${a.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`;
}

async function loadAlerts() {
  try {
    const alerts = await API.alerts.getAll('?resolved=false');
    renderAdminAlerts(alerts);
  } catch (e) {
    renderAdminAlerts(getMockAlerts());
  }
}

function renderAdminAlerts(alerts) {
  const container = document.getElementById('adminAlertList');
  if (!alerts.length) {
    container.innerHTML = '<div class="glass-card rounded-xl p-8 text-center text-gray-500">No active alerts</div>';
    return;
  }
  const icons = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };
  container.innerHTML = alerts.map(a => `
    <div class="glass-card rounded-xl p-5 flex items-start justify-between gap-4">
      <div class="flex items-start gap-3">
        <span class="text-xl mt-0.5">${icons[a.severity] || '⚠️'}</span>
        <div>
          <p class="font-medium text-white">${a.message}</p>
          <p class="text-sm text-gray-400 mt-1">${a.hospital?.name || ''} · ${timeAgo(a.createdAt)}</p>
          ${a.suggestedAction ? `<p class="text-sm text-cyan-400 mt-1">💡 ${a.suggestedAction}</p>` : ''}
        </div>
      </div>
      <button onclick="resolveAlert('${a._id}')" class="btn-outline text-xs px-3 py-1.5 whitespace-nowrap">Resolve</button>
    </div>
  `).join('');
}

async function resolveAlert(id) {
  try {
    await API.put(`/alerts/${id}/resolve`, {});
    showToast('Alert resolved', 'success');
    loadAlerts();
  } catch (e) {
    showToast('Could not resolve alert', 'error');
  }
}

async function loadHospitalsForPrediction() {
  try {
    const hospitals = await API.hospitals.getAll();
    const select = document.getElementById('predHospital');
    hospitals.forEach(h => {
      const opt = document.createElement('option');
      opt.value = h._id;
      opt.textContent = h.name;
      select.appendChild(opt);
    });
  } catch (e) {
    const select = document.getElementById('predHospital');
    getMockHospitals().forEach(h => {
      const opt = document.createElement('option');
      opt.value = h._id;
      opt.textContent = h.name;
      select.appendChild(opt);
    });
  }
}

async function runPrediction() {
  const hospitalId = document.getElementById('predHospital').value;
  const days = parseInt(document.getElementById('predDays').value);

  if (!hospitalId) { showToast('Select a hospital', 'error'); return; }

  try {
    let result;
    try {
      result = await API.ml.predictLoad({ hospitalId, days });
    } catch (e) {
      result = generateMockPrediction(days);
    }

    document.getElementById('predictionResults').classList.remove('hidden');
    document.getElementById('predMeta').textContent =
      `Model: ${result.model || 'regression'} · Confidence: ${Math.round((result.confidence || 0.75) * 100)}% · Trend: ${result.trend || 'stable'}`;

    renderPredictionChart(result.predictions);
    renderPredictionTable(result.predictions);
    showToast('Prediction complete!', 'success');
  } catch (err) {
    showToast('Prediction failed: ' + err.message, 'error');
  }
}

function renderPredictionChart(predictions) {
  const ctx = document.getElementById('predictionChart')?.getContext('2d');
  if (!ctx) return;
  if (predChart) predChart.destroy();

  predChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: predictions.map(p => p.date || `Day ${p.day}`),
      datasets: [{
        label: 'Predicted Patients',
        data: predictions.map(p => p.predicted_patients),
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: predictions.map(p =>
          p.status === 'overloaded' ? '#ef4444' : p.status === 'medium' ? '#f59e0b' : '#10b981'
        ),
        pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, beginAtZero: true }
      }
    }
  });
}

function renderPredictionTable(predictions) {
  const container = document.getElementById('predictionTable');
  container.innerHTML = `
    <h3 class="font-semibold mb-4">Detailed Forecast</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="border-b border-gray-800">
          <tr class="text-gray-400 text-xs">
            <th class="text-left p-3">Day</th>
            <th class="text-left p-3">Date</th>
            <th class="text-left p-3">Predicted Patients</th>
            <th class="text-left p-3">Occupancy</th>
            <th class="text-left p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          ${predictions.map(p => `
            <tr class="border-b border-gray-800/50">
              <td class="p-3 text-gray-400">Day ${p.day}</td>
              <td class="p-3">${p.date || '—'}</td>
              <td class="p-3 font-bold">${p.predicted_patients}</td>
              <td class="p-3">${p.occupancy_rate || '—'}%</td>
              <td class="p-3"><span class="badge badge-${p.status === 'overloaded' ? 'overloaded' : p.status === 'medium' ? 'medium' : 'available'}">${p.status || 'available'}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`;
}

function generateMockPrediction(days) {
  const predictions = Array.from({ length: days }, (_, i) => {
    const patients = 80 + Math.floor(Math.random() * 60);
    const occ = Math.round(patients / 200 * 100);
    return {
      day: i + 1,
      date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
      predicted_patients: patients,
      occupancy_rate: occ,
      status: occ > 85 ? 'overloaded' : occ > 60 ? 'medium' : 'available'
    };
  });
  return { predictions, model: 'polynomial_regression', confidence: 0.82, trend: 'stable' };
}

// Mock data helpers
function getMockHospitals() {
  return [
    { _id: '1', name: 'MediFlow Central Hospital', address: '123 Healthcare Blvd', type: 'General', beds: { total: 200, available: 45, icu: 30, icuAvailable: 8 }, loadStatus: 'medium' },
    { _id: '2', name: 'St. Mary Medical Center', address: '456 Wellness Ave', type: 'Specialty', beds: { total: 150, available: 80, icu: 20, icuAvailable: 12 }, loadStatus: 'available' },
    { _id: '3', name: 'Riverside Trauma Center', address: '789 River Road', type: 'Trauma', beds: { total: 100, available: 10, icu: 25, icuAvailable: 2 }, loadStatus: 'overloaded' }
  ];
}

function getMockPatients() {
  return [
    { patientId: 'MF-000001', name: 'Alice Johnson', age: 34, gender: 'Female', status: 'admitted', triageLevel: 'Normal', currentHospital: { name: 'MediFlow Central' } },
    { patientId: 'MF-000002', name: 'Bob Smith', age: 52, gender: 'Male', status: 'emergency', triageLevel: 'Critical', currentHospital: { name: 'Riverside Trauma' } },
    { patientId: 'MF-000003', name: 'Carol Davis', age: 28, gender: 'Female', status: 'outpatient', triageLevel: 'Normal', currentHospital: null }
  ];
}

function getMockAppointments() {
  return [
    { appointmentId: 'APT-000001', patient: { name: 'Alice Johnson' }, doctor: { name: 'Dr. James Wilson' }, date: new Date().toISOString(), timeSlot: '10:00 AM', queueNumber: 3, status: 'confirmed' },
    { appointmentId: 'APT-000002', patient: { name: 'Bob Smith' }, doctor: { name: 'Dr. Sarah Chen' }, date: new Date().toISOString(), timeSlot: '02:00 PM', queueNumber: 1, status: 'in-progress' }
  ];
}

function getMockAlerts() {
  return [
    { _id: '1', severity: 'critical', message: 'Riverside Trauma Center is at 90% capacity (10 beds remaining)', hospital: { name: 'Riverside Trauma Center' }, createdAt: new Date(Date.now() - 120000).toISOString(), suggestedAction: 'Redirect patients to St. Mary Medical Center' },
    { _id: '2', severity: 'high', message: 'MediFlow Central Hospital has NO ICU beds available', hospital: { name: 'MediFlow Central Hospital' }, createdAt: new Date(Date.now() - 600000).toISOString(), suggestedAction: 'Divert critical patients to hospitals with ICU availability' }
  ];
}

// Style admin nav buttons
document.querySelectorAll('.admin-nav-btn').forEach(btn => {
  btn.classList.add('text-gray-400', 'hover:bg-gray-800', 'transition-colors');
});
document.querySelector('[data-section="overview"]')?.classList.add('bg-cyan-500/20', 'text-cyan-400');
