const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { exportCSV, exportExcel, exportPDF } = require('../controllers/reportController');

router.get('/csv', protect, authorize('admin'), exportCSV);
router.get('/excel', protect, authorize('admin'), exportExcel);
router.get('/pdf', protect, authorize('admin'), exportPDF);

module.exports = router;
