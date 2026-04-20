const Ambulance = require('../models/Ambulance');
const Hospital = require('../models/Hospital');

exports.getAll = async (req, res) => {
  try {
    const { hospital, status } = req.query;
    const filter = {};
    if (hospital) filter.hospital = hospital;
    if (status) filter.status = status;
    const ambulances = await Ambulance.find(filter).populate('hospital', 'name').populate('patient', 'name phone');
    res.json(ambulances);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const amb = await Ambulance.findById(req.params.id).populate('hospital').populate('patient');
    if (!amb) return res.status(404).json({ error: 'Ambulance not found' });
    res.json(amb);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const ambulance = await Ambulance.create(req.body);
    res.status(201).json(ambulance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.updateLocation = async (req, res) => {
  try {
    const { lat, lng, eta } = req.body;
    const ambulance = await Ambulance.findByIdAndUpdate(
      req.params.id,
      {
        currentLocation: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
        eta: eta || 0
      },
      { new: true }
    );
    if (!ambulance) return res.status(404).json({ error: 'Ambulance not found' });
    res.json(ambulance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.dispatch = async (req, res) => {
  try {
    const { patientId, destination, destinationCoords } = req.body;
    const ambulance = await Ambulance.findByIdAndUpdate(
      req.params.id,
      {
        status: 'dispatched',
        patient: patientId,
        destination: { address: destination, coordinates: destinationCoords },
        dispatchTime: new Date(),
        estimatedArrival: new Date(Date.now() + 15 * 60000)
      },
      { new: true }
    ).populate('hospital', 'name').populate('patient', 'name phone');
    if (!ambulance) return res.status(404).json({ error: 'Ambulance not found' });
    res.json(ambulance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.findNearest = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });

    const ambulances = await Ambulance.find({
      status: 'available',
      currentLocation: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 50000
        }
      }
    }).limit(3).populate('hospital', 'name phone');

    res.json(ambulances);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
