const router = require('express').Router();
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const v = require('../validators/auth');
const c = require('../controllers/authController');

router.post('/register', validate({ body: v.register }), c.register);
router.post('/login', validate({ body: v.login }), c.login);
router.get('/me', requireAuth, c.me);
// Logout: JWTs are stateless, so "logging out" = the browser deletes its token.
// This endpoint exists so the client has one consistent call to make (and for future
// server-side token revocation).
router.post('/logout', (_req, res) => res.status(204).end());

module.exports = router;
