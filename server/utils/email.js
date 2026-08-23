// Uses Brevo's (formerly Sendinblue) HTTPS API. Unlike Resend, Brevo only
// requires verifying a single sender EMAIL ADDRESS (click a confirmation
// link — no domain purchase needed), and does not restrict which recipients
// you can send to. Like Resend, this uses HTTPS (443), which Render's free
// tier never blocks, unlike SMTP ports.
const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const sendEmail = async ({ to, toName, subject, html, attachmentName, attachmentBase64 }) => {
  const payload = {
    sender: { name: 'Event Check-in', email: process.env.FROM_EMAIL },
    to: [{ email: to, name: toName || to }],
    subject,
    htmlContent: html,
  };
  if (attachmentBase64) {
    payload.attachment = [{ name: attachmentName, content: attachmentBase64 }];
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errorBody}`);
  }
  return response.json();
};

const sendQREmail = async ({ to, name, eventTitle, qrDataUrl }) => {
  const base64Data = qrDataUrl.split(',')[1];
  await sendEmail({
    to,
    toName: name,
    subject: `Your QR Code for ${eventTitle}`,
    html: `<p>Hi ${name},</p>
           <p>You're registered for <strong>${eventTitle}</strong>. Show the attached QR code at check-in.</p>`,
    attachmentName: 'ticket-qr.png',
    attachmentBase64: base64Data,
  });
};

const sendResetPasswordEmail = async ({ to, name, resetToken }) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
  await sendEmail({
    to,
    toName: name,
    subject: 'Reset your password',
    html: `<p>Hi ${name},</p>
           <p>Click the link below to reset your password. This link expires in 30 minutes.</p>
           <p><a href="${resetUrl}">${resetUrl}</a></p>
           <p>If you didn't request this, you can safely ignore this email.</p>`,
  });
};

module.exports = { sendQREmail, sendResetPasswordEmail };
