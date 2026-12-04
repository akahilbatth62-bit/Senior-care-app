/*
 * Health routes: /api/health/:seniorId/...
 * Order matters: requireAuth (who are you?) -> healthAccess (may you see this senior?)
 * -> ownerOnly for destructive actions -> validate -> controller.
 */
const router = require('express').Router({ mergeParams: true });
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { healthAccess, ownerOnly } = require('../middleware/healthAccess');
const v = require('../validators/health');
const c = require('../controllers/healthController');

router.use(requireAuth, healthAccess);
const item = validate({ params: v.seniorItemParam });

// Medications: senior manages them; care team can view and mark doses taken.
router.get('/medications', c.listMedications);
router.get('/medications/today', validate({ query: v.todayQuery }), c.todaySchedule);
router.post('/medications', ownerOnly, validate({ body: v.medicationBody }), c.createMedication);
router.put(
  '/medications/:id',
  ownerOnly,
  item,
  validate({ body: v.medicationBody }),
  c.updateMedication,
);
router.delete('/medications/:id', ownerOnly, item, c.deleteMedication);
router.post('/medications/:id/doses', item, validate({ body: v.markDose }), c.markDoseTaken);
router.delete('/medications/:id/doses', item, validate({ body: v.markDose }), c.unmarkDose);

// Appointments: care team can view (e.g. to plan transportation); senior edits.
router.get('/appointments', c.listAppointments);
router.post('/appointments', ownerOnly, validate({ body: v.appointmentBody }), c.createAppointment);
router.put(
  '/appointments/:id',
  ownerOnly,
  item,
  validate({ body: v.appointmentBody }),
  c.updateAppointment,
);
router.delete('/appointments/:id', ownerOnly, item, c.deleteAppointment);

// Vitals: care team can log a reading (e.g. after measuring blood pressure); only the senior deletes.
router.get('/vitals', c.listVitals);
router.post('/vitals', validate({ body: v.vitalBody }), c.createVital);
router.delete('/vitals/:id', ownerOnly, item, c.deleteVital);

module.exports = router;
