const Attendance = require('../models/Attendance');
const Participant = require('../models/Participant');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/attendance/checkin - manual fallback check-in (no QR)
const manualCheckin = asyncHandler(async (req, res) => {
  const { participantId, eventId, status } = req.body;

  const exists = await Attendance.findOne({ participantId, eventId });
  if (exists) return res.status(409).json({ message: 'Attendance already marked' });

  const attendance = await Attendance.create({ participantId, eventId, status: status || 'present' });
  res.status(201).json(attendance);
});

// @route GET /api/attendance?eventId=...&status=...
const getAttendance = asyncHandler(async (req, res) => {
  const { eventId, status } = req.query;
  const filter = {};
  if (eventId) filter.eventId = eventId;
  if (status) filter.status = status;

  const records = await Attendance.find(filter)
    .populate({ path: 'participantId', populate: { path: 'userId', select: 'name email' } })
    .sort({ checkInTime: -1 });

  res.json(records);
});

// @route GET /api/attendance/:eventId - summary stats for one event
const getEventAttendanceSummary = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const [totalParticipants, checkedIn] = await Promise.all([
    Participant.countDocuments({ eventId }),
    Attendance.countDocuments({ eventId }),
  ]);

  res.json({
    totalParticipants,
    checkedIn,
    pending: totalParticipants - checkedIn,
    attendancePercent: totalParticipants ? Math.round((checkedIn / totalParticipants) * 100) : 0,
  });
});

// @route GET /api/attendance/me - the logged-in participant's own check-in status across events
const getMyAttendance = asyncHandler(async (req, res) => {
  const myParticipantRecords = await Participant.find({ userId: req.user._id })
    .select('_id eventId')
    .populate('eventId', 'title date time venue');
  const participantIds = myParticipantRecords.map((p) => p._id);

  const records = await Attendance.find({ participantId: { $in: participantIds } })
    .populate('eventId', 'title date time venue')
    .sort({ checkInTime: -1 });

  // Include events registered but not yet checked in, marked as pending
  const checkedInEventIds = new Set(records.map((r) => r.eventId?._id?.toString()));
  const pending = myParticipantRecords
    .filter((p) => p.eventId && !checkedInEventIds.has(p.eventId._id.toString()))
    .map((p) => ({ eventId: p.eventId, status: 'pending' }));

  res.json({ checkedIn: records, pending });
});

module.exports = { manualCheckin, getAttendance, getEventAttendanceSummary, getMyAttendance };
