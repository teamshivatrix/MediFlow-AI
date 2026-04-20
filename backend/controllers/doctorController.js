const Doctor = require('../models/Doctor');

exports.getAll = async (req, res) => {
  try {
    const { hospital, specialization, available } = req.query;
    const filter = {};
    if (hospital) filter.hospital = hospital;
    if (specialization) filter.specialization = { $regex: specialization, $options: 'i' };
    if (available === 'true') filter.isAvailable = true;

    const doctors = await Doctor.find(filter).populate('hospital', 'name city');
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('hospital');
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const doctor = await Doctor.create(req.body);
    res.status(201).json(doctor);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });
    res.json(doctor);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
