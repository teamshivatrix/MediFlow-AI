const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');

exports.getAll = async (req, res) => {
  try {
    const { status, hospital, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (hospital) filter.currentHospital = hospital;

    const patients = await Patient.find(filter)
      .populate('currentHospital', 'name')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Patient.countDocuments(filter);
    res.json({ patients, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate('currentHospital');
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const patient = await Patient.create(req.body);
    res.status(201).json(patient);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.params.id })
      .populate('doctor', 'name specialization')
      .populate('hospital', 'name')
      .sort({ date: -1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const total = await Patient.countDocuments();
    const admitted = await Patient.countDocuments({ status: 'admitted' });
    const emergency = await Patient.countDocuments({ status: 'emergency' });
    const outpatient = await Patient.countDocuments({ status: 'outpatient' });
    const critical = await Patient.countDocuments({ triageLevel: 'Critical' });
    res.json({ total, admitted, emergency, outpatient, critical });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
