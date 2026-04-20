const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  type: { type: String, enum: ['load', 'symptom', 'triage'], required: true },
  inputData: { type: mongoose.Schema.Types.Mixed },
  prediction: { type: mongoose.Schema.Types.Mixed },
  confidence: { type: Number },
  model: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Prediction', predictionSchema);
