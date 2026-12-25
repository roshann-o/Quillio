const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const Newsletter = require('../models/Newsletter');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const { deleteImageIfUnused } = require('../services/imageUpload');
const { logActivity } = require('../services/auditLogger');

// GET /api/admin/stats
const getStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalBlogs,
    publishedBlogs,
    draftBlogs,
    totalComments,
    openReports,
    totalSubscribers,
    engagementAgg,
    categoryStats,
    popularBlogs,
  ] = await Promise.all([
    User.countDocuments(),
    Blog.countDocuments(),
    Blog.countDocuments({ status: 'published' }),
    Blog.countDocuments({ status: 'draft' }),
    Comment.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    Newsletter.countDocuments(),
    Blog.aggregate([
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
        },
      },
    ]),
    Blog.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: '$category',
          articles: { $sum: 1 },
          views: { $sum: '$views' },
          likes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
        },
      },
      { $sort: { views: -1 } },
    ]),
    Blog.find({ status: 'published' })
      .populate('author', 'name username')
      .sort({ views: -1 })
      .limit(6),
  ]);

  const engagement = engagementAgg[0] || { totalViews: 0, totalLikes: 0 };

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalBlogs,
      publishedBlogs,
      draftBlogs,
      totalComments,
      openReports,
      totalSubscribers,
      totalViews: engagement.totalViews,
      totalLikes: engagement.totalLikes,
    },
    categoryAnalytics: categoryStats.map((c) => ({
      category: c._id,
      articles: c.articles,
      views: c.views,
      likes: c.likes,
    })),
    popularBlogs: popularBlogs.map((b) => ({
      _id: b._id,
      title: b.title,
      slug: b.slug,
      category: b.category,
      author: b.author,
      views: b.views,
      likeCount: Array.isArray(b.likes) ? b.likes.length : 0,
      isFeatured: b.isFeatured,
      isSample: b.isSample,
      createdAt: b.createdAt,
    })),
  });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = {};
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  const [blogStats, commentStats] = await Promise.all([
    Blog.aggregate([
      {
        $group: {
          _id: '$author',
          blogCount: { $sum: 1 },
          publishedCount: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          draftCount: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
          lastBlogAt: { $max: '$updatedAt' },
        },
      },
    ]),
    Comment.aggregate([
      {
        $group: {
          _id: '$author',
          commentCount: { $sum: 1 },
          lastCommentAt: { $max: '$createdAt' },
        },
      },
    ]),
  ]);

  const blogMap = new Map(blogStats.map((b) => [String(b._id), b]));
  const commentMap = new Map(commentStats.map((c) => [String(c._id), c]));

  res.json({
    success: true,
    users: users.map((u) => {
      const uid = String(u._id);
      const bStat = blogMap.get(uid) || {};
      const cStat = commentMap.get(uid) || {};
      const candidates = [u.updatedAt, u.createdAt, bStat.lastBlogAt, cStat.lastCommentAt]
        .filter(Boolean)
        .map((d) => new Date(d).getTime());
      const lastActivityAt = candidates.length ? new Date(Math.max(...candidates)) : u.createdAt;

      return {
        ...u.toJSON(),
        blogCount: bStat.blogCount || 0,
        publishedCount: bStat.publishedCount || 0,
        draftCount: bStat.draftCount || 0,
        commentCount: cStat.commentCount || 0,
        totalViews: bStat.totalViews || 0,
        totalLikes: bStat.totalLikes || 0,
        lastActivityAt,
      };
    }),
  });
});

// PATCH /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (String(user._id) === String(req.user._id) && (req.body.role === 'user' || req.body.isActive === false)) {
    throw new ApiError(400, 'You cannot demote or suspend your own administrator account.');
  }

  const changes = [];
  let action = 'USER_ROLE_CHANGED';
  if ((req.body.role === 'user' || req.body.role === 'admin') && req.body.role !== user.role) {
    changes.push({ field: 'role', from: user.role, to: req.body.role });
    user.role = req.body.role;
    action = 'USER_ROLE_CHANGED';
  }
  if (typeof req.body.isActive === 'boolean' && req.body.isActive !== user.isActive) {
    changes.push({ field: 'isActive', from: String(user.isActive), to: String(req.body.isActive) });
    user.isActive = req.body.isActive;
    action = req.body.isActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED';
  }

  await user.save();
  if (changes.length > 0) {
    await logActivity({
      actor: req.user,
      action,
      targetType: 'user',
      targetId: user._id,
      targetTitle: `${user.name} (@${user.username})`,
      summary: `${req.user.name} updated account ${user.name} (@${user.username}).`,
      changes,
    });
  }

  res.json({
    success: true,
    message: 'User updated successfully.',
    user: user.toJSON(),
  });
});

// GET /api/admin/blogs
const getAllBlogs = asyncHandler(async (req, res) => {
  const { search = '', status = '' } = req.query;
  const filter = {};
  if (status === 'published' || status === 'draft') filter.status = status;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { category: regex }];
  }

  const blogs = await Blog.find(filter)
    .populate('author', 'name username email')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    blogs: blogs.map((b) => ({
      ...b.toJSON(),
      likeCount: Array.isArray(b.likes) ? b.likes.length : 0,
    })),
  });
});

// PATCH /api/admin/blogs/:id/featured
const toggleFeaturedBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const blog = await Blog.findById(id);
  if (!blog) throw new ApiError(404, 'Blog not found.');
  const previousFeatured = blog.isFeatured;
  blog.isFeatured = !blog.isFeatured;
  await blog.save();
  await logActivity({
    actor: req.user,
    action: 'BLOG_FEATURED_TOGGLED',
    targetType: 'blog',
    targetId: blog._id,
    targetTitle: blog.title,
    summary: `${req.user.name} ${blog.isFeatured ? 'featured' : 'unfeatured'} "${blog.title}".`,
    changes: [{ field: 'isFeatured', from: String(previousFeatured), to: String(blog.isFeatured) }],
  });
  res.json({
    success: true,
    message: blog.isFeatured ? 'Article marked as featured.' : 'Article removed from featured.',
    blog: blog.toJSON(),
  });
});

// DELETE /api/admin/blogs/:id
const deleteBlogAsAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }
  const blog = await Blog.findById(id);
  if (!blog) throw new ApiError(404, 'Article not found.');

  const previousCover = blog.coverImage;
  const deletedTitle = blog.title;
  const deletedStatus = blog.status;
  await Comment.deleteMany({ blog: blog._id });
  await Report.deleteMany({ blog: blog._id });
  await blog.deleteOne();
  if (previousCover) {
    await deleteImageIfUnused(previousCover);
  }

  await logActivity({
    actor: req.user,
    action: 'ADMIN_BLOG_DELETED',
    targetType: 'blog',
    targetId: id,
    targetTitle: deletedTitle,
    summary: `Admin ${req.user.name} deleted ${deletedStatus} blog "${deletedTitle}".`,
    changes: [{ field: 'status', from: deletedStatus, to: '(deleted)' }],
  });

  res.json({ success: true, message: 'Article removed by moderator.' });
});

// GET /api/admin/comments
const getAllComments = asyncHandler(async (_req, res) => {
  const comments = await Comment.find()
    .populate('author', 'name username email')
    .populate('blog', 'title slug')
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, comments });
});

// DELETE /api/admin/comments/:id
const deleteCommentAsAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const comment = await Comment.findById(id);
  if (!comment) throw new ApiError(404, 'Comment not found.');
  const commentSnippet = comment.content.slice(0, 100);
  await Report.deleteMany({ comment: comment._id });
  await comment.deleteOne();
  await logActivity({
    actor: req.user,
    action: 'ADMIN_COMMENT_DELETED',
    targetType: 'comment',
    targetId: id,
    targetTitle: commentSnippet,
    summary: `Admin ${req.user.name} moderated and removed a comment.`,
  });
  res.json({ success: true, message: 'Comment removed by moderator.' });
});

// GET /api/admin/reports
const getReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'name username')
    .populate('blog', 'title slug status')
    .populate('comment', 'content')
    .sort({ status: 1, createdAt: -1 });

  res.json({ success: true, reports });
});

// PATCH /api/admin/reports/:id
const updateReportStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['open', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status.');
  }
  const existing = await Report.findById(id);
  if (!existing) throw new ApiError(404, 'Report not found.');
  const previousStatus = existing.status;
  existing.status = status;
  await existing.save();
  await logActivity({
    actor: req.user,
    action: 'REPORT_UPDATED',
    targetType: 'report',
    targetId: existing._id,
    targetTitle: `${existing.reason} (${existing.targetType})`,
    summary: `Admin ${req.user.name} marked report as ${status}.`,
    changes: [{ field: 'status', from: previousStatus, to: status }],
  });
  res.json({ success: true, message: `Report marked as ${status}.`, report: existing });
});

// GET /api/admin/audit-logs
const getAuditLogs = asyncHandler(async (req, res) => {
  const { action = '', targetType = '', search = '', limit = '100' } = req.query;
  const maxLimit = Math.min(250, Math.max(1, parseInt(limit, 10) || 100));

  const filter = {};
  if (action && AuditLog.AUDIT_ACTIONS.includes(action)) {
    filter.action = action;
  }
  if (targetType && ['blog', 'user', 'comment', 'report', 'system'].includes(targetType)) {
    filter.targetType = targetType;
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ actorName: regex }, { actorUsername: regex }, { targetTitle: regex }, { summary: regex }];
  }

  const logs = await AuditLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(maxLimit);

  res.json({ success: true, logs });
});

module.exports = {
  getStats,
  getUsers,
  updateUser,
  getAllBlogs,
  toggleFeaturedBlog,
  deleteBlogAsAdmin,
  getAllComments,
  deleteCommentAsAdmin,
  getReports,
  updateReportStatus,
  getAuditLogs,
};
