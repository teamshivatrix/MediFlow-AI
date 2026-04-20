const router = require('express').Router();
const ctrl = require('../controllers/patientController');
const { protect } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/:id', ctrl.getById);
router.get('/:id/history', ctrl.getHistory);
router.post('/', ctrl.create);
router.put('/:id', protect, ctrl.update);

module.exports = router;
