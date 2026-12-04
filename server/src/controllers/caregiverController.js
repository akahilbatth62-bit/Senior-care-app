const { User, Review, Booking } = require('../models');
const ApiError = require('../utils/ApiError');
const { ROLES, BOOKING_STATUS } = require('../config/constants');
const { todayString } = require('../utils/time');

/** Escape user text before using it in a regular expression (prevents ReDoS / regex injection). */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GET /api/caregivers?city=&service=&minRate=&maxRate=&sort=&page=&limit= */
async function search(req, res) {
  const { city, service, minRate, maxRate, sort, page, limit } = req.valid.query;
  const filter = { role: ROLES.CAREGIVER };
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (service) filter['caregiver.services'] = service;
  if (minRate != null || maxRate != null) {
    filter['caregiver.hourlyRate'] = {};
    if (minRate != null) filter['caregiver.hourlyRate'].$gte = minRate;
    if (maxRate != null) filter['caregiver.hourlyRate'].$lte = maxRate;
  }

  const sortBy = {
    rating: { 'caregiver.ratingAverage': -1, 'caregiver.ratingCount': -1 },
    price_asc: { 'caregiver.hourlyRate': 1 },
    price_desc: { 'caregiver.hourlyRate': -1 },
  }[sort];

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ ...sortBy, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    caregivers: items.map((u) => u.toPublic()),
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
}

/** GET /api/caregivers/top – for the "Top Caregivers" section on the home page. */
async function top(_req, res) {
  const items = await User.find({ role: ROLES.CAREGIVER, 'caregiver.ratingCount': { $gt: 0 } })
    .sort({ 'caregiver.ratingAverage': -1, 'caregiver.ratingCount': -1 })
    .limit(4);
  res.json({ caregivers: items.map((u) => u.toPublic()) });
}

/** GET /api/caregivers/:id – profile, reviews, and already-booked time slots. */
async function getById(req, res) {
  const caregiver = await User.findOne({ _id: req.valid.params.id, role: ROLES.CAREGIVER });
  if (!caregiver) throw ApiError.notFound('Caregiver not found');

  const [reviews, booked] = await Promise.all([
    Review.find({ caregiver: caregiver._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('senior', 'name city'),
    // Only times are shared, never WHO booked them (privacy).
    Booking.find({
      caregiver: caregiver._id,
      date: { $gte: todayString() },
      status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED] },
    }).select('date startTime endTime -_id'),
  ]);

  res.json({ caregiver: caregiver.toPublic(), reviews, bookedSlots: booked });
}

module.exports = { search, top, getById };
