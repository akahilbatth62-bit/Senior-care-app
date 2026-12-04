const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { idParam } = require('../validators/common');
const v = require('../validators/scheduling');
const c = require('../controllers/bookingController');

router.use(requireAuth);
router.get('/', requireRole('senior', 'caregiver'), c.listMine);
router.post('/', requireRole('senior'), validate({ body: v.createBooking }), c.create);
router.patch(
  '/:id/status',
  requireRole('senior', 'caregiver'),
  validate({ params: idParam, body: v.bookingStatus }),
  c.updateStatus,
);

module.exports = router;
