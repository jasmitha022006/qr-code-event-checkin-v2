const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    participantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    checkInTime: { type: Date, default: Date.now },
    status: { type: String, enum: ['present', 'late'], default: 'present' },
    device: { type: String },
    location: { type: String },
    verified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Prevents duplicate check-ins at the DB level
attendanceSchema.index({ participantId: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
