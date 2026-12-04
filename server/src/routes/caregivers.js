const router = require('express').Router();
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common');
const { searchCaregivers } = require('../validators/scheduling');
const c = require('../controllers/caregiverController');

// Public on purpose: families can browse caregivers before creating an account.
router.get('/', validate({ query: searchCaregivers }), c.search);
router.get('/top', c.top);
router.get('/:id', validate({ params: idParam }), c.getById);

module.exports = router;
