const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  genericName: { type: String },
  category: { type: String },
  manufacturer: { type: String },
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  quantity: { type: Number, default: 0 },
  unit: { type: String, default: 'tablets' },
  price: { type: Number, default: 0 },
  expiryDate: { type: Date },
  isAvailable: { type: Boolean, default: true },
  requiresPrescription: { type: Boolean, default: false },
  description: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Medicine', medicineSchema);
