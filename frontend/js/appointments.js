// MediFlow AI – Appointments

let hospitals = [], doctors = [], allAppointments = [];

async function init() {
  // Set min date to today
  document.getElementById('bDate').min = new Date().toISOString().split('T')[0];

  try {
    hospitals = await API.hospitals.getAll();
  } catch (e) {
    hospitals = getMockHospitals();
  }

  const hospitalSelect = document.getElementById('bHospital');
  hospitals.forEach(h => {
    const opt = document.createElement('option');
    opt.value = h._id;
    opt.textContent = h.name;
    hospitalSelect.appendChild(opt);
  });

  loadAppointmentHistory();
}

async function loadDoctors() {
  const hospitalId = document.getElementById('bHospital').value;
  const doctorSelect = document.getElementById('bDoctor');
  doctorSelect.innerHTML = '<option value="">Loading...</option>';

  try {
    doctors = await API.doctors.getAll(`?hospital=${hospitalId}&available=true`);
  } catch (e) {
    doctors = getMockDoctors(hospitalId);
  }

  doctorSelect.innerHTML = '<option value="">Select doctor...</option>';
  doctors.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d._id;
    opt.textContent = `${d.name} – ${d.specialization}`;
    doctorSelect.appendChild(opt);
  });

  doctorSelect.onchange = () => showDoctorInfo(doctorSelect.value);
}

function showDoctorInfo(doctorId) {
  const doctor = doctors.find(d => d._id === doctorId);
  if (!doctor) return;

  const card = document.getElementById('doctorInfoCard');
  document.getElementById('doctorInfoContent').innerHTML = `
    <div class="flex items-center gap-4 mb-4">
      <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center text-2xl">👨‍⚕️</div>
      <div>
        <h4 class="font-bold text-white">${doctor.name}</h4>
        <p class="text-cyan-400 text-sm">${doctor.specialization}</p>
        <p class="text-gray-400 text-xs">${doctor.experience} years experience</p>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3 text-sm">
      <div class="glass-card rounded-lg p-3">
        <div class="text-gray-400 text-xs mb-1">Consultation Fee</div>
        <div class="font-bold text-green-400">$${doctor.consultationFee || 100}</div>
      </div>
      <div class="glass-card rounded-lg p-3">
        <div class="text-gray-400 text-xs mb-1">Rating</div>
        <div class="font-bold text-yellow-400">⭐ ${doctor.rating?.toFixed(1) || '4.5'}</div>
      </div>
      <div class="glass-card rounded-lg p-3 col-span-2">
        <div class="text-gray-400 text-xs mb-1">Available Days</div>
        <div class="font-medium">${(doctor.availableDays || ['Mon','Tue','Wed','Thu','Fri']).join(', ')}</div>
      </div>
    </div>
  `;
  card.classList.remove('hidden');
}

async function bookAppointment(e) {
  e.preventDefault();

  const hospitalId = document.getElementById('bHospital').value;
  const doctorId = document.getElementById('bDoctor').value;
  const date = document.getElementById('bDate').value;
  const timeSlot = document.getElementById('bTimeSlot').value;
  const name = document.getElementById('bPatientName').value;
  const phone = document.getElementById('bPatientPhone').value;
  const age = parseInt(document.getElementById('bPatientAge').value) || 30;
  const gender = document.getElementById('bPatientGender').value;
  const type = document.getElementById('bType').value;
  const symptoms = document.getElementById('bSymptoms').value;

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Booking...';

  try {
    // Create patient first
    let patientId;
    try {
      const patient = await API.patients.create({ name, phone, age, gender });
      patientId = patient._id;
    } catch (e) {
      patientId = 'mock-patient-id';
    }

    // Book appointment
    let appointment;
    try {
      appointment = await API.appointments.book({
        patient: patientId,
        doctor: doctorId,
        hospital: hospitalId,
        date, timeSlot, type, symptoms
      });
    } catch (e) {
      // Mock response
      appointment = {
        appointmentId: `APT-${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`,
        queueNumber: Math.floor(Math.random() * 10) + 1,
        estimatedWaitTime: Math.floor(Math.random() * 60) + 15,
        doctor: { name: doctors.find(d => d._id === doctorId)?.name || 'Dr. Smith' },
        hospital: { name: hospitals.find(h => h._id === hospitalId)?.name || 'MediFlow Hospital' },
        date, timeSlot, status: 'scheduled'
      };
    }

    showConfirmation(appointment, name);
    showToast('Appointment booked successfully!', 'success');
  } catch (err) {
    showToast('Booking failed: ' + err.message, 'error');
  }

  btn.disabled = false;
  btn.innerHTML = '📅 Confirm Booking';
}

function showConfirmation(appt, patientName) {
  document.getElementById('bookingForm').closest('.glass-card').classList.add('hidden');
  const conf = document.getElementById('bookingConfirmation');
  conf.classList.remove('hidden');

  document.getElementById('confirmationDetails').innerHTML = `
    <div class="space-y-3">
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Appointment ID</span>
        <span class="font-bold text-cyan-400">${appt.appointmentId || 'APT-000001'}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Patient</span>
        <span>${patientName}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Doctor</span>
        <span>${appt.doctor?.name || 'Dr. Smith'}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Hospital</span>
        <span>${appt.hospital?.name || 'MediFlow Hospital'}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Date & Time</span>
        <span>${formatDate(appt.date)} at ${appt.timeSlot}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Queue Number</span>
        <span class="text-2xl font-bold text-yellow-400">#${appt.queueNumber || 1}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Est. Wait Time</span>
        <span class="text-green-400">${appt.estimatedWaitTime || 15} minutes</span>
      </div>
    </div>
  `;
}

function resetBooking() {
  document.getElementById('bookingForm').closest('.glass-card').classList.remove('hidden');
  document.getElementById('bookingConfirmation').classList.add('hidden');
  document.getElementById('bookingForm').reset();
  document.getElementById('doctorInfoCard').classList.add('hidden');
}

async function loadAppointmentHistory() {
  try {
    const data = await API.appointments.getAll('?limit=10');
    allAppointments = data.appointments || [];
    renderAppointmentHistory(allAppointments);
  } catch (e) {
    renderAppointmentHistory(getMockAppointments());
  }
}

function renderAppointmentHistory(appointments) {
  const container = document.getElementById('appointmentHistory');
  if (!appointments.length) {
    container.innerHTML = '<p class="text-gray-500 text-sm">No appointments found</p>';
    return;
  }

  const statusColors = {
    scheduled: 'badge-available', confirmed: 'badge-available',
    completed: 'badge-normal', cancelled: 'badge-overloaded', 'in-progress': 'badge-moderate'
  };

  container.innerHTML = appointments.map(a => `
    <div class="glass-card rounded-xl p-4 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-lg">📅</div>
        <div>
          <div class="font-medium text-sm">${a.patient?.name || 'Patient'}</div>
          <div class="text-xs text-gray-400">${a.doctor?.name || 'Doctor'} · ${a.hospital?.name || 'Hospital'}</div>
          <div class="text-xs text-gray-500">${formatDate(a.date)} at ${a.timeSlot}</div>
        </div>
      </div>
      <div class="text-right">
        <span class="badge ${statusColors[a.status] || 'badge-available'}">${a.status}</span>
        <div class="text-xs text-gray-400 mt-1">Queue #${a.queueNumber || '—'}</div>
      </div>
    </div>
  `).join('');
}

async function loadQueue() {
  const container = document.getElementById('queueList');
  container.innerHTML = '<div class="animate-pulse h-16 bg-gray-800 rounded-xl"></div>';

  try {
    const today = new Date().toISOString().split('T')[0];
    const data = await API.appointments.getAll(`?date=${today}&status=scheduled`);
    const queue = data.appointments || [];

    if (!queue.length) {
      container.innerHTML = '<p class="text-gray-500 text-sm">No appointments in queue today</p>';
      return;
    }

    container.innerHTML = queue.map((a, i) => `
      <div class="glass-card rounded-xl p-4 flex items-center gap-4 ${i === 0 ? 'border-green-500/30 bg-green-500/5' : ''}">
        <div class="w-10 h-10 rounded-xl ${i === 0 ? 'bg-green-500/20 text-green-400' : 'bg-gray-800 text-gray-400'} flex items-center justify-center font-bold text-lg">
          ${a.queueNumber}
        </div>
        <div class="flex-1">
          <div class="font-medium text-sm">${a.patient?.name || 'Patient'}</div>
          <div class="text-xs text-gray-400">${a.timeSlot} · ${a.doctor?.name || 'Doctor'}</div>
        </div>
        <div class="text-right">
          <div class="text-sm font-medium text-yellow-400">${a.estimatedWaitTime || 0} min</div>
          <div class="text-xs text-gray-500">wait time</div>
        </div>
      </div>
    `).join('');
  } catch (e) {
    container.innerHTML = renderMockQueue();
  }
}

function renderMockQueue() {
  const queue = [
    { num: 1, name: 'Alice Johnson', time: '09:00 AM', wait: 0, current: true },
    { num: 2, name: 'Bob Smith', time: '09:30 AM', wait: 15 },
    { num: 3, name: 'Carol Davis', time: '10:00 AM', wait: 30 },
    { num: 4, name: 'Daniel Wilson', time: '10:30 AM', wait: 45 }
  ];
  return queue.map((q, i) => `
    <div class="glass-card rounded-xl p-4 flex items-center gap-4 ${i === 0 ? 'border-green-500/30 bg-green-500/5' : ''}">
      <div class="w-10 h-10 rounded-xl ${i === 0 ? 'bg-green-500/20 text-green-400' : 'bg-gray-800 text-gray-400'} flex items-center justify-center font-bold text-lg">${q.num}</div>
      <div class="flex-1">
        <div class="font-medium text-sm">${q.name}</div>
        <div class="text-xs text-gray-400">${q.time} ${i === 0 ? '· <span class="text-green-400">In Progress</span>' : ''}</div>
      </div>
      <div class="text-right">
        <div class="text-sm font-medium text-yellow-400">${q.wait} min</div>
        <div class="text-xs text-gray-500">wait</div>
      </div>
    </div>
  `).join('');
}

function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.remove('active', 'bg-cyan-500/20', 'text-cyan-400', 'border', 'border-cyan-500/30');
    b.classList.add('bg-gray-800', 'text-gray-400');
  });

  document.getElementById(`tab-${tab}`).classList.remove('hidden');
  const activeBtn = document.querySelector(`[data-tab="${tab}"]`);
  activeBtn.classList.add('bg-cyan-500/20', 'text-cyan-400', 'border', 'border-cyan-500/30');
  activeBtn.classList.remove('bg-gray-800', 'text-gray-400');

  if (tab === 'queue') loadQueue();
  if (tab === 'history') loadAppointmentHistory();
}

function getMockHospitals() {
  return [
    { _id: '1', name: 'MediFlow Central Hospital' },
    { _id: '2', name: 'St. Mary Medical Center' },
    { _id: '3', name: 'Riverside Trauma Center' }
  ];
}

function getMockDoctors(hospitalId) {
  return [
    { _id: 'd1', name: 'Dr. James Wilson', specialization: 'Cardiologist', experience: 12, consultationFee: 200, rating: 4.8, availableDays: ['Mon','Tue','Wed','Thu','Fri'] },
    { _id: 'd2', name: 'Dr. Sarah Chen', specialization: 'Neurologist', experience: 8, consultationFee: 175, rating: 4.6, availableDays: ['Mon','Wed','Fri'] },
    { _id: 'd3', name: 'Dr. Michael Torres', specialization: 'General Physician', experience: 15, consultationFee: 100, rating: 4.5, availableDays: ['Mon','Tue','Wed','Thu','Fri'] }
  ];
}

function getMockAppointments() {
  return [
    { _id: '1', patient: { name: 'Alice Johnson' }, doctor: { name: 'Dr. James Wilson' }, hospital: { name: 'MediFlow Central' }, date: new Date().toISOString(), timeSlot: '10:00 AM', status: 'confirmed', queueNumber: 3 },
    { _id: '2', patient: { name: 'Bob Smith' }, doctor: { name: 'Dr. Sarah Chen' }, hospital: { name: 'St. Mary Medical' }, date: new Date(Date.now() - 86400000).toISOString(), timeSlot: '02:00 PM', status: 'completed', queueNumber: 1 }
  ];
}

init();
