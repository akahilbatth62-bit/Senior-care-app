const { z } = require('zod');
const mongoose = require('mongoose');

// Re-usable building blocks for all validators.
const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Must be a valid id');

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD')
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), 'Not a real date');

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use the time format HH:MM');

const idParam = z.object({ id: objectId });

module.exports = { z, objectId, dateString, timeString, idParam };
