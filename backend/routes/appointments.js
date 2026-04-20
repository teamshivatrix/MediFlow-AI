const router = require('express').Router();
const ctrl = require('../controllers/appointmentController');
const { protect } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/queue', ctrl.getQueue);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.book);
router.put('/:id/status', protect, ctrl.updateStatus);
router.put('/:id/cancel', ctrl.cancel);

module.exports = router;
