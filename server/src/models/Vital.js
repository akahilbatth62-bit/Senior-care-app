const mongoose = require('mongoose');

/* A single vitals reading. Every measurement is optional so a senior can log just one. */
const vitalSchema = new mongoose.Schema(
  {
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recordedAt: { type: Date, required: true },
    systolic: { type: Number, min: 50, max: 260 },
    diastolic: { type: Number, min: 30, max: 160 },
    heartRate: { type: Number, min: 20, max: 250 },
    bloodSugar: { type: Number, min: 1, max: 40 }, // mmol/L (Canadian standard unit)
    weight: { type: Number, min: 20, max: 350 }, // kg
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Vital', vitalSchema);
