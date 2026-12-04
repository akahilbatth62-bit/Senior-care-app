const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/adminController');

router.get('/stats', requireAuth, requireRole('admin'), c.stats);

module.exports = router;
