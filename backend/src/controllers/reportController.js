const mongoose = require('mongoose');
const Report = require('../models/Report');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');

// POST /api/reports
const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details = '' } = req.body;
  if (!['blog', 'comment'].includes(targetType)) {
    throw new ApiError(400, 'Invalid report target type.');
  }
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    throw new ApiError(400, 'Invalid target ID.');
  }

  const payload = {
    targetType,
    reporter: req.user._id,
    reason,
    details: String(details).trim().slice(0, 500),
  };

  if (targetType === 'blog') {
    const blog = await Blog.findById(targetId);
    if (!blog) throw new ApiError(404, 'Article not found.');
    payload.blog = blog._id;
  } else {
    const comment = await Comment.findById(targetId);
    if (!comment) throw new ApiError(404, 'Comment not found.');
    payload.comment = comment._id;
    payload.blog = comment.blog;
  }

  const report = await Report.create(payload);
  res.status(201).json({
    success: true,
    message: 'Thank you. Our moderation team has received your report.',
    report,
  });
});

module.exports = { createReport };
