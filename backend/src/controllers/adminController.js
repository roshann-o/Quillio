const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const Newsletter = require('../models/Newsletter');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const { deleteImageIfUnused } = require('../services/imageUpload');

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
  const blogCounts = await Blog.aggregate([
    { $group: { _id: '$author', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(blogCounts.map((b) => [String(b._id), b.count]));

  res.json({
    success: true,
    users: users.map((u) => ({
      ...u.toJSON(),
      blogCount: countMap.get(String(u._id)) || 0,
    })),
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

  if (req.body.role === 'user' || req.body.role === 'admin') {
    user.role = req.body.role;
  }
  if (typeof req.body.isActive === 'boolean') {
    user.isActive = req.body.isActive;
  }

  await user.save();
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
  blog.isFeatured = !blog.isFeatured;
  await blog.save();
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
  await Comment.deleteMany({ blog: blog._id });
  await Report.deleteMany({ blog: blog._id });
  await blog.deleteOne();
  if (previousCover) {
    await deleteImageIfUnused(previousCover);
  }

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
  await Report.deleteMany({ comment: comment._id });
  await comment.deleteOne();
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
  const report = await Report.findByIdAndUpdate(id, { status }, { new: true });
  if (!report) throw new ApiError(404, 'Report not found.');
  res.json({ success: true, message: `Report marked as ${status}.`, report });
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
};
