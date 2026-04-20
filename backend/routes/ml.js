const router = require('express').Router();
const ctrl = require('../controllers/mlController');

router.post('/predict-load', ctrl.predictLoad);
router.post('/symptom-check', ctrl.symptomCheck);
router.post('/triage', ctrl.triage);
router.post('/recommend-hospital', ctrl.recommendHospital);

module.exports = router;
