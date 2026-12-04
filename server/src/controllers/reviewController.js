const { Booking, Review } = require('../models');
const ApiError = require('../utils/ApiError');
const { BOOKING_STATUS } = require('../config/constants');

/** POST /api/reviews – only after a COMPLETED booking, once per booking, by that senior. */
async function create(req, res) {
  const { bookingId, rating, comment } = req.valid.body;
  const booking = await Booking.findOne({ _id: bookingId, senior: req.user._id });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    throw ApiError.badRequest('You can leave a review after the visit is completed');
  }
  if (await Review.exists({ booking: booking._id })) {
    throw ApiError.conflict('You have already reviewed this booking');
  }

  const review = await Review.create({
    booking: booking._id,
    senior: req.user._id,
    caregiver: booking.caregiver,
    rating,
    comment,
  });
  await Review.updateCaregiverRating(booking.caregiver);
  res.status(201).json({ review });
}

/** GET /api/reviews/caregiver/:id */
async function listForCaregiver(req, res) {
  const reviews = await Review.find({ caregiver: req.valid.params.id })
    .sort({ createdAt: -1 })
    .populate('senior', 'name city');
  res.json({ reviews });
}

module.exports = { create, listForCaregiver };
