// MediFlow AI – Medicine Finder

let searchTimeout;

function quickSearch(term) {
  document.getElementById('medicineSearch').value = term;
  searchMedicines(term);
}

function searchMedicines(query) {
  clearTimeout(searchTimeout);
  if (!query.trim()) {
    document.getElementById('medicineResults').innerHTML = '';
    document.getElementById('medicineInitial').classList.remove('hidden');
    document.getElementById('medicineEmpty').classList.add('hidden');
    return;
  }

  searchTimeout = setTimeout(() => doSearch(query), 300);
}

async function doSearch(query) {
  document.getElementById('medicineInitial').classList.add('hidden');
  document.getElementById('medicineEmpty').classList.add('hidden');
  document.getElementById('medicineResults').innerHTML = `
    <div class="col-span-3 flex justify-center py-8">
      <div class="spinner"></div>
    </div>
  `;

  try {
    let medicines = await API.medicines.search(query);
    if (!medicines.length) medicines = getMockMedicines().filter(m =>
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.genericName?.toLowerCase().includes(query.toLowerCase()) ||
      m.category?.toLowerCase().includes(query.toLowerCase())
    );
    renderMedicines(medicines);
  } catch (e) {
    const mock = getMockMedicines().filter(m =>
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.genericName?.toLowerCase().includes(query.toLowerCase()) ||
      m.category?.toLowerCase().includes(query.toLowerCase())
    );
    renderMedicines(mock);
  }
}

function renderMedicines(medicines) {
  const container = document.getElementById('medicineResults');

  if (!medicines.length) {
    container.innerHTML = '';
    document.getElementById('medicineEmpty').classList.remove('hidden');
    return;
  }

  container.innerHTML = medicines.map(m => {
    const expiry = m.expiryDate ? new Date(m.expiryDate).toLocaleDateString() : 'N/A';
    const isExpiringSoon = m.expiryDate && new Date(m.expiryDate) < new Date(Date.now() + 30 * 86400000);

    return `
      <div class="glass-card rounded-2xl p-5 hover:border-cyan-500/30 transition-all animate-fade-in">
        <div class="flex items-start justify-between mb-3">
          <div class="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-xl">💊</div>
          <span class="badge ${m.isAvailable ? 'badge-available' : 'badge-overloaded'}">
            ${m.isAvailable ? 'Available' : 'Out of Stock'}
          </span>
        </div>

        <h3 class="font-bold text-white mb-1">${m.name}</h3>
        ${m.genericName ? `<p class="text-xs text-gray-400 mb-2">${m.genericName}</p>` : ''}

        <div class="space-y-2 text-sm mb-4">
          <div class="flex justify-between">
            <span class="text-gray-400">Category</span>
            <span class="text-cyan-400">${m.category || 'General'}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">Quantity</span>
            <span class="${m.quantity < 20 ? 'text-yellow-400' : 'text-white'}">${m.quantity} ${m.unit || 'units'}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">Price</span>
            <span class="text-green-400 font-semibold">$${m.price?.toFixed(2) || '0.00'}</span>
          </div>
          ${m.requiresPrescription ? `
            <div class="flex items-center gap-1 text-yellow-400 text-xs">
              <span>⚠️</span> Prescription required
            </div>` : ''}
          ${isExpiringSoon ? `
            <div class="flex items-center gap-1 text-orange-400 text-xs">
              <span>⏰</span> Expires: ${expiry}
            </div>` : ''}
        </div>

        ${m.hospital ? `
          <div class="border-t border-gray-800 pt-3">
            <div class="text-xs text-gray-500 mb-1">Available at:</div>
            <div class="font-medium text-sm text-white">${m.hospital.name}</div>
            <div class="text-xs text-gray-400">${m.hospital.city || ''} · ${m.hospital.phone || ''}</div>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function getMockMedicines() {
  return [
    { name: 'Paracetamol', genericName: 'Acetaminophen', category: 'Analgesic', quantity: 500, unit: 'tablets', price: 5.00, isAvailable: true, hospital: { name: 'MediFlow Central Hospital', city: 'New York', phone: '+1-555-0101' } },
    { name: 'Amoxicillin', genericName: 'Amoxicillin', category: 'Antibiotic', quantity: 200, unit: 'capsules', price: 15.00, isAvailable: true, requiresPrescription: true, hospital: { name: 'MediFlow Central Hospital', city: 'New York', phone: '+1-555-0101' } },
    { name: 'Metformin', genericName: 'Metformin HCl', category: 'Antidiabetic', quantity: 300, unit: 'tablets', price: 12.00, isAvailable: true, requiresPrescription: true, hospital: { name: 'St. Mary Medical Center', city: 'New York', phone: '+1-555-0102' } },
    { name: 'Atorvastatin', genericName: 'Atorvastatin', category: 'Statin', quantity: 150, unit: 'tablets', price: 25.00, isAvailable: true, requiresPrescription: true, hospital: { name: 'St. Mary Medical Center', city: 'New York', phone: '+1-555-0102' } },
    { name: 'Ibuprofen', genericName: 'Ibuprofen', category: 'NSAID', quantity: 400, unit: 'tablets', price: 8.00, isAvailable: true, hospital: { name: 'Riverside Trauma Center', city: 'New York', phone: '+1-555-0103' } },
    { name: 'Omeprazole', genericName: 'Omeprazole', category: 'PPI', quantity: 250, unit: 'capsules', price: 18.00, isAvailable: true, requiresPrescription: true, hospital: { name: 'Riverside Trauma Center', city: 'New York', phone: '+1-555-0103' } },
    { name: 'Salbutamol Inhaler', genericName: 'Albuterol', category: 'Bronchodilator', quantity: 80, unit: 'inhalers', price: 35.00, isAvailable: true, requiresPrescription: true, hospital: { name: 'Brooklyn General Hospital', city: 'New York', phone: '+1-555-0105' } },
    { name: 'Cetirizine', genericName: 'Cetirizine HCl', category: 'Antihistamine', quantity: 350, unit: 'tablets', price: 7.00, isAvailable: true, hospital: { name: 'MediFlow Central Hospital', city: 'New York', phone: '+1-555-0101' } },
    { name: 'Insulin Glargine', genericName: 'Insulin', category: 'Antidiabetic', quantity: 0, unit: 'vials', price: 85.00, isAvailable: false, requiresPrescription: true, hospital: { name: 'St. Mary Medical Center', city: 'New York', phone: '+1-555-0102' } },
    { name: 'Lisinopril', genericName: 'Lisinopril', category: 'ACE Inhibitor', quantity: 180, unit: 'tablets', price: 20.00, isAvailable: true, requiresPrescription: true, hospital: { name: "Children's Health Institute", city: 'New York', phone: '+1-555-0104' } }
  ];
}

// Load all medicines on page load
(async () => {
  try {
    const medicines = await API.medicines.getAll('?available=true');
    if (medicines.length) {
      document.getElementById('medicineInitial').classList.add('hidden');
      renderMedicines(medicines);
    }
  } catch (e) {
    // Keep initial state
  }
})();
