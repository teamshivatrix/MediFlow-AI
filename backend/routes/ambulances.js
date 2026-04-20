const router = require('express').Router();
const ctrl = require('../controllers/ambulanceController');
const { protect, hospitalAdmin } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/nearest', ctrl.findNearest);
router.get('/:id', ctrl.getById);
router.post('/', protect, hospitalAdmin, ctrl.create);
router.put('/:id/location', ctrl.updateLocation);
router.put('/:id/dispatch', protect, ctrl.dispatch);

module.exports = router;
