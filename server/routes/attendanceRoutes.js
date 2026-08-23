const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const {
  manualCheckin,
  getAttendance,
  getEventAttendanceSummary,
  getMyAttendance,
} = require('../controllers/attendanceController');

router.post('/checkin', protect, authorize('admin'), manualCheckin);
router.get('/me', protect, getMyAttendance);
router.get('/', protect, authorize('admin'), getAttendance);
router.get('/:eventId', protect, getEventAttendanceSummary);

module.exports = router;
