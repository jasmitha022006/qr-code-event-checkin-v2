const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { getAttendanceInsights } = require('../controllers/aiInsightsController');

router.get('/insights', protect, authorize('admin'), getAttendanceInsights);

module.exports = router;
