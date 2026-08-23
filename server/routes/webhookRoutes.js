const router = require('express').Router();
const { handleFormSubmission } = require('../controllers/webhookController');

// No auth middleware here — Google Apps Script can't send a JWT. Security
// comes from the shared secret checked inside the controller instead.
router.post('/google-form', handleFormSubmission);

module.exports = router;
