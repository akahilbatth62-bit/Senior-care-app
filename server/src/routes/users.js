const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { idParam } = require('../validators/common');
const c = require('../controllers/userController');

router.put('/me', requireAuth, c.updateMe);
router.get('/:id', requireAuth, validate({ params: idParam }), c.getPublicUser);

module.exports = router;
