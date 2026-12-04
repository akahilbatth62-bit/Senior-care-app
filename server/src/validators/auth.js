const { z } = require('./common');

/*
 * Password strength rules (also shown live on the sign-up page):
 * at least 8 characters, one uppercase letter, one lowercase letter and one number.
 * WHY these? They block the most common weak passwords without being so strict that
 * seniors give up. Length matters most, so the maximum is generous.
 */
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/\d/, 'Password needs a number');

const register = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  email: z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address')),
  password,
  // Admin can NOT be chosen here: admins are created by the seed script / database only.
  role: z.enum(['senior', 'caregiver'], 'Please choose "I\'m a Senior" or "I\'m a Caregiver"'),
  city: z.string().trim().max(80).optional(),
});

const login = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address')),
  password: z.string().min(1, 'Please enter your password'),
});

module.exports = { register, login, password };
