const Hospital = require('../models/Hospital');
const Doctor = require('../models/Doctor');

exports.getAll = async (req, res) => {
  try {
    const hospitals = await Hospital.find({ isActive: true }).populate('doctors', 'name specialization isAvailable');
    res.json(hospitals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id).populate('doctors');
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });
    res.json(hospital);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const hospital = await Hospital.create(req.body);
    res.status(201).json(hospital);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const hospital = await Hospital.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });
    res.json(hospital);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.updateBeds = async (req, res) => {
  try {
    const { available, icuAvailable, emergencyAvailable } = req.body;
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

    if (available !== undefined) hospital.beds.available = available;
    if (icuAvailable !== undefined) hospital.beds.icuAvailable = icuAvailable;
    if (emergencyAvailable !== undefined) hospital.beds.emergencyAvailable = emergencyAvailable;
    await hospital.save();
    res.json(hospital);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.findNearest = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 50000, limit = 10 } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });

    const hospitals = await Hospital.find({
      isActive: true,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(maxDistance)
        }
      }
    }).limit(parseInt(limit)).populate('doctors', 'name specialization isAvailable');

    res.json(hospitals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.findNearestICU = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });

    const hospitals = await Hospital.find({
      isActive: true,
      'beds.icuAvailable': { $gt: 0 },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 100000
        }
      }
    }).limit(5);

    res.json(hospitals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const hospitals = await Hospital.find({ isActive: true });
    const stats = {
      totalHospitals: hospitals.length,
      totalBeds: hospitals.reduce((s, h) => s + h.beds.total, 0),
      availableBeds: hospitals.reduce((s, h) => s + h.beds.available, 0),
      totalICU: hospitals.reduce((s, h) => s + h.beds.icu, 0),
      availableICU: hospitals.reduce((s, h) => s + h.beds.icuAvailable, 0),
      totalPatients: hospitals.reduce((s, h) => s + h.currentPatients, 0),
      overloaded: hospitals.filter(h => h.loadStatus === 'overloaded').length,
      available: hospitals.filter(h => h.loadStatus === 'available').length,
      medium: hospitals.filter(h => h.loadStatus === 'medium').length
    };
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    await Hospital.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Hospital deactivated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
