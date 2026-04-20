const Hospital = require('../models/Hospital');
const Alert = require('../models/Alert');

exports.checkCapacityAlerts = async () => {
  const hospitals = await Hospital.find({ isActive: true });

  for (const hospital of hospitals) {
    const occupancy = hospital.beds.total > 0
      ? ((hospital.beds.total - hospital.beds.available) / hospital.beds.total) * 100
      : 0;

    // Check bed capacity
    if (occupancy >= 90) {
      const existing = await Alert.findOne({
        hospital: hospital._id,
        type: 'capacity',
        isResolved: false,
        createdAt: { $gte: new Date(Date.now() - 3600000) } // last hour
      });

      if (!existing) {
        await Alert.create({
          hospital: hospital._id,
          type: 'capacity',
          severity: occupancy >= 95 ? 'critical' : 'high',
          message: `${hospital.name} is at ${Math.round(occupancy)}% capacity (${hospital.beds.available} beds remaining)`,
          suggestedAction: 'Redirect incoming patients to nearby hospitals with available capacity'
        });
        console.log(`🚨 Alert created for ${hospital.name}: ${Math.round(occupancy)}% capacity`);
      }
    }

    // Check ICU availability
    if (hospital.beds.icuAvailable === 0 && hospital.beds.icu > 0) {
      const existing = await Alert.findOne({
        hospital: hospital._id,
        type: 'icu',
        isResolved: false,
        createdAt: { $gte: new Date(Date.now() - 3600000) }
      });

      if (!existing) {
        await Alert.create({
          hospital: hospital._id,
          type: 'icu',
          severity: 'critical',
          message: `${hospital.name} has NO ICU beds available`,
          suggestedAction: 'Divert critical patients to hospitals with ICU availability'
        });
      }
    }
  }
};
