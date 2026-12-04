const mongoose = require('mongoose');

/*
 * One document per dose that was marked as taken.
 * WHY a separate collection instead of an array on Medication? The log grows every day;
 * keeping it separate keeps medication documents small and makes "today's doses" a simple query.
 */
const doseLogSchema = new mongoose.Schema(
  {
    medication: { type: mongoose.Schema.Types.ObjectId, ref: 'Medication', required: true },
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, required: true },
    takenAt: { type: Date, default: Date.now },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: false },
);

// The database itself guarantees a dose can only be logged once.
doseLogSchema.index({ medication: 1, date: 1, time: 1 }, { unique: true });

module.exports = mongoose.model('DoseLog', doseLogSchema);
