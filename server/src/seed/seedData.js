/**
 * Realistic demo data for the Mississauga / Toronto area.
 * Dates are calculated RELATIVE TO TODAY, so the demo always shows "upcoming" items.
 * Used by `npm run seed` and automatically on first start in local demo mode.
 */
const bcrypt = require('bcryptjs');
const models = require('../models');
const { todayString } = require('../utils/time');

const {
  User,
  Medication,
  DoseLog,
  Appointment,
  Vital,
  Booking,
  HelpRequest,
  Proposal,
  Review,
  Report,
} = models;

const DEMO_PASSWORD = 'CareDemo123';

// ---- date helpers (local calendar days) ----
function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayString(d);
}
/** Next date (from tomorrow onward) that falls on the given weekday (0=Sun..6=Sat). */
function nextWeekday(day, weeksAhead = 0) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== day) d.setDate(d.getDate() + 1);
  d.setDate(d.getDate() + weeksAhead * 7);
  return todayString(d);
}
function at(daysFromNow, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d;
}
const weekdays = (start, end) => [1, 2, 3, 4, 5].map((day) => ({ day, start, end }));

const seniors = [
  {
    key: 'margaret',
    name: 'Margaret Thompson',
    email: 'margaret@careconnect.demo',
    city: 'Mississauga',
    bio: 'Retired schoolteacher who loves gardening, crosswords and visits from my grandchildren.',
    senior: {
      age: 78,
      careNeeds: ['Medication reminders', 'Rides to appointments', 'Light housekeeping'],
      emergencyContact: { name: 'David Thompson', phone: '905-555-0142', relationship: 'Son' },
    },
  },
  {
    key: 'raj',
    name: 'Rajinder Singh',
    email: 'rajinder@careconnect.demo',
    city: 'Brampton',
    bio: 'Former engineer. I enjoy walks in Chinguacousy Park and Punjabi music.',
    senior: {
      age: 82,
      careNeeds: ['Mobility support', 'Companionship'],
      emergencyContact: { name: 'Harpreet Kaur', phone: '905-555-0199', relationship: 'Daughter' },
    },
  },
  {
    key: 'eleanor',
    name: 'Eleanor Chen',
    email: 'eleanor@careconnect.demo',
    city: 'Toronto',
    bio: 'Living independently in North York. Looking for help with groceries and errands.',
    senior: {
      age: 74,
      careNeeds: ['Grocery shopping', 'Transportation'],
      emergencyContact: { name: 'Michael Chen', phone: '416-555-0177', relationship: 'Son' },
    },
  },
  {
    key: 'giuseppe',
    name: 'Giuseppe Romano',
    email: 'giuseppe@careconnect.demo',
    city: 'Oakville',
    bio: 'Retired chef, recovering from hip surgery. Happy to share recipes!',
    senior: {
      age: 80,
      careNeeds: ['Personal care', 'Physiotherapy exercises'],
      emergencyContact: { name: 'Lucia Romano', phone: '905-555-0123', relationship: 'Wife' },
    },
  },
];

const caregivers = [
  {
    key: 'priya',
    name: 'Priya Sharma',
    email: 'priya@careconnect.demo',
    city: 'Mississauga',
    bio: 'Registered PSW with 8 years in home care. Patient, cheerful and fluent in English, Hindi and Punjabi.',
    caregiver: {
      services: ['personal-care', 'medical-assistance', 'companionship'],
      yearsExperience: 8,
      certifications: ['Personal Support Worker (PSW)', 'First Aid & CPR Level C'],
      hourlyRate: 32,
      availability: weekdays('08:00', '17:00'),
    },
  },
  {
    key: 'james',
    name: 'James O’Connor',
    email: 'james@careconnect.demo',
    city: 'Mississauga',
    bio: 'Friendly companion and driver. I can take you to appointments, the grocery store or Square One.',
    caregiver: {
      services: ['companionship', 'transportation', 'household-help'],
      yearsExperience: 4,
      certifications: ['Clean driving record', 'First Aid & CPR'],
      hourlyRate: 24,
      availability: [...weekdays('10:00', '18:00'), { day: 6, start: '09:00', end: '14:00' }],
    },
  },
  {
    key: 'fatima',
    name: 'Fatima Hassan',
    email: 'fatima@careconnect.demo',
    city: 'Toronto',
    bio: 'Registered Practical Nurse offering medication management and post-surgery care.',
    caregiver: {
      services: ['medical-assistance', 'personal-care'],
      yearsExperience: 12,
      certifications: ['Registered Practical Nurse (RPN)', 'Dementia Care Certificate'],
      hourlyRate: 45,
      availability: weekdays('07:00', '15:00'),
    },
  },
  {
    key: 'luis',
    name: 'Luis Fernandez',
    email: 'luis@careconnect.demo',
    city: 'Toronto',
    bio: 'Handy with cleaning, cooking and small repairs. Spanish and English speaker.',
    caregiver: {
      services: ['household-help', 'companionship'],
      yearsExperience: 3,
      certifications: ['Food Handler Certificate'],
      hourlyRate: 22,
      availability: [
        { day: 2, start: '09:00', end: '17:00' },
        { day: 4, start: '09:00', end: '17:00' },
        { day: 6, start: '10:00', end: '16:00' },
      ],
    },
  },
  {
    key: 'grace',
    name: 'Grace Okafor',
    email: 'grace@careconnect.demo',
    city: 'Brampton',
    bio: 'Compassionate PSW specialising in dementia and Alzheimer’s care.',
    caregiver: {
      services: ['personal-care', 'companionship', 'medical-assistance'],
      yearsExperience: 10,
      certifications: ['Personal Support Worker (PSW)', 'GPA (Gentle Persuasive Approaches)'],
      hourlyRate: 35,
      availability: weekdays('09:00', '19:00'),
    },
  },
  {
    key: 'tom',
    name: 'Tom Nguyen',
    email: 'tom@careconnect.demo',
    city: 'Oakville',
    bio: 'Retired paramedic who drives seniors to medical appointments and stays with them.',
    caregiver: {
      services: ['transportation', 'medical-assistance'],
      yearsExperience: 20,
      certifications: ['Former Primary Care Paramedic', 'First Aid Instructor'],
      hourlyRate: 38,
      availability: [...weekdays('08:00', '16:00')],
    },
  },
  {
    key: 'sarah',
    name: 'Sarah Mitchell',
    email: 'sarah@careconnect.demo',
    city: 'Mississauga',
    bio: 'University nursing student. I love card games, walks and good conversation.',
    caregiver: {
      services: ['companionship', 'household-help'],
      yearsExperience: 1,
      certifications: ['First Aid & CPR'],
      hourlyRate: 19,
      availability: [
        { day: 0, start: '10:00', end: '18:00' },
        { day: 6, start: '10:00', end: '18:00' },
        { day: 3, start: '16:00', end: '21:00' },
      ],
    },
  },
  {
    key: 'daniel',
    name: 'Daniel Kowalski',
    email: 'daniel@careconnect.demo',
    city: 'Toronto',
    bio: 'Occupational therapy assistant helping seniors stay safe and active at home.',
    caregiver: {
      services: ['personal-care', 'household-help', 'transportation'],
      yearsExperience: 6,
      certifications: ['OTA/PTA Diploma', 'Safe Lifting & Transfers'],
      hourlyRate: 30,
      availability: weekdays('09:00', '17:00'),
    },
  },
];

async function clearDatabase() {
  await Promise.all(Object.values(models).map((m) => m.deleteMany({})));
}

/** Clears everything and inserts the demo data. Returns the created users by key. */
async function seedDatabase() {
  await clearDatabase();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const u = {};

  for (const s of seniors) {
    const { key, ...data } = s;
    u[key] = await User.create({ ...data, role: 'senior', passwordHash });
  }
  for (const c of caregivers) {
    const { key, ...data } = c;
    u[key] = await User.create({ ...data, role: 'caregiver', passwordHash });
  }
  u.admin = await User.create({
    name: 'Alex Admin',
    email: 'admin@careconnect.demo',
    role: 'admin',
    city: 'Mississauga',
    passwordHash,
  });

  // ---- Care teams (health-data access grants) ----
  u.margaret.senior.careTeam = [u.priya._id];
  await u.margaret.save();
  u.raj.senior.careTeam = [u.grace._id];
  await u.raj.save();

  // ---- Medications ----
  const start = new Date(`${addDays(-60)}T00:00:00Z`);
  const meds = await Medication.insertMany([
    {
      senior: u.margaret._id,
      name: 'Metformin',
      dosage: '500 mg tablet',
      times: ['08:00', '18:00'],
      startDate: start,
      instructions: 'Take with food',
    },
    {
      senior: u.margaret._id,
      name: 'Lisinopril',
      dosage: '10 mg tablet',
      times: ['08:00'],
      startDate: start,
      instructions: 'For blood pressure',
    },
    {
      senior: u.margaret._id,
      name: 'Atorvastatin',
      dosage: '20 mg tablet',
      times: ['21:00'],
      startDate: start,
      instructions: 'Take at bedtime',
    },
    {
      senior: u.margaret._id,
      name: 'Vitamin D3',
      dosage: '1000 IU',
      times: ['12:00'],
      startDate: start,
    },
    {
      senior: u.raj._id,
      name: 'Amlodipine',
      dosage: '5 mg tablet',
      times: ['09:00'],
      startDate: start,
    },
    {
      senior: u.raj._id,
      name: 'Donepezil',
      dosage: '5 mg tablet',
      times: ['20:00'],
      startDate: start,
    },
    {
      senior: u.giuseppe._id,
      name: 'Acetaminophen',
      dosage: '500 mg',
      times: ['08:00', '14:00', '20:00'],
      startDate: start,
      endDate: new Date(`${addDays(14)}T00:00:00Z`),
      instructions: 'For hip pain, max 6 per day',
    },
  ]);
  // Margaret already took her 08:00 Metformin today.
  await DoseLog.create({
    medication: meds[0]._id,
    senior: u.margaret._id,
    date: todayString(),
    time: '08:00',
    markedBy: u.margaret._id,
  });

  // ---- Appointments ----
  await Appointment.insertMany([
    {
      senior: u.margaret._id,
      title: 'Family doctor check-up',
      provider: 'Dr. Anita Patel',
      dateTime: at(3, 10, 30),
      location: 'Credit Valley Family Health Team, 2300 Eglinton Ave W, Mississauga',
      notes: 'Bring blood sugar log and medication list',
    },
    {
      senior: u.margaret._id,
      title: 'Eye exam',
      provider: 'Dr. Lee – Optometrist',
      dateTime: at(12, 14, 0),
      location: 'Square One Eye Care, Mississauga',
    },
    {
      senior: u.margaret._id,
      title: 'Blood work',
      provider: 'LifeLabs',
      dateTime: at(20, 8, 15),
      location: 'LifeLabs, 33 City Centre Dr, Mississauga',
      notes: 'Fasting – no food after midnight',
    },
    {
      senior: u.margaret._id,
      title: 'Dentist cleaning',
      provider: 'Erin Mills Dental',
      dateTime: at(-10, 9, 0),
      location: 'Erin Mills Town Centre',
    },
    {
      senior: u.raj._id,
      title: 'Memory clinic follow-up',
      provider: 'Dr. Gill',
      dateTime: at(6, 11, 0),
      location: 'Brampton Civic Hospital',
    },
    {
      senior: u.giuseppe._id,
      title: 'Physiotherapy',
      provider: 'Oakville Physio',
      dateTime: at(2, 15, 0),
      location: 'Oakville Trafalgar Memorial Hospital',
    },
  ]);

  // ---- Vitals: 30 days of gently varying readings for Margaret, fewer for others ----
  const vitals = [];
  for (let i = 29; i >= 0; i--) {
    const wobble = Math.sin(i / 3);
    vitals.push({
      senior: u.margaret._id,
      recordedAt: at(-i, 8, 30),
      systolic: Math.round(134 - i * 0.3 + wobble * 5),
      diastolic: Math.round(84 - i * 0.1 + wobble * 3),
      heartRate: Math.round(72 + Math.cos(i) * 4),
      bloodSugar: Math.round((6.8 + Math.sin(i / 2) * 0.8) * 10) / 10,
      weight: Math.round((68.5 - i * 0.03) * 10) / 10,
      recordedBy: u.margaret._id,
    });
  }
  for (let i = 10; i >= 0; i -= 2) {
    vitals.push({
      senior: u.raj._id,
      recordedAt: at(-i, 9, 0),
      systolic: 128 + (i % 4),
      diastolic: 80,
      heartRate: 68 + (i % 3),
      recordedBy: u.grace._id,
    });
  }
  await Vital.insertMany(vitals);

  // ---- Bookings (past completed + upcoming) ----
  const b = (senior, caregiver, service, date, startTime, endTime, status, notes = '') => ({
    senior: senior._id,
    caregiver: caregiver._id,
    service,
    date,
    startTime,
    endTime,
    status,
    notes,
    hourlyRate: caregiver.caregiver.hourlyRate,
  });
  const bookings = await Booking.insertMany([
    b(u.margaret, u.priya, 'personal-care', addDays(-14), '09:00', '11:00', 'completed'),
    b(
      u.margaret,
      u.james,
      'transportation',
      addDays(-10),
      '10:00',
      '12:00',
      'completed',
      'Ride to the dentist',
    ),
    b(u.raj, u.grace, 'companionship', addDays(-7), '13:00', '15:00', 'completed'),
    b(u.eleanor, u.fatima, 'medical-assistance', addDays(-5), '09:00', '10:00', 'completed'),
    b(u.giuseppe, u.tom, 'transportation', addDays(-4), '09:00', '11:00', 'completed'),
    b(u.eleanor, u.luis, 'household-help', addDays(-3), '10:00', '13:00', 'completed'),
    b(u.raj, u.priya, 'medical-assistance', addDays(-2), '14:00', '15:00', 'completed'),
    b(
      u.margaret,
      u.sarah,
      'companionship',
      addDays(-1),
      '11:00',
      '13:00',
      'completed',
      'Card games and tea',
    ),
    // upcoming
    b(
      u.margaret,
      u.priya,
      'personal-care',
      nextWeekday(2),
      '09:00',
      '11:00',
      'accepted',
      'Weekly bath assistance',
    ),
    b(
      u.margaret,
      u.james,
      'transportation',
      nextWeekday(4),
      '10:00',
      '12:00',
      'pending',
      'Ride to the eye exam',
    ),
    b(
      u.raj,
      u.grace,
      'companionship',
      nextWeekday(3),
      '13:00',
      '16:00',
      'accepted',
      'Walk in Chinguacousy Park',
    ),
    b(u.eleanor, u.daniel, 'household-help', nextWeekday(1), '09:00', '12:00', 'pending'),
    b(
      u.giuseppe,
      u.priya,
      'medical-assistance',
      nextWeekday(5),
      '13:00',
      '14:00',
      'pending',
      'Help with hip exercises',
    ),
  ]);

  // ---- Reviews for completed bookings ----
  const reviewData = [
    [0, 5, 'Priya was gentle, kind and always on time. Highly recommend!'],
    [1, 4, 'James is a careful driver and great company.'],
    [2, 5, 'Grace is wonderful with my father. Very patient.'],
    [3, 5, 'Fatima explained all my medications clearly.'],
    [4, 5, 'Tom made the hospital visit stress-free.'],
    [5, 4, 'Luis left my kitchen spotless.'],
    [6, 5, 'Professional and caring.'],
  ];
  for (const [i, rating, comment] of reviewData) {
    const bk = bookings[i];
    await Review.create({
      booking: bk._id,
      senior: bk.senior,
      caregiver: bk.caregiver,
      rating,
      comment,
    });
  }
  for (const c of caregivers) await Review.updateCaregiverRating(u[c.key]._id);

  // ---- Help requests & proposals ----
  const [hr1, hr2] = await HelpRequest.insertMany([
    {
      senior: u.margaret._id,
      title: 'Help with spring cleaning',
      description:
        'Looking for someone to help wash windows and organise my closets. I have all supplies.',
      service: 'household-help',
      city: 'Mississauga',
      date: nextWeekday(6),
      startTime: '10:00',
      endTime: '13:00',
      maxHourlyRate: 28,
    },
    {
      senior: u.eleanor._id,
      title: 'Ride to Sunnybrook Hospital',
      description:
        'Need a ride to Sunnybrook and someone to wait with me during a 1-hour appointment.',
      service: 'transportation',
      city: 'Toronto',
      date: nextWeekday(3, 1),
      startTime: '09:00',
      endTime: '12:00',
      maxHourlyRate: 35,
    },
  ]);
  await Proposal.insertMany([
    {
      helpRequest: hr1._id,
      caregiver: u.james._id,
      message: 'Happy to help! I can bring a step ladder for the windows.',
      hourlyRate: 24,
    },
    {
      helpRequest: hr1._id,
      caregiver: u.sarah._id,
      message: 'I am free that Saturday and love organising.',
      hourlyRate: 20,
    },
    {
      helpRequest: hr2._id,
      caregiver: u.daniel._id,
      message: 'I know Sunnybrook well and can wait with you.',
      hourlyRate: 30,
    },
  ]);

  // ---- One open report so the admin has something to review ----
  await Report.create({
    reporter: u.eleanor._id,
    reportedUser: u.luis._id,
    reason: 'no-show',
    details: 'Arrived 45 minutes late without calling first (demo report).',
  });

  return u;
}

module.exports = { seedDatabase, clearDatabase, DEMO_PASSWORD };
