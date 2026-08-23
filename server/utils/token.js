const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Signs a JWT for a logged-in user
const signAuthToken = (userId, role) =>
  jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Generates a random unique token used inside each participant's QR code
const generateUniqueToken = () => crypto.randomBytes(16).toString('hex');

// Encrypts the QR payload (participantId + eventId + token) so scanned data
// can't be forged or replayed for a different event/participant.
const encryptQRPayload = (payload) => {
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash('sha256').update(process.env.QR_SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64');
};

const decryptQRPayload = (data) => {
  const buf = Buffer.from(data, 'base64');
  const iv = buf.subarray(0, 12);
  const authTag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const key = crypto.createHash('sha256').update(process.env.QR_SECRET).digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
};

module.exports = { signAuthToken, generateUniqueToken, encryptQRPayload, decryptQRPayload };
