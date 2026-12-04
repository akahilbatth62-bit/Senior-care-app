// Shared lists of allowed values. Validators, models and the seed script all use these,
// so a value can never be "allowed" in one place and rejected in another.
const ROLES = Object.freeze({ SENIOR: 'senior', CAREGIVER: 'caregiver', ADMIN: 'admin' });

const SERVICES = Object.freeze([
  'companionship',
  'personal-care',
  'household-help',
  'medical-assistance',
  'transportation',
]);

// 0 = Sunday ... 6 = Saturday (same numbering as JavaScript's Date#getDay)
const DAYS = Object.freeze([0, 1, 2, 3, 4, 5, 6]);

const BOOKING_STATUS = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
});

const REPORT_REASONS = Object.freeze([
  'harassment',
  'no-show',
  'unsafe-behaviour',
  'fraud-or-scam',
  'inappropriate-content',
  'other',
]);

module.exports = { ROLES, SERVICES, DAYS, BOOKING_STATUS, REPORT_REASONS };
