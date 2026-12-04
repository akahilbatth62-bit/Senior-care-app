const mongoose = require('mongoose');
const { SERVICES, BOOKING_STATUS } = require('../config/constants');

const bookingSchema = new mongoose.Schema(
  {
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    service: { type: String, enum: SERVICES, required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    // Price is copied at booking time so later rate changes don't change old bookings.
    hourlyRate: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(BOOKING_STATUS),
      default: BOOKING_STATUS.PENDING,
    },
    // Set when a booking was created by accepting a "help needed" proposal.
    helpRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'HelpRequest' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Booking', bookingSchema);
