const Medicine = require('../models/Medicine');

exports.getAll = async (req, res) => {
  try {
    const { hospital, name, category, available } = req.query;
    const filter = {};
    if (hospital) filter.hospital = hospital;
    if (name) filter.name = { $regex: name, $options: 'i' };
    if (category) filter.category = category;
    if (available === 'true') filter.isAvailable = true;

    const medicines = await Medicine.find(filter).populate('hospital', 'name city');
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const medicine = await Medicine.create(req.body);
    res.status(201).json(medicine);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!medicine) return res.status(404).json({ error: 'Medicine not found' });
    res.json(medicine);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    const medicines = await Medicine.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { genericName: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } }
      ],
      isAvailable: true
    }).populate('hospital', 'name city address phone');
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
