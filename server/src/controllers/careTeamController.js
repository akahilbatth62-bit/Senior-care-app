const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../config/constants');

/*
 * The care team is the list of caregivers a senior has explicitly allowed to see
 * their health data. Only the senior can add or remove people (routes enforce role).
 */

/** GET /api/care-team – the senior's current care team. */
async function list(req, res) {
  await req.user.populate('senior.careTeam', 'name city caregiver.services');
  res.json({ careTeam: req.user.senior?.careTeam || [] });
}

/** POST /api/care-team { caregiverId } – grant access. */
async function grant(req, res) {
  const { caregiverId } = req.valid.body;
  const caregiver = await User.findOne({ _id: caregiverId, role: ROLES.CAREGIVER });
  if (!caregiver) throw ApiError.notFound('Caregiver not found');

  // $addToSet never adds the same id twice.
  await User.updateOne({ _id: req.user._id }, { $addToSet: { 'senior.careTeam': caregiver._id } });
  res.status(201).json({ message: `${caregiver.name} can now see your health information` });
}

/** DELETE /api/care-team/:caregiverId – revoke access immediately. */
async function revoke(req, res) {
  await User.updateOne(
    { _id: req.user._id },
    { $pull: { 'senior.careTeam': req.valid.params.caregiverId } },
  );
  res.status(204).end();
}

/** GET /api/care-team/my-seniors – for caregivers: seniors who granted me access. */
async function mySeniors(req, res) {
  const seniors = await User.find({ role: ROLES.SENIOR, 'senior.careTeam': req.user._id }).select(
    'name city senior.age senior.careNeeds',
  );
  res.json({ seniors });
}

module.exports = { list, grant, revoke, mySeniors };
