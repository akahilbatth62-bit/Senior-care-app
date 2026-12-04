const router = require('express').Router();

router.get('/health-check', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth'));
router.use('/users', require('./users'));
router.use('/caregivers', require('./caregivers'));
router.use('/health/:seniorId', require('./health'));
router.use('/care-team', require('./careTeam'));
router.use('/bookings', require('./bookings'));
router.use('/help-requests', require('./helpRequests'));
router.use('/reviews', require('./reviews'));
router.use('/reports', require('./reports'));
router.use('/admin', require('./admin'));

module.exports = router;
