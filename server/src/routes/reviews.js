const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { idParam } = require('../validators/common');
const v = require('../validators/scheduling');
const c = require('../controllers/reviewController');

router.get('/caregiver/:id', validate({ params: idParam }), c.listForCaregiver);
router.post('/', requireAuth, requireRole('senior'), validate({ body: v.review }), c.create);

module.exports = router;
