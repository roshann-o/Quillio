const crypto = require('crypto');
const validator = require('validator');
const User = require('../models/User');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const generateToken = require('../utilities/generateToken');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const confirmPassword =
    req.body.confirmPassword !== undefined ? String(req.body.confirmPassword) : password;

  if (!name || !username || !email || !password) {
    throw new ApiError(400, 'Please fill in all required fields.');
  }
  if (!validator.isEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (username.length < 3 || !/^[a-z0-9_.-]+$/.test(username)) {
    throw new ApiError(
      400,
      'Username must be at least 3 characters and contain only letters, numbers, dots, underscores, or hyphens.'
    );
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }
  if (password !== confirmPassword) {
    throw new ApiError(400, 'Passwords do not match.');
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    if (existing.email === email) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw new ApiError(409, 'That username is already taken. Please choose another.');
  }

  const user = await User.create({
    name,
    username,
    email,
    password,
    role: 'user',
  });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'Welcome to Quillio! Your account has been created.',
    token,
    user: user.toJSON(),
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    throw new ApiError(400, 'Please provide both your email and password.');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  const token = generateToken(user._id, user.role);

  res.json({
    success: true,
    message: `Welcome back, ${user.name.split(' ')[0]}!`,
    token,
    user: user.toJSON(),
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !validator.isEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  const user = await User.findOne({ email });
  let devResetToken = null;

  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    if (process.env.NODE_ENV !== 'production') {
      devResetToken = rawToken;
    }
  }

  // Always return neutral confirmation to prevent email enumeration
  res.json({
    success: true,
    message:
      'If an account matches that email, a password reset link has been generated (valid for 30 minutes).',
    ...(devResetToken
      ? {
          devNotice:
            'No email provider (SMTP/Resend) is configured in local development. Use the token below to test resetting your password.',
          resetToken: devResetToken,
        }
      : {}),
  });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || '');

  if (!token || password.length < 6) {
    throw new ApiError(400, 'A valid reset token and a password of at least 6 characters are required.');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'That reset token is invalid or has expired.');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Your password has been updated. You can now sign in with your new password.',
  });
});

module.exports = { register, login, getMe, forgotPassword, resetPassword };
