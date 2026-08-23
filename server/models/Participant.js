const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    qrCode: { type: String }, // base64 data URL of the generated QR image
    uniqueToken: { type: String, required: true, unique: true },
    emailSent: { type: Boolean, default: false },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// A user can only register once per event
participantSchema.index({ userId: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model('Participant', participantSchema);
