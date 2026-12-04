const { User, Booking, Review } = require('../models');
const ApiError = require('../utils/ApiError');
const { ROLES, BOOKING_STATUS: S } = require('../config/constants');
const { dayOfWeek, todayString, toMinutes, rangesOverlap } = require('../utils/time');

/**
 * POST /api/bookings – a senior requests a caregiver for a time slot.
 * Business rules checked here (each one has a test):
 *  - the caregiver exists and offers the requested service
 *  - the date is not in the past
 *  - the time fits inside the caregiver's weekly availability for that weekday
 *  - it does not overlap another pending/accepted booking of that caregiver
 */
async function create(req, res) {
  const { caregiverId, service, date, startTime, endTime, notes } = req.valid.body;

  const caregiver = await User.findOne({ _id: caregiverId, role: ROLES.CAREGIVER });
  if (!caregiver) throw ApiError.notFound('Caregiver not found');
  const profile = caregiver.caregiver || {};

  if (!profile.services?.includes(service)) {
    throw ApiError.badRequest(`${caregiver.name} does not offer this service`);
  }
  if (date < todayString()) throw ApiError.badRequest('You cannot book a date in the past');

  const day = dayOfWeek(date);
  const fits = (profile.availability || []).some(
    (slot) =>
      slot.day === day &&
      toMinutes(slot.start) <= toMinutes(startTime) &&
      toMinutes(endTime) <= toMinutes(slot.end),
  );
  if (!fits) throw ApiError.badRequest(`${caregiver.name} is not available at that time`);

  const sameDay = await Booking.find({
    caregiver: caregiver._id,
    date,
    status: { $in: [S.PENDING, S.ACCEPTED] },
  });
  if (sameDay.some((b) => rangesOverlap(startTime, endTime, b.startTime, b.endTime))) {
    throw ApiError.conflict('That time is already booked. Please choose another time.');
  }

  const booking = await Booking.create({
    senior: req.user._id,
    caregiver: caregiver._id,
    service,
    date,
    startTime,
    endTime,
    notes,
    hourlyRate: profile.hourlyRate,
  });
  res.status(201).json({ booking });
}

/** GET /api/bookings?scope=upcoming|past|all – "My schedule" for seniors AND caregivers. */
async function listMine(req, res) {
  const field = req.user.role === ROLES.CAREGIVER ? 'caregiver' : 'senior';
  const filter = { [field]: req.user._id };
  const today = todayString();
  if (req.query.scope === 'upcoming') filter.date = { $gte: today };
  if (req.query.scope === 'past') filter.date = { $lt: today };

  const bookings = await Booking.find(filter)
    .sort({ date: req.query.scope === 'past' ? -1 : 1, startTime: 1 })
    .populate('senior', 'name city')
    .populate('caregiver', 'name city caregiver.hourlyRate');

  // Tell the senior which completed bookings they've already reviewed.
  const reviewed = await Review.find({ booking: { $in: bookings.map((b) => b._id) } }).select(
    'booking',
  );
  const reviewedIds = new Set(reviewed.map((r) => r.booking.toString()));
  res.json({
    bookings: bookings.map((b) => ({ ...b.toJSON(), reviewed: reviewedIds.has(b._id.toString()) })),
  });
}

/*
 * Allowed status changes, per role. Anything not listed is rejected.
 * WHY a table? It makes the rules easy to read, test and explain.
 */
const TRANSITIONS = {
  caregiver: {
    [S.PENDING]: [S.ACCEPTED, S.DECLINED],
    [S.ACCEPTED]: [S.COMPLETED, S.CANCELLED],
  },
  senior: {
    [S.PENDING]: [S.CANCELLED],
    [S.ACCEPTED]: [S.CANCELLED],
  },
};

/** PATCH /api/bookings/:id/status { status } */
async function updateStatus(req, res) {
  const { status } = req.valid.body;
  const booking = await Booking.findById(req.valid.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');

  const role = req.user.role;
  const isParticipant =
    (role === ROLES.SENIOR && booking.senior.equals(req.user._id)) ||
    (role === ROLES.CAREGIVER && booking.caregiver.equals(req.user._id));
  // 404 (not 403) so users can't discover other people's bookings by guessing ids.
  if (!isParticipant) throw ApiError.notFound('Booking not found');

  const allowed = TRANSITIONS[role]?.[booking.status] || [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`A ${booking.status} booking cannot be changed to ${status}`);
  }
  if (status === S.COMPLETED && booking.date > todayString()) {
    throw ApiError.badRequest('A booking can only be completed on or after its date');
  }

  booking.status = status;
  await booking.save();
  res.json({ booking });
}

module.exports = { create, listMine, updateStatus };
