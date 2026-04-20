const Hospital = require('../models/Hospital');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Ambulance = require('../models/Ambulance');
const Alert = require('../models/Alert');

exports.getOverview = async (req, res) => {
  try {
    const [hospitals, patientStats, todayAppointments, activeAmbulances, activeAlerts] = await Promise.all([
      Hospital.find({ isActive: true }),
      Patient.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Appointment.countDocuments({
        date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        status: { $nin: ['cancelled'] }
      }),
      Ambulance.countDocuments({ status: 'dispatched' }),
      Alert.countDocuments({ isResolved: false })
    ]);

    const patientMap = {};
    patientStats.forEach(p => { patientMap[p._id] = p.count; });

    const bedStats = hospitals.reduce((acc, h) => ({
      total: acc.total + h.beds.total,
      available: acc.available + h.beds.available,
      icu: acc.icu + h.beds.icu,
      icuAvailable: acc.icuAvailable + h.beds.icuAvailable
    }), { total: 0, available: 0, icu: 0, icuAvailable: 0 });

    res.json({
      hospitals: {
        total: hospitals.length,
        available: hospitals.filter(h => h.loadStatus === 'available').length,
        medium: hospitals.filter(h => h.loadStatus === 'medium').length,
        overloaded: hospitals.filter(h => h.loadStatus === 'overloaded').length
      },
      beds: bedStats,
      patients: {
        admitted: patientMap['admitted'] || 0,
        outpatient: patientMap['outpatient'] || 0,
        emergency: patientMap['emergency'] || 0,
        discharged: patientMap['discharged'] || 0
      },
      todayAppointments,
      activeAmbulances,
      activeAlerts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getChartData = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const startDate = new Date(Date.now() - days * 86400000);

    const dailyAppointments = await Appointment.aggregate([
      { $match: { date: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const patientsByStatus = await Patient.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const hospitalLoad = await Hospital.find({ isActive: true }, 'name beds loadStatus currentPatients');

    res.json({ dailyAppointments, patientsByStatus, hospitalLoad });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
