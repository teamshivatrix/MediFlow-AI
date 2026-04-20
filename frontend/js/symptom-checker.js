// MediFlow AI – Symptom Checker

let symptoms = [];

function addSymptom() {
  const input = document.getElementById('symptomInput');
  const val = input.value.trim();
  if (!val || symptoms.includes(val)) { input.value = ''; return; }
  symptoms.push(val);
  input.value = '';
  renderSymptomTags();
}

function addQuickSymptom(symptom) {
  if (!symptoms.includes(symptom)) {
    symptoms.push(symptom);
    renderSymptomTags();
  }
}

function removeSymptom(symptom) {
  symptoms = symptoms.filter(s => s !== symptom);
  renderSymptomTags();
}

function renderSymptomTags() {
  const container = document.getElementById('symptomTags');
  container.innerHTML = symptoms.map(s => `
    <span class="symptom-tag" onclick="removeSymptom('${s}')">
      ${s} <span class="text-xs">✕</span>
    </span>
  `).join('');
}

async function analyzeSymptoms() {
  if (!symptoms.length) {
    showToast('Please add at least one symptom', 'error');
    return;
  }

  const btn = document.getElementById('analyzeBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Analyzing...';

  const age = parseInt(document.getElementById('patientAge').value) || null;
  const gender = document.getElementById('patientGender').value || null;
  const heartRate = parseInt(document.getElementById('heartRate').value) || null;
  const oxygenSat = parseInt(document.getElementById('oxygenSat').value) || null;
  const temperature = parseFloat(document.getElementById('temperature').value) || null;
  const bloodPressureSystolic = parseInt(document.getElementById('bloodPressure').value) || null;

  const vitals = {};
  if (heartRate) vitals.heartRate = heartRate;
  if (oxygenSat) vitals.oxygenSat = oxygenSat;
  if (temperature) vitals.temperature = temperature;
  if (bloodPressureSystolic) vitals.bloodPressureSystolic = bloodPressureSystolic;

  try {
    const [symptomResult, triageResult] = await Promise.all([
      API.ml.symptomCheck({ symptoms, age, gender }),
      API.ml.triage({ symptoms, vitals: Object.keys(vitals).length ? vitals : null })
    ]);

    renderResults(symptomResult, triageResult);
  } catch (err) {
    // Fallback to local analysis
    const result = localSymptomCheck(symptoms);
    const triage = localTriage(symptoms, vitals);
    renderResults(result, triage);
  }

  btn.disabled = false;
  btn.innerHTML = '🤖 Analyze with AI';
}

function renderResults(symptomResult, triageResult) {
  document.getElementById('resultsPlaceholder').classList.add('hidden');
  document.getElementById('diagnosisResult').classList.remove('hidden');

  // Triage card
  const triageColors = { Critical: '#ef4444', Moderate: '#f59e0b', Normal: '#10b981' };
  const triageIcons = { Critical: '🔴', Moderate: '🟡', Normal: '🟢' };
  const level = triageResult.triageLevel || 'Normal';
  const color = triageColors[level];

  const triageCard = document.getElementById('triageCard');
  triageCard.className = `glass-card rounded-2xl p-6 triage-${level.toLowerCase()}`;

  document.getElementById('triageIcon').textContent = triageIcons[level];
  document.getElementById('triageLevel').textContent = level;
  document.getElementById('triageLevel').style.color = color;
  document.getElementById('triageAction').textContent = triageResult.action || '';
  document.getElementById('confidenceBadge').textContent =
    `${Math.round((symptomResult.confidence || 0.75) * 100)}% confidence`;

  // Diagnosis
  document.getElementById('diseaseResult').textContent = symptomResult.disease || 'General Illness';
  const deptEl = document.getElementById('departmentResult');
  deptEl.textContent = symptomResult.department || 'General Medicine';
  deptEl.className = `badge badge-${level === 'Critical' ? 'critical' : level === 'Moderate' ? 'moderate' : 'normal'}`;

  // Other conditions
  const condList = document.getElementById('conditionsList');
  if (symptomResult.all_possible_conditions?.length > 1) {
    condList.innerHTML = `
      <p class="text-xs text-gray-500 mb-2">Other possible conditions:</p>
      ${symptomResult.all_possible_conditions.slice(1).map(c => `
        <div class="flex items-center justify-between text-sm py-1.5 border-b border-gray-800">
          <span class="text-gray-300">${c.disease}</span>
          <span class="badge badge-${c.severity.toLowerCase()}">${c.severity}</span>
        </div>
      `).join('')}
    `;
  } else {
    condList.innerHTML = '';
  }

  // Recommendations
  const recList = document.getElementById('recommendationsList');
  const recs = symptomResult.recommendations || ['Consult a doctor'];
  recList.innerHTML = recs.map(r => `
    <li class="flex items-start gap-2 text-sm">
      <span class="text-cyan-400 mt-0.5">→</span>
      <span class="text-gray-300">${r}</span>
    </li>
  `).join('');

  // Scroll to results
  document.getElementById('diagnosisResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Local fallback
function localSymptomCheck(symptoms) {
  const map = {
    'chest pain': { disease: 'Cardiac Issue', department: 'Cardiology', severity: 'Critical' },
    'shortness of breath': { disease: 'Respiratory Issue', department: 'Pulmonology', severity: 'Critical' },
    'fever': { disease: 'Infection', department: 'General Medicine', severity: 'Moderate' },
    'headache': { disease: 'Tension Headache', department: 'Neurology', severity: 'Normal' },
    'cough': { disease: 'Respiratory Infection', department: 'Pulmonology', severity: 'Normal' },
    'nausea': { disease: 'GI Upset', department: 'General Medicine', severity: 'Normal' },
    'back pain': { disease: 'Musculoskeletal Pain', department: 'Orthopedics', severity: 'Normal' },
    'dizziness': { disease: 'Vertigo', department: 'Neurology', severity: 'Moderate' },
    'abdominal pain': { disease: 'GI Disorder', department: 'Gastroenterology', severity: 'Moderate' },
    'fatigue': { disease: 'General Fatigue', department: 'General Medicine', severity: 'Normal' }
  };

  const lower = symptoms.map(s => s.toLowerCase());
  let best = { disease: 'General Illness', department: 'General Medicine', severity: 'Normal' };
  const priority = { Critical: 3, Moderate: 2, Normal: 1 };

  for (const s of lower) {
    for (const [key, val] of Object.entries(map)) {
      if (s.includes(key) || key.includes(s)) {
        if (priority[val.severity] > priority[best.severity]) best = val;
      }
    }
  }

  return {
    disease: best.disease,
    department: best.department,
    severity: best.severity,
    confidence: 0.72,
    recommendations: [
      `Visit ${best.department} department`,
      best.severity === 'Critical' ? 'Seek immediate emergency care' : 'Schedule an appointment'
    ],
    all_possible_conditions: []
  };
}

function localTriage(symptoms, vitals) {
  const critical = ['chest pain', 'stroke', 'unconscious', 'severe bleeding', 'difficulty breathing'];
  const moderate = ['high fever', 'severe pain', 'vomiting blood', 'fracture'];
  const lower = symptoms.map(s => s.toLowerCase()).join(' ');

  let level = 'Normal';
  if (critical.some(s => lower.includes(s))) level = 'Critical';
  else if (moderate.some(s => lower.includes(s))) level = 'Moderate';

  if (vitals?.heartRate > 120 || vitals?.oxygenSat < 90) level = 'Critical';

  return {
    triageLevel: level,
    action: level === 'Critical' ? 'Immediate emergency care required' :
            level === 'Moderate' ? 'Urgent care within 30 minutes' : 'Standard queue',
    confidence: 0.78
  };
}
