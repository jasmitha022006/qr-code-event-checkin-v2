const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { generateQR, getQR, scanQR } = require('../controllers/qrController');

router.post('/generateQR', protect, authorize('admin'), generateQR);
router.get('/qr/:participantId', protect, getQR);
router.post('/scanQR', protect, authorize('admin'), scanQR);

module.exports = router;
