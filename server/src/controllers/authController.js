const bcrypt = require('bcryptjs');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

// 10 rounds = ~100ms per hash: slow enough to resist brute force, fast enough for users.
// Tests use fewer rounds so the suite stays quick.
const SALT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 10;

/** POST /api/auth/register */
async function register(req, res) {
  const { name, email, password, role, city } = req.valid.body;

  const existing = await User.exists({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  // NEVER store the plain password – only a salted bcrypt hash.
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    city: city || '',
    // Give each role an empty profile to fill in later.
    ...(role === ROLES.SENIOR ? { senior: {} } : { caregiver: {} }),
  });

  res.status(201).json({ token: signToken(user), user });
}

/** POST /api/auth/login */
async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for "no such email" and "wrong password", so attackers
  // can't use the login form to discover which emails are registered.
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw ApiError.unauthorized('Incorrect email or password');

  res.json({ token: signToken(user), user });
}

/** GET /api/auth/me – who am I? Used by the React app on page load. */
async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
