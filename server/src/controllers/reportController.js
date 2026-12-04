const { User, Report } = require('../models');
const ApiError = require('../utils/ApiError');

/** POST /api/reports – any logged-in user can report another user. */
async function create(req, res) {
  const { reportedUserId, reason, details } = req.valid.body;
  if (req.user._id.equals(reportedUserId)) throw ApiError.badRequest('You cannot report yourself');
  if (!(await User.exists({ _id: reportedUserId }))) throw ApiError.notFound('User not found');

  const report = await Report.create({
    reporter: req.user._id,
    reportedUser: reportedUserId,
    reason,
    details,
  });
  res.status(201).json({
    report,
    message: 'Thank you. Our team will review your report. In an emergency, call 911.',
  });
}

/** GET /api/reports – admin only. */
async function list(req, res) {
  const filter = {};
  if (['open', 'reviewed', 'dismissed'].includes(req.query.status))
    filter.status = req.query.status;
  const reports = await Report.find(filter)
    .sort({ createdAt: -1 })
    .populate('reporter', 'name email role')
    .populate('reportedUser', 'name email role');
  res.json({ reports });
}

/** PATCH /api/reports/:id – admin updates the status. */
async function updateStatus(req, res) {
  const report = await Report.findByIdAndUpdate(
    req.valid.params.id,
    { status: req.valid.body.status },
    { new: true },
  );
  if (!report) throw ApiError.notFound('Report not found');
  res.json({ report });
}

module.exports = { create, list, updateStatus };
