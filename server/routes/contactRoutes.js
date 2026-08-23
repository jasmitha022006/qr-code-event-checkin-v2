const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { submitMessage, getMessages } = require('../controllers/contactController');

router.post('/', submitMessage);
router.get('/', protect, authorize('admin'), getMessages);

module.exports = router;
