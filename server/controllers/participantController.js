const fs = require('fs');
const crypto = require('crypto');
const QRCode = require('qrcode');
const Participant = require('../models/Participant');
const User = require('../models/User');
const Event = require('../models/Event');
const Attendance = require('../models/Attendance');
const { generateUniqueToken, encryptQRPayload } = require('../utils/token');
const { sendQREmail } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/participants (admin) - register a user to an event
const addParticipant = asyncHandler(async (req, res) => {
  const { userId, eventId } = req.body;

  const [user, event] = await Promise.all([User.findById(userId), Event.findById(eventId)]);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const currentCount = await Participant.countDocuments({ eventId });
  if (currentCount >= event.capacity) {
    return res.status(400).json({ message: 'Event has reached full capacity' });
  }

  const participant = await Participant.create({
    userId,
    eventId,
    uniqueToken: generateUniqueToken(),
  });

  res.status(201).json(participant);
});

// @route GET /api/participants?eventId=...
const getParticipants = asyncHandler(async (req, res) => {
  const { eventId, search } = req.query;
  const filter = {};
  if (eventId) filter.eventId = eventId;

  let query = Participant.find(filter).populate('userId', 'name email phone').populate('eventId', 'title date');

  const participants = await query;
  const filtered = search
    ? participants.filter((p) => p.userId?.name?.toLowerCase().includes(search.toLowerCase()))
    : participants;

  res.json(filtered);
});

// @route PUT /api/participants/:id
const updateParticipant = asyncHandler(async (req, res) => {
  const participant = await Participant.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!participant) return res.status(404).json({ message: 'Participant not found' });
  res.json(participant);
});

// @route DELETE /api/participants/:id
// Removes ONLY this event's registration and its attendance record.
// The user's account and their registrations in other events are untouched.
const removeParticipant = asyncHandler(async (req, res) => {
  const participant = await Participant.findById(req.params.id);
  if (!participant) return res.status(404).json({ message: 'Participant not found' });

  await Attendance.deleteOne({ participantId: participant._id });
  await participant.deleteOne();

  res.json({ message: 'Participant removed from this event only. Their account and other event registrations are unaffected.' });
});

// @route DELETE /api/participants/:id/account
// Fully removes this person from the system: their attendance history, every
// event they were registered for, and their user account itself — so the
// email becomes available for fresh registration afterward. Admin accounts
// are never deleted this way, even if one was accidentally added as a
// participant; only their participation/attendance records are cleaned up.
const deleteParticipantAccount = asyncHandler(async (req, res) => {
  const participant = await Participant.findById(req.params.id).populate('userId');
  if (!participant) return res.status(404).json({ message: 'Participant not found' });

  const user = participant.userId;

  if (!user || user.role === 'admin') {
    await Attendance.deleteOne({ participantId: participant._id });
    await participant.deleteOne();
    return res.json({ message: 'Admin accounts are never deleted this way — removed from this event only.' });
  }

  const allParticipantRecords = await Participant.find({ userId: user._id });
  const participantIds = allParticipantRecords.map((p) => p._id);

  await Attendance.deleteMany({ participantId: { $in: participantIds } });
  await Participant.deleteMany({ userId: user._id });
  await User.findByIdAndDelete(user._id);

  res.json({
    message: 'Participant and all associated data (registrations, attendance, account) permanently removed. Their email is now free to register again.',
  });
});

// @route POST /api/participants/import (admin) - bulk import via uploaded CSV (email column required)
const importParticipants = asyncHandler(async (req, res) => {
  const { eventId } = req.body;
  if (!req.file) return res.status(400).json({ message: 'CSV file is required' });
  if (!eventId) return res.status(400).json({ message: 'eventId is required' });

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const content = fs.readFileSync(req.file.path, 'utf8');
  fs.unlinkSync(req.file.path); // clean up the temp upload regardless of outcome

  // Handles both Unix (\n) and Windows (\r\n) line endings
  const rows = content.split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
  const [header, ...dataRows] = rows;
  if (!header) return res.status(400).json({ message: 'CSV file is empty' });

  const emailIndex = header.split(',').findIndex((h) => h.trim().toLowerCase() === 'email');
  if (emailIndex === -1) return res.status(400).json({ message: 'CSV must include an "email" column' });

  let currentCount = await Participant.countDocuments({ eventId });
  const results = { added: 0, skipped: 0, details: [] };

  for (const row of dataRows) {
    const email = row.split(',')[emailIndex]?.trim();
    if (!email) continue;

    if (currentCount >= event.capacity) {
      results.skipped++;
      results.details.push(`${email}: event is at full capacity`);
      continue;
    }

    const user = await User.findOne({ email });
    if (!user) {
      results.skipped++;
      results.details.push(`${email}: no registered user with this email`);
      continue;
    }

    try {
      await Participant.create({ userId: user._id, eventId, uniqueToken: generateUniqueToken() });
      results.added++;
      currentCount++;
    } catch {
      results.skipped++;
      results.details.push(`${email}: already registered for this event`);
    }
  }

  res.json(results);
});

// @route GET /api/participants/me - events the logged-in participant is registered for
const getMyParticipants = asyncHandler(async (req, res) => {
  const participants = await Participant.find({ userId: req.user._id })
    .populate('eventId')
    .sort({ registeredAt: -1 });
  res.json(participants);
});

// @route POST /api/participants/public-register (public)
// Registers participant via public link/QR flyer, auto-generates QR and sends email!
const publicRegisterParticipant = asyncHandler(async (req, res) => {
  const { name, email, phone, eventId } = req.body;
  if (!name || !email || !eventId) {
    return res.status(400).json({ message: 'Name, email, and eventId are required' });
  }

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (event.status === 'closed') {
    return res.status(400).json({ message: 'Registration for this event is closed' });
  }

  let user = await User.findOne({ email });
  if (!user) {
    const randomPassword = crypto.randomBytes(12).toString('hex');
    user = await User.create({
      name,
      email,
      phone: phone || '',
      password: randomPassword,
      role: 'participant',
    });
  }

  let existing = await Participant.findOne({ userId: user._id, eventId });
  if (existing) {
    return res.status(200).json({
      message: 'You are already registered for this event!',
      participant: existing,
      qrCode: existing.qrCode,
    });
  }

  const currentCount = await Participant.countDocuments({ eventId });
  if (currentCount >= event.capacity) {
    return res.status(400).json({ message: 'This event has reached full capacity' });
  }

  const uniqueToken = generateUniqueToken();
  const participant = await Participant.create({ userId: user._id, eventId, uniqueToken });

  const payload = { participantId: participant._id.toString(), eventId, token: uniqueToken };
  const encrypted = encryptQRPayload(payload);
  const qrDataUrl = await QRCode.toDataURL(encrypted);
  participant.qrCode = qrDataUrl;
  await participant.save();

  try {
    await sendQREmail({ to: email, name, eventTitle: event.title, qrDataUrl });
    participant.emailSent = true;
    await participant.save();
  } catch (err) {
    console.error('Public registration email error:', err.message);
  }

  res.status(201).json({
    message: 'Registration successful! Your QR pass has been emailed to you.',
    participant,
    qrCode: qrDataUrl,
  });
});

module.exports = {
  addParticipant,
  getParticipants,
  updateParticipant,
  removeParticipant,
  deleteParticipantAccount,
  importParticipants,
  getMyParticipants,
  publicRegisterParticipant,
};
