const axios = require('axios');
const Prediction = require('../models/Prediction');
const Hospital = require('../models/Hospital');
const Appointment = require('../models/Appointment');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

exports.predictLoad = async (req, res) => {
  try {
    const { hospitalId, days = 7 } = req.body;

    // Gather historical data
    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

    // Get last 30 days appointment counts
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const appointments = await Appointment.aggregate([
      { $match: { hospital: hospital._id, date: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const historicalData = appointments.map(a => ({ date: a._id, count: a.count }));

    // Call ML service
    let prediction;
    try {
      const response = await axios.post(`${ML_URL}/predict/load`, {
        historical_data: historicalData,
        current_patients: hospital.currentPatients,
        total_beds: hospital.beds.total,
        days_ahead: days
      }, { timeout: 10000 });
      prediction = response.data;
    } catch (mlErr) {
      // Fallback: simple moving average
      const avg = historicalData.length > 0
        ? historicalData.reduce((s, d) => s + d.count, 0) / historicalData.length
        : hospital.currentPatients;
      prediction = {
        predictions: Array.from({ length: days }, (_, i) => ({
          day: i + 1,
          predicted_patients: Math.round(avg * (1 + (Math.random() - 0.5) * 0.2))
        })),
        model: 'fallback_moving_average',
        confidence: 0.65
      };
    }

    // Save prediction
    await Prediction.create({
      hospital: hospitalId,
      type: 'load',
      inputData: { historicalData, days },
      prediction,
      confidence: prediction.confidence || 0.75,
      model: prediction.model || 'regression'
    });

    res.json({ hospital: hospital.name, ...prediction });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.symptomCheck = async (req, res) => {
  try {
    const { symptoms, age, gender } = req.body;
    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({ error: 'Symptoms required' });
    }

    let result;
    try {
      const response = await axios.post(`${ML_URL}/predict/symptoms`, {
        symptoms, age, gender
      }, { timeout: 10000 });
      result = response.data;
    } catch (mlErr) {
      // Fallback rule-based
      result = fallbackSymptomCheck(symptoms);
    }

    await Prediction.create({
      type: 'symptom',
      inputData: { symptoms, age, gender },
      prediction: result,
      confidence: result.confidence || 0.7,
      model: result.model || 'rule_based'
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.triage = async (req, res) => {
  try {
    const { symptoms, vitals } = req.body;

    let result;
    try {
      const response = await axios.post(`${ML_URL}/predict/triage`, {
        symptoms, vitals
      }, { timeout: 10000 });
      result = response.data;
    } catch (mlErr) {
      result = fallbackTriage(symptoms, vitals);
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.recommendHospital = async (req, res) => {
  try {
    const { lat, lng, triageLevel, requiredDepartment } = req.body;

    const hospitals = await Hospital.find({
      isActive: true,
      'beds.available': { $gt: 0 },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 100000
        }
      }
    }).limit(10);

    // Score each hospital
    const scored = hospitals.map(h => {
      let score = 0;
      // Availability score (0-40)
      const availRate = h.beds.total > 0 ? h.beds.available / h.beds.total : 0;
      score += availRate * 40;
      // ICU score for critical patients (0-30)
      if (triageLevel === 'Critical' && h.beds.icuAvailable > 0) score += 30;
      // Wait time score (0-20)
      score += Math.max(0, 20 - h.waitingTime / 5);
      // Load status (0-10)
      if (h.loadStatus === 'available') score += 10;
      else if (h.loadStatus === 'medium') score += 5;

      return { hospital: h, score: Math.round(score) };
    });

    scored.sort((a, b) => b.score - a.score);
    res.json(scored.slice(0, 5));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Fallback rule-based symptom checker
function fallbackSymptomCheck(symptoms) {
  const symptomMap = {
    'chest pain': { disease: 'Cardiac Issue', department: 'Cardiology', severity: 'Critical' },
    'shortness of breath': { disease: 'Respiratory Issue', department: 'Pulmonology', severity: 'Critical' },
    'fever': { disease: 'Infection / Viral Fever', department: 'General Medicine', severity: 'Moderate' },
    'headache': { disease: 'Migraine / Tension Headache', department: 'Neurology', severity: 'Normal' },
    'abdominal pain': { disease: 'Gastrointestinal Issue', department: 'Gastroenterology', severity: 'Moderate' },
    'back pain': { disease: 'Musculoskeletal Issue', department: 'Orthopedics', severity: 'Normal' },
    'dizziness': { disease: 'Vertigo / Hypertension', department: 'Neurology', severity: 'Moderate' },
    'nausea': { disease: 'Gastrointestinal Issue', department: 'General Medicine', severity: 'Normal' },
    'vomiting': { disease: 'Gastrointestinal Issue', department: 'General Medicine', severity: 'Moderate' },
    'cough': { disease: 'Respiratory Infection', department: 'Pulmonology', severity: 'Normal' },
    'stroke': { disease: 'Stroke', department: 'Neurology', severity: 'Critical' },
    'bleeding': { disease: 'Hemorrhage', department: 'Emergency', severity: 'Critical' }
  };

  const lowerSymptoms = symptoms.map(s => s.toLowerCase());
  let bestMatch = { disease: 'General Illness', department: 'General Medicine', severity: 'Normal' };
  let highestPriority = 0;

  const priorityMap = { 'Critical': 3, 'Moderate': 2, 'Normal': 1 };

  for (const symptom of lowerSymptoms) {
    for (const [key, value] of Object.entries(symptomMap)) {
      if (symptom.includes(key) || key.includes(symptom)) {
        if (priorityMap[value.severity] > highestPriority) {
          highestPriority = priorityMap[value.severity];
          bestMatch = value;
        }
      }
    }
  }

  return {
    disease: bestMatch.disease,
    department: bestMatch.department,
    severity: bestMatch.severity,
    confidence: 0.72,
    model: 'rule_based',
    recommendations: [
      `Visit ${bestMatch.department} department`,
      bestMatch.severity === 'Critical' ? 'Seek immediate emergency care' : 'Schedule an appointment',
      'Bring previous medical records if available'
    ]
  };
}

function fallbackTriage(symptoms, vitals) {
  let level = 'Normal';
  const criticalSymptoms = ['chest pain', 'stroke', 'unconscious', 'severe bleeding', 'difficulty breathing'];
  const moderateSymptoms = ['high fever', 'severe pain', 'vomiting blood', 'fracture'];

  const allSymptoms = (symptoms || []).map(s => s.toLowerCase()).join(' ');

  if (criticalSymptoms.some(s => allSymptoms.includes(s))) level = 'Critical';
  else if (moderateSymptoms.some(s => allSymptoms.includes(s))) level = 'Moderate';

  // Check vitals
  if (vitals) {
    if (vitals.heartRate > 120 || vitals.heartRate < 50) level = 'Critical';
    if (vitals.oxygenSat < 90) level = 'Critical';
    if (vitals.temperature > 39.5) level = 'Moderate';
    if (vitals.bloodPressureSystolic > 180) level = 'Critical';
  }

  return {
    triageLevel: level,
    priority: level === 'Critical' ? 1 : level === 'Moderate' ? 2 : 3,
    action: level === 'Critical' ? 'Immediate emergency care required' :
      level === 'Moderate' ? 'Urgent care within 30 minutes' : 'Standard queue',
    department: level === 'Critical' ? 'Emergency' : 'General Medicine',
    confidence: 0.78,
    model: 'rule_based'
  };
}
