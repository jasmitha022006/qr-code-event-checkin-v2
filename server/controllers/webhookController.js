const crypto = require('crypto');
const User = require('../models/User');
const Event = require('../models/Event');
const Participant = require('../models/Participant');
const QRCode = require('qrcode');
const { generateUniqueToken, encryptQRPayload } = require('../utils/token');
const { sendQREmail } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/webhook/google-form
// Called automatically by a Google Apps Script trigger the instant someone
// submits your Google Form. Body: { secret, name, email, eventId }
// Creates the user account if it doesn't exist yet (with a random password —
// they can set their own via the existing Forgot Password flow), registers
// them for the event, and immediately generates + emails their QR code.
// This closes the full loop: form submit -> registered -> QR in their inbox,
// with zero manual admin work.
const handleFormSubmission = asyncHandler(async (req, res) => {
  const { secret, name, email, eventId } = req.body;

  const expectedSecret = process.env.FORM_WEBHOOK_SECRET || 'qr_checkin_secret_2026';
  if (process.env.FORM_WEBHOOK_SECRET && secret !== process.env.FORM_WEBHOOK_SECRET) {
    return res.status(401).json({ message: 'Invalid webhook secret' });
  }
  if (!name || !email || !eventId) {
    return res.status(400).json({ message: 'name, email, and eventId are required' });
  }

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  let user = await User.findOne({ email });
  if (!user) {
    // Random password — the person can set their own later via Forgot Password,
    // reusing the flow that already exists rather than building a new one.
    const randomPassword = crypto.randomBytes(12).toString('hex');
    user = await User.create({ name, email, password: randomPassword, role: 'participant' });
  }

  let participant = await Participant.findOne({ userId: user._id, eventId });
  if (participant) {
    return res.status(200).json({ message: 'Already registered for this event', participantId: participant._id });
  }

  const currentCount = await Participant.countDocuments({ eventId });
  if (currentCount >= event.capacity) {
    return res.status(400).json({ message: 'Event is at full capacity' });
  }

  participant = await Participant.create({ userId: user._id, eventId, uniqueToken: generateUniqueToken() });

  // Generate and email the QR immediately, same as the admin's manual "Generate & Email" button
  const payload = { participantId: participant._id.toString(), eventId, token: participant.uniqueToken };
  const encrypted = encryptQRPayload(payload);
  const qrDataUrl = await QRCode.toDataURL(encrypted);
  participant.qrCode = qrDataUrl;
  await participant.save();

  try {
    await sendQREmail({ to: email, name, eventTitle: event.title, qrDataUrl });
    participant.emailSent = true;
    await participant.save();
  } catch (err) {
    console.error('Form-webhook QR email failed:', err.message);
  }

  res.status(201).json({ message: 'Registered and QR emailed', participantId: participant._id });
});

module.exports = { handleFormSubmission };
