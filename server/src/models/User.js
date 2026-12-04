const mongoose = require('mongoose');
const { ROLES, SERVICES, DAYS } = require('../config/constants');

/*
 * One User collection for every role. Role-specific data lives in the `senior` or
 * `caregiver` sub-document. WHY not separate collections? Login, search by city and
 * reviews all need "a user", and one collection keeps those queries simple.
 */

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: { type: Number, enum: DAYS, required: true },
    start: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    end: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  },
  { _id: false },
);

const seniorProfileSchema = new mongoose.Schema(
  {
    age: { type: Number, min: 50, max: 120 },
    careNeeds: { type: [String], default: [] },
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relationship: { type: String, trim: true },
    },
    // Caregivers this senior has explicitly allowed to see their health data.
    // This list is THE source of truth for health-data privacy (see middleware/healthAccess.js).
    careTeam: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { _id: false },
);

const caregiverProfileSchema = new mongoose.Schema(
  {
    services: { type: [String], enum: SERVICES, default: [] },
    yearsExperience: { type: Number, min: 0, max: 70, default: 0 },
    certifications: { type: [String], default: [] },
    hourlyRate: { type: Number, min: 0, max: 500, default: 25 },
    availability: { type: [availabilitySlotSchema], default: [] },
    // Stored (denormalised) so search can sort by rating without recalculating every time.
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select:false -> the hash is never returned by queries unless explicitly requested.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    city: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    senior: { type: seniorProfileSchema, default: undefined },
    caregiver: { type: caregiverProfileSchema, default: undefined },
  },
  { timestamps: true },
);

// Indexes speed up the caregiver search page.
userSchema.index({ role: 1, city: 1 });
userSchema.index({ role: 1, 'caregiver.services': 1 });

// Never leak the password hash (or Mongoose internals) when a user is sent as JSON.
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

/** Public view of a user: safe to show to anyone (no email, no health/care-team data). */
userSchema.methods.toPublic = function toPublic() {
  const base = {
    _id: this._id,
    name: this.name,
    role: this.role,
    city: this.city,
    bio: this.bio,
  };
  if (this.role === ROLES.CAREGIVER && this.caregiver) base.caregiver = this.caregiver;
  if (this.role === ROLES.SENIOR && this.senior) {
    base.senior = { age: this.senior.age, careNeeds: this.senior.careNeeds };
  }
  return base;
};

module.exports = mongoose.model('User', userSchema);
