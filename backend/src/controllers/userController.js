const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const { uploadImage, deleteImageIfUnused } = require('../services/imageUpload');

// GET /api/users/recommended
const getRecommendedWriters = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 4, 12);

  const writerStats = await Blog.aggregate([
    { $match: { status: 'published' } },
    {
      $group: {
        _id: '$author',
        articleCount: { $sum: 1 },
        totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
        totalViews: { $sum: '$views' },
      },
    },
    { $sort: { totalLikes: -1, articleCount: -1 } },
    { $limit: limit },
  ]);

  const userIds = writerStats.map((w) => w._id);
  const users = await User.find({ _id: { $in: userIds }, isActive: true }).select(
    'name username bio profilePicture createdAt isDemo'
  );
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const writers = writerStats
    .map((stat) => {
      const user = userMap.get(String(stat._id));
      if (!user) return null;
      return {
        ...user.toJSON(),
        articleCount: stat.articleCount,
        totalLikes: stat.totalLikes,
        totalViews: stat.totalViews,
      };
    })
    .filter(Boolean);

  res.json({ success: true, writers });
});

// GET /api/users/:id (accepts Mongo ObjectId OR username)
const getUserProfile = asyncHandler(async (req, res) => {
  const identifier = req.params.id;
  let user = null;

  if (mongoose.Types.ObjectId.isValid(identifier)) {
    user = await User.findById(identifier).select('name username bio profilePicture role createdAt isDemo');
  }
  if (!user) {
    user = await User.findOne({ username: identifier.toLowerCase() }).select(
      'name username bio profilePicture role createdAt isDemo'
    );
  }
  if (!user) {
    throw new ApiError(404, 'Writer not found.');
  }

  const blogs = await Blog.find({ author: user._id, status: 'published' })
    .populate('author', 'name username profilePicture')
    .sort({ publishedAt: -1, createdAt: -1 });

  const totalLikes = blogs.reduce((sum, b) => sum + (b.likes ? b.likes.length : 0), 0);
  const totalViews = blogs.reduce((sum, b) => sum + (b.views || 0), 0);

  res.json({
    success: true,
    user: user.toJSON(),
    stats: {
      publishedCount: blogs.length,
      totalLikes,
      totalViews,
    },
    blogs,
  });
});

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2) throw new ApiError(400, 'Name must be at least 2 characters.');
    user.name = name;
  }

  if (req.body.username !== undefined) {
    const username = String(req.body.username).trim().toLowerCase();
    if (username.length < 3 || !/^[a-z0-9_.-]+$/.test(username)) {
      throw new ApiError(400, 'Invalid username format.');
    }
    if (username !== user.username) {
      const taken = await User.findOne({ username, _id: { $ne: user._id } });
      if (taken) throw new ApiError(409, 'That username is already taken.');
      user.username = username;
    }
  }

  if (req.body.bio !== undefined) {
    user.bio = String(req.body.bio).trim().slice(0, 300);
  }

  const previousAvatar = user.profilePicture;
  if (req.file) {
    user.profilePicture = await uploadImage(req.file, 'avatars');
  } else if (req.body.profilePicture !== undefined) {
    const url = String(req.body.profilePicture).trim();
    if (!url || /^https?:\/\//i.test(url) || url.startsWith('/uploads/')) {
      user.profilePicture = url;
    } else {
      throw new ApiError(400, 'Profile picture must be a valid HTTP(S) URL or uploaded image.');
    }
  }

  await user.save();
  if (previousAvatar && previousAvatar !== user.profilePicture) {
    await deleteImageIfUnused(previousAvatar);
  }

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

module.exports = { getRecommendedWriters, getUserProfile, updateProfile };
