const { z, dateString, timeString, objectId } = require('./common');
const { SERVICES, REPORT_REASONS } = require('../config/constants');

const timeRange = (schema) =>
  schema.refine((v) => v.startTime < v.endTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

const searchCaregivers = z.object({
  city: z.string().trim().max(80).optional(),
  service: z.enum(SERVICES).optional(),
  minRate: z.coerce.number().min(0).optional(),
  maxRate: z.coerce.number().min(0).optional(),
  sort: z.enum(['rating', 'price_asc', 'price_desc']).default('rating'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const createBooking = timeRange(
  z.object({
    caregiverId: objectId,
    service: z.enum(SERVICES, 'Please choose a service'),
    date: dateString,
    startTime: timeString,
    endTime: timeString,
    notes: z.string().trim().max(1000).optional(),
  }),
);

const bookingStatus = z.object({
  status: z.enum(['accepted', 'declined', 'cancelled', 'completed']),
});

const helpRequest = timeRange(
  z.object({
    title: z.string().trim().min(3, 'Please add a short title').max(120),
    description: z.string().trim().min(10, 'Please describe what help you need').max(2000),
    service: z.enum(SERVICES, 'Please choose a service'),
    city: z.string().trim().min(2, 'City is required').max(80),
    date: dateString,
    startTime: timeString,
    endTime: timeString,
    maxHourlyRate: z.coerce.number().min(0).max(500).optional(),
  }),
);

const proposal = z.object({
  message: z.string().trim().min(5, 'Please write a short message').max(1000),
  hourlyRate: z.coerce.number().min(15).max(500),
});

const proposalDecision = z.object({ status: z.enum(['accepted', 'declined']) });

const review = z.object({
  bookingId: objectId,
  rating: z.coerce.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
  comment: z.string().trim().max(1000).optional(),
});

const report = z.object({
  reportedUserId: objectId,
  reason: z.enum(REPORT_REASONS, 'Please choose a reason'),
  details: z.string().trim().min(10, 'Please give a few details (10+ characters)').max(2000),
});

const reportStatus = z.object({ status: z.enum(['open', 'reviewed', 'dismissed']) });

module.exports = {
  searchCaregivers,
  createBooking,
  bookingStatus,
  helpRequest,
  proposal,
  proposalDecision,
  review,
  report,
  reportStatus,
};
