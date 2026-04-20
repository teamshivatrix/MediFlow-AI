const router = require('express').Router();
const ctrl = require('../controllers/hospitalController');
const { protect, adminOnly, hospitalAdmin } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/nearest', ctrl.findNearest);
router.get('/nearest-icu', ctrl.findNearestICU);
router.get('/:id', ctrl.getById);
router.post('/', protect, adminOnly, ctrl.create);
router.put('/:id', protect, hospitalAdmin, ctrl.update);
router.put('/:id/beds', protect, hospitalAdmin, ctrl.updateBeds);
router.delete('/:id', protect, adminOnly, ctrl.delete);

module.exports = router;
