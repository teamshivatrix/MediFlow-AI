const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  type: { type: String, enum: ['capacity', 'icu', 'emergency', 'medicine', 'staff'], required: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  message: { type: String, required: true },
  isResolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  suggestedAction: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Alert', alertSchema);
