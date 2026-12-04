const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema(
  {
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    dosage: { type: String, required: true, trim: true, maxlength: 100 },
    // Times of day as "HH:MM" strings, e.g. ["08:00", "20:00"]. Strings avoid time-zone surprises.
    times: { type: [String], required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    instructions: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

/** Is this medication active on the given calendar day ("YYYY-MM-DD")? */
medicationSchema.methods.isActiveOn = function isActiveOn(day) {
  const start = this.startDate.toISOString().slice(0, 10);
  const end = this.endDate ? this.endDate.toISOString().slice(0, 10) : null;
  return start <= day && (!end || day <= end);
};

module.exports = mongoose.model('Medication', medicationSchema);
