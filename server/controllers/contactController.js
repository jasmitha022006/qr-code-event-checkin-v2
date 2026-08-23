const ContactMessage = require('../models/ContactMessage');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/contact - public, anyone can submit
const submitMessage = asyncHandler(async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Name, email and message are all required' });
  }
  await ContactMessage.create({ name, email, message });
  res.status(201).json({ message: "Thanks! Your message has been received." });
});

// @route GET /api/contact - admin only, view submitted messages
const getMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 });
  res.json(messages);
});

module.exports = { submitMessage, getMessages };
