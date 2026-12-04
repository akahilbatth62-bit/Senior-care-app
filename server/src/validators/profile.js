const { z, timeString } = require('./common');
const { SERVICES } = require('../config/constants');

const base = {
  name: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(1000).optional(),
};

const seniorProfile = z.object({
  ...base,
  senior: z
    .object({
      age: z.coerce.number().int().min(50, 'Age must be 50 or older').max(120).optional(),
      careNeeds: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
      emergencyContact: z
        .object({
          name: z.string().trim().max(80).optional(),
          phone: z
            .string()
            .trim()
            .regex(/^[0-9+()\-\s]{7,20}$/, 'Please enter a valid phone number')
            .or(z.literal(''))
            .optional(),
          relationship: z.string().trim().max(50).optional(),
        })
        .optional(),
    })
    .optional(),
});

const availabilitySlot = z
  .object({ day: z.coerce.number().int().min(0).max(6), start: timeString, end: timeString })
  .refine((s) => s.start < s.end, 'End time must be after start time');

const caregiverProfile = z.object({
  ...base,
  caregiver: z
    .object({
      services: z.array(z.enum(SERVICES)).max(SERVICES.length).optional(),
      yearsExperience: z.coerce.number().int().min(0).max(70).optional(),
      certifications: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
      hourlyRate: z.coerce.number().min(15, 'Minimum rate is $15/h').max(500).optional(),
      availability: z.array(availabilitySlot).max(21).optional(),
    })
    .optional(),
});

module.exports = { seniorProfile, caregiverProfile };
