const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Blog = require('../models/Blog');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const { logActivity } = require('../services/auditLogger');

// GET /api/blogs/:id/comments
const getComments = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }

  const comments = await Comment.find({ blog: id })
    .populate('author', 'name username profilePicture role')
    .sort({ createdAt: -1 });

  res.json({ success: true, comments });
});

// POST /api/blogs/:id/comments
const addComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }

  const blog = await Blog.findById(id);
  if (!blog || blog.status !== 'published') {
    throw new ApiError(404, 'Article not found.');
  }

  const content = String(req.body.content || '').trim();
  if (content.length < 2) {
    throw new ApiError(400, 'Comment must be at least 2 characters.');
  }

  const comment = await Comment.create({
    blog: blog._id,
    author: req.user._id,
    content,
  });

  await comment.populate('author', 'name username profilePicture role');

  res.status(201).json({
    success: true,
    message: 'Comment posted.',
    comment,
  });
});

// DELETE /api/comments/:id
const deleteComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid comment ID.');
  }

  const comment = await Comment.findById(id);
  if (!comment) throw new ApiError(404, 'Comment not found.');

  const isOwner = String(comment.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own comments.');
  }

  const commentSnippet = comment.content.slice(0, 100);
  await comment.deleteOne();

  await logActivity({
    actor: req.user,
    action: !isOwner && req.user.role === 'admin' ? 'ADMIN_COMMENT_DELETED' : 'COMMENT_DELETED',
    targetType: 'comment',
    targetId: id,
    targetTitle: commentSnippet,
    summary: `${req.user.name} deleted a comment.`,
  });

  res.json({ success: true, message: 'Comment deleted.' });
});

module.exports = { getComments, addComment, deleteComment };
