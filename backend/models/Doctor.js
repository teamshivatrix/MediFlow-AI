const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  specialization: { type: String, required: true },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  phone: { type: String },
  email: { type: String },
  experience: { type: Number, default: 0 }, // years
  qualification: { type: String },
  availableDays: [{ type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }],
  availableHours: {
    start: { type: String, default: '09:00' },
    end: { type: String, default: '17:00' }
  },
  consultationFee: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true },
  rating: { type: Number, min: 0, max: 5, default: 4.0 },
  avatar: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Doctor', doctorSchema);
