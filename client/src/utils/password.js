/**
 * Password rules – the SAME rules the server enforces (server/src/validators/auth.js).
 * Showing them live helps users succeed on the first try instead of after an error.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'lower', label: 'One lowercase letter (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'upper', label: 'One uppercase letter (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'number', label: 'One number (0–9)', test: (pw) => /\d/.test(pw) },
];

export function checkPassword(pw = '') {
  const results = PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(pw) }));
  const score = results.filter((r) => r.passed).length;
  return { results, score, valid: score === PASSWORD_RULES.length };
}

/** Client-side checks for the sign-up form (instant feedback before calling the API). */
export function validateRegistration(form) {
  const errors = {};
  if (!form.role) errors.role = 'Please choose "I\'m a Senior" or "I\'m a Caregiver"';
  if (form.name.trim().length < 2) errors.name = 'Please enter your name';
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Please enter a valid email address';
  if (!checkPassword(form.password).valid) {
    errors.password = 'Your password does not meet all the requirements below';
  }
  if (form.password !== form.confirmPassword) errors.confirmPassword = 'The passwords do not match';
  return errors;
}
