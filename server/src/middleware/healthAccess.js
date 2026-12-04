const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { User } = require('../models');
const { ROLES } = require('../config/constants');

/**
 * HEALTH-DATA PRIVACY GATE.
 * Every /api/health/:seniorId/... route passes through here first. Access is allowed only if:
 *   1. you ARE that senior, or
 *   2. you are a caregiver whose id is in that senior's `careTeam` (explicitly granted).
 * Everyone else – other seniors, non-granted caregivers, and even admins – gets 403.
 * WHY admins too? Health data is sensitive; moderators don't need it to do their job.
 *
 * It sets req.healthAccess = 'owner' | 'careTeam' so routes can allow fewer actions
 * to caregivers (e.g. caregivers can mark doses taken but cannot delete medications).
 */
async function healthAccess(req, _res, next) {
  const { seniorId } = req.params;
  if (!mongoose.isValidObjectId(seniorId)) throw ApiError.badRequest('Invalid senior id');

  if (req.user._id.equals(seniorId)) {
    if (req.user.role !== ROLES.SENIOR) throw ApiError.forbidden();
    req.healthAccess = 'owner';
    return next();
  }

  if (req.user.role === ROLES.CAREGIVER) {
    const senior = await User.findOne({ _id: seniorId, role: ROLES.SENIOR }).select('senior');
    const granted = senior?.senior?.careTeam?.some((id) => id.equals(req.user._id));
    if (granted) {
      req.healthAccess = 'careTeam';
      return next();
    }
  }

  // Same message whether the senior exists or not, so nobody can probe for accounts.
  throw ApiError.forbidden('You do not have access to this health information');
}

/** Only the senior themselves (not their care team) may continue. */
function ownerOnly(req, _res, next) {
  if (req.healthAccess !== 'owner') {
    throw ApiError.forbidden('Only the senior can change this information');
  }
  next();
}

module.exports = { healthAccess, ownerOnly };
