const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    provider: { type: String, trim: true, maxlength: 120, default: '' },
    dateTime: { type: Date, required: true },
    location: { type: String, trim: true, maxlength: 200, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Appointment', appointmentSchema);
