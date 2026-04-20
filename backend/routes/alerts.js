const router = require('express').Router();
const Alert = require('../models/Alert');
const { protect, hospitalAdmin } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { hospital, resolved, severity } = req.query;
    const filter = {};
    if (hospital) filter.hospital = hospital;
    if (resolved !== undefined) filter.isResolved = resolved === 'true';
    if (severity) filter.severity = severity;
    const alerts = await Alert.find(filter).populate('hospital', 'name').sort({ createdAt: -1 }).limit(50);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/resolve', protect, async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { isResolved: true, resolvedAt: new Date() },
      { new: true }
    );
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
