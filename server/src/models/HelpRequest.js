const mongoose = require('mongoose');
const { SERVICES } = require('../config/constants');

/* A senior's public "help needed" post that caregivers can send proposals to. */
const helpRequestSchema = new mongoose.Schema(
  {
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    service: { type: String, enum: SERVICES, required: true },
    city: { type: String, required: true, trim: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    maxHourlyRate: { type: Number, min: 0 },
    status: { type: String, enum: ['open', 'filled', 'closed'], default: 'open' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('HelpRequest', helpRequestSchema);
