const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { idParam } = require('../validators/common');
const v = require('../validators/scheduling');
const c = require('../controllers/reportController');

router.use(requireAuth);
router.post('/', validate({ body: v.report }), c.create);
router.get('/', requireRole('admin'), c.list);
router.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: idParam, body: v.reportStatus }),
  c.updateStatus,
);

module.exports = router;
