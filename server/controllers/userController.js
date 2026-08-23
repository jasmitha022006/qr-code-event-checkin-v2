const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

// @route GET /api/users/search?q=... (admin only)
// Lets an admin find a user by name or email to add them as a participant,
// without ever needing to know/copy a raw Mongo _id by hand.
const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) {
    return res.status(400).json({ message: 'Provide at least 2 characters to search' });
  }

  const users = await User.find({
    $or: [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }],
  })
    .select('name email role')
    .limit(10);

  res.json(users);
});

module.exports = { searchUsers };
