const { Medication, DoseLog, Appointment, Vital } = require('../models');
const ApiError = require('../utils/ApiError');
const { todayString } = require('../utils/time');

/*
 * All handlers here run AFTER requireAuth + healthAccess, so we already know the
 * caller may see this senior's data. Every query is still filtered by `senior: seniorId`
 * so one senior's ids can never be used to read or change another senior's records.
 */

const toDate = (s) => (s ? new Date(`${s}T00:00:00Z`) : undefined);

// ---------- Medications ----------

async function listMedications(req, res) {
  const items = await Medication.find({ senior: req.params.seniorId }).sort({ name: 1 });
  res.json({ medications: items });
}

async function createMedication(req, res) {
  const b = req.valid.body;
  const med = await Medication.create({
    senior: req.params.seniorId,
    name: b.name,
    dosage: b.dosage,
    times: [...new Set(b.times)].sort(),
    startDate: toDate(b.startDate),
    endDate: toDate(b.endDate),
    instructions: b.instructions,
  });
  res.status(201).json({ medication: med });
}

async function updateMedication(req, res) {
  const b = req.valid.body;
  const med = await Medication.findOneAndUpdate(
    { _id: req.params.id, senior: req.params.seniorId },
    {
      name: b.name,
      dosage: b.dosage,
      times: [...new Set(b.times)].sort(),
      startDate: toDate(b.startDate),
      endDate: toDate(b.endDate) ?? null,
      instructions: b.instructions ?? '',
    },
    { new: true, runValidators: true },
  );
  if (!med) throw ApiError.notFound('Medication not found');
  res.json({ medication: med });
}

async function deleteMedication(req, res) {
  const med = await Medication.findOneAndDelete({
    _id: req.params.id,
    senior: req.params.seniorId,
  });
  if (!med) throw ApiError.notFound('Medication not found');
  await DoseLog.deleteMany({ medication: med._id });
  res.status(204).end();
}

/**
 * GET /medications/today?date=YYYY-MM-DD
 * Builds the day's schedule: one entry per (active medication × time), with taken status.
 * The browser sends its own local date so "today" matches the senior's clock.
 */
async function todaySchedule(req, res) {
  const date = req.valid.query.date || todayString();
  const meds = await Medication.find({ senior: req.params.seniorId });
  const active = meds.filter((m) => m.isActiveOn(date));
  const logs = await DoseLog.find({ medication: { $in: active.map((m) => m._id) }, date });
  const taken = new Map(logs.map((l) => [`${l.medication}|${l.time}`, l.takenAt]));

  const doses = active
    .flatMap((m) =>
      m.times.map((time) => ({
        medicationId: m._id,
        name: m.name,
        dosage: m.dosage,
        instructions: m.instructions,
        time,
        taken: taken.has(`${m._id}|${time}`),
        takenAt: taken.get(`${m._id}|${time}`) || null,
      })),
    )
    .sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));

  res.json({ date, doses });
}

async function findMedForDose(req) {
  const med = await Medication.findOne({ _id: req.params.id, senior: req.params.seniorId });
  if (!med) throw ApiError.notFound('Medication not found');
  const { date, time } = req.valid.body;
  if (!med.times.includes(time))
    throw ApiError.badRequest('This medication is not scheduled at that time');
  if (!med.isActiveOn(date))
    throw ApiError.badRequest('This medication is not active on that date');
  return { med, date, time };
}

/** POST /medications/:id/doses – mark a dose as taken (senior or care-team caregiver). */
async function markDoseTaken(req, res) {
  const { med, date, time } = await findMedForDose(req);
  const existing = await DoseLog.findOne({ medication: med._id, date, time });
  if (existing) throw ApiError.conflict('This dose is already marked as taken');
  const log = await DoseLog.create({
    medication: med._id,
    senior: med.senior,
    date,
    time,
    markedBy: req.user._id,
  });
  res.status(201).json({ dose: log });
}

/** DELETE /medications/:id/doses – undo (pressed by mistake). */
async function unmarkDose(req, res) {
  const { med, date, time } = await findMedForDose(req);
  await DoseLog.deleteOne({ medication: med._id, date, time });
  res.status(204).end();
}

// ---------- Appointments ----------

async function listAppointments(req, res) {
  const filter = { senior: req.params.seniorId };
  if (req.query.upcoming === 'true') filter.dateTime = { $gte: new Date() };
  const items = await Appointment.find(filter).sort({ dateTime: 1 });
  res.json({ appointments: items });
}

async function createAppointment(req, res) {
  const appt = await Appointment.create({ ...req.valid.body, senior: req.params.seniorId });
  res.status(201).json({ appointment: appt });
}

async function updateAppointment(req, res) {
  const appt = await Appointment.findOneAndUpdate(
    { _id: req.params.id, senior: req.params.seniorId },
    req.valid.body,
    { new: true, runValidators: true },
  );
  if (!appt) throw ApiError.notFound('Appointment not found');
  res.json({ appointment: appt });
}

async function deleteAppointment(req, res) {
  const appt = await Appointment.findOneAndDelete({
    _id: req.params.id,
    senior: req.params.seniorId,
  });
  if (!appt) throw ApiError.notFound('Appointment not found');
  res.status(204).end();
}

// ---------- Vitals ----------

async function listVitals(req, res) {
  // Oldest first so charts draw left-to-right in time order.
  const items = await Vital.find({ senior: req.params.seniorId })
    .sort({ recordedAt: 1 })
    .limit(365);
  res.json({ vitals: items });
}

async function createVital(req, res) {
  const vital = await Vital.create({
    ...req.valid.body,
    recordedAt: req.valid.body.recordedAt || new Date(),
    senior: req.params.seniorId,
    recordedBy: req.user._id,
  });
  res.status(201).json({ vital });
}

async function deleteVital(req, res) {
  const vital = await Vital.findOneAndDelete({ _id: req.params.id, senior: req.params.seniorId });
  if (!vital) throw ApiError.notFound('Vitals entry not found');
  res.status(204).end();
}

module.exports = {
  listMedications,
  createMedication,
  updateMedication,
  deleteMedication,
  todaySchedule,
  markDoseTaken,
  unmarkDose,
  listAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  listVitals,
  createVital,
  deleteVital,
};
