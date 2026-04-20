const router = require('express').Router();
const ctrl = require('../controllers/dashboardController');

router.get('/overview', ctrl.getOverview);
router.get('/charts', ctrl.getChartData);

module.exports = router;
