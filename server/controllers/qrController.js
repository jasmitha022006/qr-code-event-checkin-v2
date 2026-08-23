const QRCode = require('qrcode');
const Participant = require('../models/Participant');
const Event = require('../models/Event');
const Attendance = require('../models/Attendance');
const { encryptQRPayload, decryptQRPayload } = require('../utils/token');
const { sendQREmail } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/generateQR (admin) - body: { participantId }
const generateQR = asyncHandler(async (req, res) => {
  const { participantId } = req.body;
  const participant = await Participant.findById(participantId).populate('userId').populate('eventId');
  if (!participant) return res.status(404).json({ message: 'Participant not found' });

  const payload = {
    participantId: participant._id.toString(),
    eventId: participant.eventId._id.toString(),
    token: participant.uniqueToken,
  };
  const encrypted = encryptQRPayload(payload);
  const qrDataUrl = await QRCode.toDataURL(encrypted);

  participant.qrCode = qrDataUrl;
  await participant.save();

  let emailSent = false;
  let emailError = null;
  try {
    await sendQREmail({
      to: participant.userId.email,
      name: participant.userId.name,
      eventTitle: participant.eventId.title,
      qrDataUrl,
    });
    participant.emailSent = true;
    await participant.save();
    emailSent = true;
  } catch (err) {
    console.error('QR email failed:', err.message);
    emailError = 'QR code was generated, but the email failed to send. Check your SMTP settings in .env.';
  }

  res.json({ qrCode: qrDataUrl, emailSent, emailError });
});

// @route GET /api/qr/:participantId
const getQR = asyncHandler(async (req, res) => {
  const participant = await Participant.findById(req.params.participantId);
  if (!participant || !participant.qrCode) {
    return res.status(404).json({ message: 'QR code not generated yet' });
  }
  res.json({ qrCode: participant.qrCode });
});

// @route POST /api/scanQR (admin) - body: { data } (raw scanned string)
const scanQR = asyncHandler(async (req, res) => {
  const { data, device, location } = req.body;

  let payload;
  try {
    payload = decryptQRPayload(data);
  } catch {
    return res.status(400).json({ message: 'Invalid or tampered QR code' });
  }

  const participant = await Participant.findById(payload.participantId);
  if (!participant || participant.uniqueToken !== payload.token) {
    return res.status(400).json({ message: 'QR code does not match any participant' });
  }
  if (participant.eventId.toString() !== payload.eventId) {
    return res.status(400).json({ message: 'QR code is not valid for this event' });
  }

  const alreadyMarked = await Attendance.findOne({ participantId: participant._id, eventId: payload.eventId });
  if (alreadyMarked) {
    return res.status(409).json({ message: 'Attendance already marked for this participant' });
  }

  const event = await Event.findById(payload.eventId);

  // event.date is stored as UTC midnight for the intended calendar date
  // (from an HTML date input), and event.time is "HH:MM" in the college's
  // local time (IST). Building the "late" cutoff via toDateString() + string
  // concatenation + re-parsing was timezone-ambiguous — it silently shifted
  // by several hours depending on the server's local timezone setting,
  // which is exactly why on-time participants could get marked late. This
  // builds the cutoff explicitly as a UTC instant, assuming IST (UTC+5:30)
  // for the event's stated time, removing that ambiguity entirely.
  let status = 'present';
  if (event) {
    const IST_OFFSET_MINUTES = 5.5 * 60;
    const [hours, minutes] = (event.time || '00:00').split(':').map(Number);
    const cutoffUTC = new Date(
      Date.UTC(
        event.date.getUTCFullYear(),
        event.date.getUTCMonth(),
        event.date.getUTCDate(),
        hours,
        minutes
      ).valueOf() - IST_OFFSET_MINUTES * 60 * 1000
    );
    status = new Date() > cutoffUTC ? 'late' : 'present';
  }

  const attendance = await Attendance.create({
    participantId: participant._id,
    eventId: payload.eventId,
    device,
    location,
    status,
  });

  res.status(201).json({ message: 'Attendance marked successfully', attendance });
});

module.exports = { generateQR, getQR, scanQR };
