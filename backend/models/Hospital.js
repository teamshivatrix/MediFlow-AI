const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  type: { type: String, enum: ['General', 'Specialty', 'Trauma', 'Children', 'Psychiatric'], default: 'General' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  beds: {
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
    icu: { type: Number, default: 0 },
    icuAvailable: { type: Number, default: 0 },
    emergency: { type: Number, default: 0 },
    emergencyAvailable: { type: Number, default: 0 }
  },
  departments: [{ type: String }],
  doctors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' }],
  currentPatients: { type: Number, default: 0 },
  waitingTime: { type: Number, default: 0 }, // minutes
  loadStatus: { type: String, enum: ['available', 'medium', 'overloaded'], default: 'available' },
  rating: { type: Number, min: 0, max: 5, default: 4.0 },
  image: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

hospitalSchema.index({ location: '2dsphere' });

// Virtual: occupancy percentage
hospitalSchema.virtual('occupancyRate').get(function () {
  if (this.beds.total === 0) return 0;
  return Math.round(((this.beds.total - this.beds.available) / this.beds.total) * 100);
});

// Update load status based on occupancy
hospitalSchema.pre('save', function (next) {
  const rate = this.beds.total > 0
    ? ((this.beds.total - this.beds.available) / this.beds.total) * 100
    : 0;
  if (rate >= 85) this.loadStatus = 'overloaded';
  else if (rate >= 60) this.loadStatus = 'medium';
  else this.loadStatus = 'available';
  next();
});

module.exports = mongoose.model('Hospital', hospitalSchema);
