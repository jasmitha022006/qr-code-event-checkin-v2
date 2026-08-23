const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../config/multer');
const {
  addParticipant,
  getParticipants,
  updateParticipant,
  removeParticipant,
  deleteParticipantAccount,
  importParticipants,
  getMyParticipants,
  publicRegisterParticipant,
} = require('../controllers/participantController');

router.post('/public-register', publicRegisterParticipant);
router.get('/me', protect, getMyParticipants);
router.get('/', protect, getParticipants);
router.post('/', protect, authorize('admin'), addParticipant);
router.post('/import', protect, authorize('admin'), upload.single('file'), importParticipants);
router.put('/:id', protect, authorize('admin'), updateParticipant);
router.delete('/:id/account', protect, authorize('admin'), deleteParticipantAccount);
router.delete('/:id', protect, authorize('admin'), removeParticipant);

module.exports = router;
