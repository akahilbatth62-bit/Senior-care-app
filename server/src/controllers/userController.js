const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../config/constants');
const { seniorProfile, caregiverProfile } = require('../validators/profile');

/**
 * PUT /api/users/me – update my own profile.
 * The validator depends on the role, so it runs here instead of in the route.
 */
async function updateMe(req, res) {
  const { user } = req;
  const schema = user.role === ROLES.CAREGIVER ? caregiverProfile : seniorProfile;
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    throw ApiError.badRequest(
      'Please check the highlighted fields',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    );
  }
  const { name, city, bio, senior, caregiver } = parsed.data;

  if (name !== undefined) user.name = name;
  if (city !== undefined) user.city = city;
  if (bio !== undefined) user.bio = bio;

  if (user.role === ROLES.SENIOR && senior) {
    // Merge field by field: careTeam is managed only through /api/care-team.
    const current = user.senior ? user.senior.toObject() : {};
    user.senior = {
      ...current,
      ...senior,
      emergencyContact: { ...current.emergencyContact, ...senior.emergencyContact },
      careTeam: current.careTeam || [],
    };
  }
  if (user.role === ROLES.CAREGIVER && caregiver) {
    const current = user.caregiver ? user.caregiver.toObject() : {};
    // Ratings are calculated from reviews – a caregiver can never edit them.
    user.caregiver = {
      ...current,
      ...caregiver,
      ratingAverage: current.ratingAverage || 0,
      ratingCount: current.ratingCount || 0,
    };
  }

  await user.save();
  res.json({ user });
}

/** GET /api/users/:id – public profile of any non-admin user (used e.g. on the report page). */
async function getPublicUser(req, res) {
  const user = await User.findById(req.valid.params.id);
  if (!user || user.role === ROLES.ADMIN) throw ApiError.notFound('User not found');
  res.json({ user: user.toPublic() });
}

module.exports = { updateMe, getPublicUser };
