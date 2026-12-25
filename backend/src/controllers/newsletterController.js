const validator = require('validator');
const Newsletter = require('../models/Newsletter');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');

// POST /api/newsletter/subscribe
const subscribe = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !validator.isEmail(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const existing = await Newsletter.findOne({ email });
  if (existing) {
    return res.json({
      success: true,
      alreadySubscribed: true,
      message: 'You are already subscribed to the Quillio weekly digest.',
    });
  }

  await Newsletter.create({ email });
  res.status(201).json({
    success: true,
    message: 'Welcome aboard! You are subscribed to the Quillio weekly digest.',
  });
});

module.exports = { subscribe };
