const crypto = require('crypto');
const User = require('../models/User');
const { signAuthToken } = require('../utils/token');
const { sendResetPasswordEmail } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }

  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: role === 'admin' ? 'admin' : 'participant', // never trust client-sent admin role blindly in production
  });

  res.status(201).json({
    token: signAuthToken(user._id, user.role),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @route POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({
    token: signAuthToken(user._id, user.role),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @route GET /api/auth/profile
const getProfile = asyncHandler(async (req, res) => {
  res.json(req.user);
});

// @route PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, profileImage } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, phone, profileImage } },
    { new: true, runValidators: true }
  );
  res.json(user);
});

// @route POST /api/auth/forgotPassword
const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user) return res.status(200).json({ message: 'If that email exists, a reset link was sent' });

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes
  await user.save();

  try {
    await sendResetPasswordEmail({ to: user.email, name: user.name, resetToken });
  } catch (err) {
    console.error('Reset email failed to send:', err.message);
    // Don't fail the request just because SMTP is misconfigured — still let the
    // response include the token below so local/dev testing isn't blocked.
  }

  const response = { message: 'If that email exists, a reset link was sent' };
  // Only expose the raw token outside production, as a dev convenience when SMTP isn't set up yet.
  if (process.env.NODE_ENV !== 'production') response.resetToken = resetToken;

  res.json(response);
});

// @route POST /api/auth/resetPassword
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const hashed = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) return res.status(400).json({ message: 'Token is invalid or has expired' });

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: 'Password reset successful' });
});

// @route PUT /api/auth/changePassword
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password changed successfully' });
});

module.exports = { register, login, getProfile, updateProfile, forgotPassword, resetPassword, changePassword };
