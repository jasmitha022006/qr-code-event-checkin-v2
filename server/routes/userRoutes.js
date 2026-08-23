const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { searchUsers } = require('../controllers/userController');

router.get('/search', protect, authorize('admin'), searchUsers);

module.exports = router;
