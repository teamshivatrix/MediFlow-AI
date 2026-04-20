// MediFlow AI – Dashboard Logic

let appointmentsChart, patientStatusChart;

async function loadDashboard() {
  try {
    const [overview, chartData, alerts] = await Promise.all([
      API.dashboard.overview(),
      API.dashboard.charts(7),
      API.alerts.getAll('?resolved=false')
    ]);

    renderStats(overview);
    renderCharts(chartData);
    renderHospitalLoad(chartData.hospitalLoad);
    renderAlerts(alerts);
  } catch (err) {
    console.error('Dashboard load error:', err);
    renderMockData();
  }
}

function renderStats(data) {
  document.getElementById('statTotalHospitals').textContent = data.hospitals?.total ?? '—';
  document.getElementById('statAvailableHospitals').textContent = `${data.hospitals?.available ?? 0} available`;
  document.getElementById('statAvailableBeds').textContent = data.beds?.available ?? '—';
  document.getElementById('statTotalBeds').textContent = `of ${data.beds?.total ?? 0} total`;
  document.getElementById('statICUAvailable').textContent = data.beds?.icuAvailable ?? '—';
  document.getElementById('statICUTotal').textContent = `of ${data.beds?.icu ?? 0} ICU beds`;
  document.getElementById('statPatients').textContent =
    (data.patients?.admitted ?? 0) + (data.patients?.outpatient ?? 0);
  document.getElementById('statEmergency').textContent = `${data.patients?.emergency ?? 0} emergency`;
}

function renderCharts(data) {
  // Appointments line chart
  const apptCtx = document.getElementById('appointmentsChart')?.getContext('2d');
  if (apptCtx) {
    const labels = data.dailyAppointments?.map(d => d._id) ?? [];
    const counts = data.dailyAppointments?.map(d => d.count) ?? [];

    if (appointmentsChart) appointmentsChart.destroy();
    appointmentsChart = new Chart(apptCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Appointments',
          data: counts,
          borderColor: '#06b6d4',
          backgroundColor: 'rgba(6, 182, 212, 0.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#06b6d4',
          pointRadius: 4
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

  // Patient status donut
  const statusCtx = document.getElementById('patientStatusChart')?.getContext('2d');
  if (statusCtx && data.patientsByStatus?.length) {
    const statusColors = {
      admitted: '#06b6d4', outpatient: '#8b5cf6',
      discharged: '#10b981', emergency: '#ef4444'
    };
    const labels = data.patientsByStatus.map(s => s._id);
    const counts = data.patientsByStatus.map(s => s.count);
    const colors = labels.map(l => statusColors[l] || '#6b7280');

    if (patientStatusChart) patientStatusChart.destroy();
    patientStatusChart = new Chart(statusCtx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{ data: counts, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }]
      },
      options: {
        responsive: true,
        cutout: '70%',
        plugins: { legend: { display: false } }
      }
    });

    // Legend
    const legend = document.getElementById('patientStatusLegend');
    if (legend) {
      legend.innerHTML = labels.map((l, i) => `
        <div class="flex items-center justify-between text-sm">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full" style="background:${colors[i]}"></div>
            <span class="text-gray-300 capitalize">${l}</span>
          </div>
          <span class="font-semibold text-white">${counts[i]}</span>
        </div>
      `).join('');
    }
  }
}

function renderHospitalLoad(hospitals) {
  const container = document.getElementById('hospitalLoadList');
  if (!container || !hospitals?.length) return;

  container.innerHTML = hospitals.map(h => {
    const total = h.beds?.total || 1;
    const available = h.beds?.available || 0;
    const pct = Math.round(((total - available) / total) * 100);
    const colorClass = h.loadStatus === 'available' ? 'progress-green' :
                       h.loadStatus === 'medium' ? 'progress-yellow' : 'progress-red';
    return `
      <div class="flex items-center gap-3">
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between mb-1">
            <span class="text-sm font-medium text-white truncate">${h.name}</span>
            ${getLoadBadge(h.loadStatus)}
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${colorClass}" style="width:${pct}%"></div>
          </div>
          <div class="text-xs text-gray-500 mt-1">${available} beds available · ${pct}% occupied</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderAlerts(alerts) {
  const container = document.getElementById('alertsList');
  const badge = document.getElementById('alertBadge');
  if (!container) return;

  if (badge) badge.textContent = alerts.length;

  if (!alerts.length) {
    container.innerHTML = '<p class="text-gray-500 text-sm">No active alerts</p>';
    return;
  }

  const severityIcon = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };
  container.innerHTML = alerts.map(a => `
    <div class="flex items-start gap-3 p-3 rounded-xl bg-gray-900/50 border border-gray-800">
      <span class="text-lg mt-0.5">${severityIcon[a.severity] || '⚠️'}</span>
      <div class="flex-1 min-w-0">
        <p class="text-sm text-white">${a.message}</p>
        <p class="text-xs text-gray-500 mt-1">${a.hospital?.name || ''} · ${timeAgo(a.createdAt)}</p>
        ${a.suggestedAction ? `<p class="text-xs text-cyan-400 mt-1">💡 ${a.suggestedAction}</p>` : ''}
      </div>
    </div>
  `).join('');
}

// Fallback mock data when API is unavailable
function renderMockData() {
  document.getElementById('statTotalHospitals').textContent = '5';
  document.getElementById('statAvailableHospitals').textContent = '3 available';
  document.getElementById('statAvailableBeds').textContent = '230';
  document.getElementById('statTotalBeds').textContent = 'of 710 total';
  document.getElementById('statICUAvailable').textContent = '39';
  document.getElementById('statICUTotal').textContent = 'of 112 ICU beds';
  document.getElementById('statPatients').textContent = '480';
  document.getElementById('statEmergency').textContent = '12 emergency';

  // Mock chart
  const apptCtx = document.getElementById('appointmentsChart')?.getContext('2d');
  if (apptCtx) {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data = [42, 58, 51, 67, 73, 38, 29];
    if (appointmentsChart) appointmentsChart.destroy();
    appointmentsChart = new Chart(apptCtx, {
      type: 'line',
      data: {
        labels: days,
        datasets: [{
          label: 'Appointments',
          data,
          borderColor: '#06b6d4',
          backgroundColor: 'rgba(6, 182, 212, 0.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#06b6d4',
          pointRadius: 4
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

  const mockHospitals = [
    { name: 'MediFlow Central Hospital', beds: { total: 200, available: 45 }, loadStatus: 'medium' },
    { name: 'St. Mary Medical Center', beds: { total: 150, available: 80 }, loadStatus: 'available' },
    { name: 'Riverside Trauma Center', beds: { total: 100, available: 10 }, loadStatus: 'overloaded' },
    { name: 'Children\'s Health Institute', beds: { total: 80, available: 35 }, loadStatus: 'available' },
    { name: 'Brooklyn General Hospital', beds: { total: 180, available: 60 }, loadStatus: 'medium' }
  ];
  renderHospitalLoad(mockHospitals);

  document.getElementById('alertsList').innerHTML = `
    <div class="flex items-start gap-3 p-3 rounded-xl bg-gray-900/50 border border-gray-800">
      <span class="text-lg">🔴</span>
      <div>
        <p class="text-sm text-white">Riverside Trauma Center is at 90% capacity</p>
        <p class="text-xs text-gray-500 mt-1">2 minutes ago</p>
        <p class="text-xs text-cyan-400 mt-1">💡 Redirect patients to St. Mary Medical Center</p>
      </div>
    </div>
  `;
  document.getElementById('alertBadge').textContent = '1';
}

// Init
loadDashboard();
setInterval(loadDashboard, CONFIG.REFRESH_INTERVAL);
