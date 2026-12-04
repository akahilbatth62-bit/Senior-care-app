const { z, dateString, timeString, objectId } = require('./common');

const seniorParam = z.object({ seniorId: objectId });
const seniorItemParam = z.object({ seniorId: objectId, id: objectId });

const medicationBody = z
  .object({
    name: z.string().trim().min(1, 'Medication name is required').max(100),
    dosage: z.string().trim().min(1, 'Dosage is required (e.g. "10 mg")').max(100),
    times: z.array(timeString).min(1, 'Add at least one time').max(12),
    startDate: dateString,
    endDate: dateString.optional().or(z.literal('')),
    instructions: z.string().trim().max(500).optional(),
  })
  .refine((m) => !m.endDate || m.endDate >= m.startDate, {
    message: 'End date cannot be before start date',
    path: ['endDate'],
  });

const markDose = z.object({ date: dateString, time: timeString });

const appointmentBody = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  provider: z.string().trim().max(120).optional(),
  // Sent by the browser as an ISO date-time string, e.g. "2026-12-10T14:30"
  dateTime: z.coerce.date('Please enter a valid date and time'),
  location: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const optionalNumber = (min, max) => z.coerce.number().min(min).max(max).optional();

const vitalBody = z
  .object({
    recordedAt: z.coerce.date().optional(),
    systolic: optionalNumber(50, 260),
    diastolic: optionalNumber(30, 160),
    heartRate: optionalNumber(20, 250),
    bloodSugar: optionalNumber(1, 40),
    weight: optionalNumber(20, 350),
    notes: z.string().trim().max(500).optional(),
  })
  .refine(
    (v) => ['systolic', 'diastolic', 'heartRate', 'bloodSugar', 'weight'].some((k) => v[k] != null),
    'Enter at least one measurement',
  )
  .refine((v) => (v.systolic == null) === (v.diastolic == null), {
    message: 'Blood pressure needs both the top (systolic) and bottom (diastolic) number',
    path: ['diastolic'],
  });

const todayQuery = z.object({ date: dateString.optional() });

const grantAccess = z.object({ caregiverId: objectId });
const caregiverParam = z.object({ caregiverId: objectId });

module.exports = {
  seniorParam,
  seniorItemParam,
  medicationBody,
  markDose,
  appointmentBody,
  vitalBody,
  todayQuery,
  grantAccess,
  caregiverParam,
};
