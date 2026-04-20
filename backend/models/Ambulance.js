const mongoose = require('mongoose');

const ambulanceSchema = new mongoose.Schema({
  vehicleNumber: { type: String, required: true, unique: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  driver: {
    name: { type: String },
    phone: { type: String }
  },
  currentLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] } // [lng, lat]
  },
  status: { type: String, enum: ['available', 'dispatched', 'returning', 'maintenance'], default: 'available' },
  destination: {
    address: { type: String },
    coordinates: { type: [Number] }
  },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  dispatchTime: { type: Date },
  estimatedArrival: { type: Date },
  eta: { type: Number, default: 0 }, // minutes
  type: { type: String, enum: ['Basic', 'Advanced', 'ICU'], default: 'Basic' }
}, { timestamps: true });

ambulanceSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('Ambulance', ambulanceSchema);
