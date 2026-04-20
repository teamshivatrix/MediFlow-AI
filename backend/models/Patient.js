const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
  phone: { type: String, required: true },
  email: { type: String },
  address: { type: String },
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  emergencyContact: {
    name: { type: String },
    phone: { type: String },
    relation: { type: String }
  },
  medicalHistory: [{ type: String }],
  allergies: [{ type: String }],
  currentHospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  admissionDate: { type: Date },
  dischargeDate: { type: Date },
  status: { type: String, enum: ['admitted', 'outpatient', 'discharged', 'emergency'], default: 'outpatient' },
  triageLevel: { type: String, enum: ['Critical', 'Moderate', 'Normal'], default: 'Normal' },
  patientId: { type: String, unique: true }
}, { timestamps: true });

// Auto-generate patient ID
patientSchema.pre('save', async function (next) {
  if (!this.patientId) {
    const count = await mongoose.model('Patient').countDocuments();
    this.patientId = `MF-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Patient', patientSchema);
