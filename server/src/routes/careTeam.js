const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const v = require('../validators/health');
const c = require('../controllers/careTeamController');

router.use(requireAuth);
router.get('/my-seniors', requireRole('caregiver'), c.mySeniors);
router.get('/', requireRole('senior'), c.list);
router.post('/', requireRole('senior'), validate({ body: v.grantAccess }), c.grant);
router.delete(
  '/:caregiverId',
  requireRole('senior'),
  validate({ params: v.caregiverParam }),
  c.revoke,
);

module.exports = router;
