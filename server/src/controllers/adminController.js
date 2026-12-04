const { User, Booking, Report } = require('../models');

/** GET /api/admin/stats – simple numbers for the admin dashboard (no health data!). */
async function stats(_req, res) {
  const [seniors, caregivers, bookings, openReports] = await Promise.all([
    User.countDocuments({ role: 'senior' }),
    User.countDocuments({ role: 'caregiver' }),
    Booking.countDocuments(),
    Report.countDocuments({ status: 'open' }),
  ]);
  res.json({ seniors, caregivers, bookings, openReports });
}

module.exports = { stats };
