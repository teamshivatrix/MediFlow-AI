const router = require('express').Router();
const ctrl = require('../controllers/doctorController');
const { protect, hospitalAdmin } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', protect, hospitalAdmin, ctrl.create);
router.put('/:id', protect, hospitalAdmin, ctrl.update);

module.exports = router;
