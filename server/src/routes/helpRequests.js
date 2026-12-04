const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { z, idParam, objectId } = require('../validators/common');
const v = require('../validators/scheduling');
const c = require('../controllers/helpRequestController');

const proposalParams = z.object({ id: objectId, proposalId: objectId });

router.use(requireAuth, requireRole('senior', 'caregiver'));
router.get('/', c.list);
router.post('/', requireRole('senior'), validate({ body: v.helpRequest }), c.create);
router.get('/:id', validate({ params: idParam }), c.getById);
router.patch('/:id/close', requireRole('senior'), validate({ params: idParam }), c.close);
router.post(
  '/:id/proposals',
  requireRole('caregiver'),
  validate({ params: idParam, body: v.proposal }),
  c.propose,
);
router.patch(
  '/:id/proposals/:proposalId',
  requireRole('senior'),
  validate({ params: proposalParams, body: v.proposalDecision }),
  c.decide,
);

module.exports = router;
