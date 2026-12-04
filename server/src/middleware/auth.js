const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User } = require('../models');

/**
 * requireAuth: reads "Authorization: Bearer <token>", verifies the JWT signature,
 * loads the user and stores it on req.user for the next handlers.
 * WHY load the user from the DB each time? If an account is deleted, its old token stops working.
 */
async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    // Covers expired tokens and tokens with a forged/invalid signature.
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists');
  req.user = user;
  next();
}

/** requireRole('senior') -> only seniors may continue. 403 = logged in but not allowed. */
function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`This action is only available to: ${roles.join(', ')}`);
    }
    next();
  };
}

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

module.exports = { requireAuth, requireRole, signToken };
