const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const ApiError = require('../utilities/ApiError');
const asyncHandler = require('../utilities/asyncHandler');
const slugify = require('../utilities/slugify');
const calculateReadingTime = require('../utilities/readingTime');
const { uploadImage, deleteImageIfUnused } = require('../services/imageUpload');
const { logActivity, diffBlogChanges } = require('../services/auditLogger');

async function generateUniqueSlug(title, excludeId = null) {
  const base = slugify(title) || 'story';
  let slug = base;
  let counter = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = excludeId ? { slug, _id: { $ne: excludeId } } : { slug };
    const exists = await Blog.exists(query);
    if (!exists) return slug;
    counter += 1;
    slug = `${base}-${counter}`;
  }
}

function parseTags(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fall through to comma split
      }
    }
    return trimmed
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

// GET /api/blogs
const getBlogs = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    tag = '',
    sort = 'newest',
    featured = '',
    author = '',
    page = '1',
    limit = '9',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 9));
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: 'published' };

  if (category && category !== 'All') {
    filter.category = category;
  }
  if (tag) {
    filter.tags = tag.toLowerCase().replace(/^#/, '');
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (author && mongoose.Types.ObjectId.isValid(author)) {
    filter.author = author;
  }
  if (search.trim()) {
    const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: safeRegex },
      { subtitle: safeRegex },
      { excerpt: safeRegex },
      { content: safeRegex },
      { tags: safeRegex },
    ];
  }

  let sortOption = { publishedAt: -1, createdAt: -1 };
  if (sort === 'popular' || sort === 'trending') {
    sortOption = { views: -1, createdAt: -1 };
  } else if (sort === 'oldest') {
    sortOption = { publishedAt: 1, createdAt: 1 };
  } else if (sort === 'most-liked') {
    // Handle via aggregation for accurate like count sort
    const pipeline = [
      { $match: filter },
      { $addFields: { likesCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $sort: { likesCount: -1, views: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limitNum },
    ];
    const [rawBlogs, total] = await Promise.all([
      Blog.aggregate(pipeline),
      Blog.countDocuments(filter),
    ]);
    const blogs = await Blog.populate(rawBlogs, {
      path: 'author',
      select: 'name username profilePicture bio isDemo',
    });
    const hydrated = blogs.map((b) => ({
      ...b,
      likeCount: Array.isArray(b.likes) ? b.likes.length : 0,
      isLiked: req.user ? (b.likes || []).some((id) => String(id) === String(req.user._id)) : false,
    }));
    return res.json({
      success: true,
      blogs: hydrated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
        hasMore: skip + hydrated.length < total,
      },
    });
  }

  const [docs, total] = await Promise.all([
    Blog.find(filter)
      .populate('author', 'name username profilePicture bio isDemo')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Blog.countDocuments(filter),
  ]);

  const blogs = docs.map((doc) => {
    const obj = doc.toJSON();
    return {
      ...obj,
      likeCount: Array.isArray(obj.likes) ? obj.likes.length : 0,
      isLiked: req.user ? (obj.likes || []).some((id) => String(id) === String(req.user._id)) : false,
    };
  });

  res.json({
    success: true,
    blogs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      hasMore: skip + blogs.length < total,
    },
  });
});

// GET /api/blogs/categories/summary
const getCategorySummary = asyncHandler(async (_req, res) => {
  const counts = await Blog.aggregate([
    { $match: { status: 'published' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [c._id, c.count]));
  const categories = Blog.CATEGORIES.map((name) => ({
    name,
    count: map.get(name) || 0,
  }));

  const tagCounts = await Blog.aggregate([
    { $match: { status: 'published' } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 16 },
  ]);

  res.json({
    success: true,
    categories,
    popularTags: tagCounts.map((t) => ({ name: t._id, count: t.count })),
  });
});

// GET /api/blogs/my-blogs
const getMyBlogs = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const filter = { author: req.user._id };
  if (status === 'draft' || status === 'published') {
    filter.status = status;
  }

  const blogs = await Blog.find(filter)
    .populate('author', 'name username profilePicture')
    .sort({ updatedAt: -1 });

  const allUserBlogs = await Blog.find({ author: req.user._id }).select('status likes views');
  const stats = allUserBlogs.reduce(
    (acc, b) => {
      if (b.status === 'published') acc.publishedCount += 1;
      else acc.draftCount += 1;
      acc.totalLikes += Array.isArray(b.likes) ? b.likes.length : 0;
      acc.totalViews += b.views || 0;
      return acc;
    },
    { publishedCount: 0, draftCount: 0, totalLikes: 0, totalViews: 0 }
  );

  res.json({
    success: true,
    stats,
    blogs: blogs.map((b) => ({
      ...b.toJSON(),
      likeCount: Array.isArray(b.likes) ? b.likes.length : 0,
    })),
  });
});

// GET /api/blogs/edit/:id (fetch own draft/published blog for editing)
const getBlogForEdit = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }
  const blog = await Blog.findById(id).populate('author', 'name username profilePicture');
  if (!blog) throw new ApiError(404, 'Article not found.');

  const isOwner = String(blog.author._id) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to edit this article.');
  }

  res.json({ success: true, blog: blog.toJSON() });
});

// GET /api/blogs/:slug
const getBlogBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(slug)
    ? { $or: [{ slug }, { _id: slug }] }
    : { slug: slug.toLowerCase() };

  const blog = await Blog.findOne(query).populate('author', 'name username profilePicture bio createdAt isDemo');
  if (!blog) {
    throw new ApiError(404, 'Story not found.');
  }

  // Keep drafts private to author and admin
  if (blog.status !== 'published') {
    const isOwner = req.user && String(req.user._id) === String(blog.author._id);
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new ApiError(404, 'Story not found.');
    }
  } else {
    // Increment views atomically on published article views
    blog.views += 1;
    await Blog.updateOne({ _id: blog._id }, { $inc: { views: 1 } });
  }

  const related = await Blog.find({
    _id: { $ne: blog._id },
    status: 'published',
    $or: [{ category: blog.category }, { tags: { $in: blog.tags } }],
  })
    .populate('author', 'name username profilePicture isDemo')
    .sort({ views: -1, createdAt: -1 })
    .limit(3);

  const commentCount = await Comment.countDocuments({ blog: blog._id });
  const obj = blog.toJSON();

  res.json({
    success: true,
    blog: {
      ...obj,
      likeCount: Array.isArray(obj.likes) ? obj.likes.length : 0,
      commentCount,
      isLiked: req.user ? (obj.likes || []).some((id) => String(id) === String(req.user._id)) : false,
    },
    related: related.map((r) => ({
      ...r.toJSON(),
      likeCount: Array.isArray(r.likes) ? r.likes.length : 0,
    })),
  });
});

// POST /api/blogs
const createBlog = asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim();
  const subtitle = String(req.body.subtitle || '').trim();
  const excerpt = String(req.body.excerpt || '').trim();
  const content = String(req.body.content || '').trim();
  const category = String(req.body.category || '').trim();
  const status = req.body.status === 'published' ? 'published' : 'draft';
  const tags = parseTags(req.body.tags);

  if (!title || title.length < 5) {
    throw new ApiError(400, 'Please enter a title of at least 5 characters.');
  }
  if (!excerpt) {
    throw new ApiError(400, 'Please provide a short description/excerpt.');
  }
  if (!content || content.length < 20) {
    throw new ApiError(400, 'Article content must be at least 20 characters.');
  }
  if (!Blog.CATEGORIES.includes(category)) {
    throw new ApiError(400, `Category must be one of: ${Blog.CATEGORIES.join(', ')}`);
  }

  let coverImage = '';
  if (req.file) {
    coverImage = await uploadImage(req.file, 'covers');
  } else if (req.body.coverImage) {
    const candidate = String(req.body.coverImage).trim();
    if (/^https?:\/\//i.test(candidate) || candidate.startsWith('/uploads/')) {
      coverImage = candidate;
    } else {
      throw new ApiError(400, 'Cover image must be a valid HTTP(S) URL or an uploaded file.');
    }
  }

  const slug = await generateUniqueSlug(title);
  const readingTime = calculateReadingTime(content);

  const blog = await Blog.create({
    title,
    subtitle,
    slug,
    excerpt,
    content,
    coverImage,
    author: req.user._id,
    category,
    tags,
    status,
    readingTime,
    publishedAt: status === 'published' ? new Date() : null,
    isSample: false,
  });

  const populated = await blog.populate('author', 'name username profilePicture bio');

  await logActivity({
    actor: req.user,
    action: status === 'published' ? 'BLOG_PUBLISHED' : 'BLOG_CREATED',
    targetType: 'blog',
    targetId: blog._id,
    targetTitle: blog.title,
    summary:
      status === 'published'
        ? `${req.user.name} published "${blog.title}" (${blog.category}).`
        : `${req.user.name} created draft "${blog.title}" (${blog.category}).`,
    changes: [
      { field: 'status', from: '(new)', to: status },
      { field: 'category', from: '(new)', to: category },
    ],
  });

  res.status(201).json({
    success: true,
    message: status === 'published' ? 'Your story has been published!' : 'Draft saved privately.',
    blog: {
      ...populated.toJSON(),
      likeCount: 0,
      isLiked: false,
    },
  });
});

// PUT /api/blogs/:id
const updateBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }

  const blog = await Blog.findById(id);
  if (!blog) throw new ApiError(404, 'Article not found.');

  const isOwner = String(blog.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own articles.');
  }

  const beforeSnapshot = {
    title: blog.title,
    subtitle: blog.subtitle,
    excerpt: blog.excerpt,
    category: blog.category,
    status: blog.status,
    coverImage: blog.coverImage,
    tags: [...(blog.tags || [])],
    content: blog.content,
  };

  if (req.body.title !== undefined) {
    const title = String(req.body.title).trim();
    if (title.length < 5) throw new ApiError(400, 'Title must be at least 5 characters.');
    if (title !== blog.title) {
      blog.title = title;
      blog.slug = await generateUniqueSlug(title, blog._id);
    }
  }
  if (req.body.subtitle !== undefined) blog.subtitle = String(req.body.subtitle).trim();
  if (req.body.excerpt !== undefined) blog.excerpt = String(req.body.excerpt).trim();
  if (req.body.content !== undefined) {
    const content = String(req.body.content).trim();
    if (content.length < 20) throw new ApiError(400, 'Content must be at least 20 characters.');
    blog.content = content;
    blog.readingTime = calculateReadingTime(content);
  }
  if (req.body.category !== undefined) {
    if (!Blog.CATEGORIES.includes(req.body.category)) {
      throw new ApiError(400, 'Invalid category selected.');
    }
    blog.category = req.body.category;
  }
  if (req.body.tags !== undefined) {
    blog.tags = parseTags(req.body.tags);
  }
  const previousCover = blog.coverImage;
  if (req.file) {
    blog.coverImage = await uploadImage(req.file, 'covers');
  } else if (req.body.coverImage !== undefined) {
    const candidate = String(req.body.coverImage).trim();
    if (!candidate || /^https?:\/\//i.test(candidate) || candidate.startsWith('/uploads/')) {
      blog.coverImage = candidate;
    } else {
      throw new ApiError(400, 'Invalid cover image URL.');
    }
  }
  if (req.body.status === 'published' || req.body.status === 'draft') {
    if (blog.status !== 'published' && req.body.status === 'published' && !blog.publishedAt) {
      blog.publishedAt = new Date();
    }
    blog.status = req.body.status;
  }

  await blog.save();
  if (previousCover && previousCover !== blog.coverImage) {
    await deleteImageIfUnused(previousCover);
  }

  const changes = diffBlogChanges(beforeSnapshot, blog);
  if (changes.length > 0) {
    const justPublished = beforeSnapshot.status !== 'published' && blog.status === 'published';
    await logActivity({
      actor: req.user,
      action: justPublished ? 'BLOG_PUBLISHED' : 'BLOG_EDITED',
      targetType: 'blog',
      targetId: blog._id,
      targetTitle: blog.title,
      summary: justPublished
        ? `${req.user.name} published "${blog.title}".`
        : `${req.user.name} edited "${blog.title}" (${changes.map((c) => c.field).join(', ')}).`,
      changes,
    });
  }

  await blog.populate('author', 'name username profilePicture bio');

  res.json({
    success: true,
    message: blog.status === 'published' ? 'Article updated and live.' : 'Draft updated.',
    blog: {
      ...blog.toJSON(),
      likeCount: Array.isArray(blog.likes) ? blog.likes.length : 0,
    },
  });
});

// DELETE /api/blogs/:id
const deleteBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }

  const blog = await Blog.findById(id);
  if (!blog) throw new ApiError(404, 'Article not found.');

  const isOwner = String(blog.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own articles.');
  }

  const previousCover = blog.coverImage;
  const deletedTitle = blog.title;
  const deletedStatus = blog.status;
  await Comment.deleteMany({ blog: blog._id });
  await blog.deleteOne();
  if (previousCover) {
    await deleteImageIfUnused(previousCover);
  }

  await logActivity({
    actor: req.user,
    action: !isOwner && req.user.role === 'admin' ? 'ADMIN_BLOG_DELETED' : 'BLOG_DELETED',
    targetType: 'blog',
    targetId: id,
    targetTitle: deletedTitle,
    summary: `${req.user.name} deleted ${deletedStatus} blog "${deletedTitle}".`,
    changes: [{ field: 'status', from: deletedStatus, to: '(deleted)' }],
  });

  res.json({
    success: true,
    message: 'Article deleted permanently.',
  });
});

// POST /api/blogs/:id/like
const toggleLike = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid article ID.');
  }

  const blog = await Blog.findById(id);
  if (!blog || blog.status !== 'published') {
    throw new ApiError(404, 'Article not found.');
  }

  const userId = req.user._id;
  const alreadyLiked = blog.likes.some((uid) => String(uid) === String(userId));

  // Atomic update prevents duplicate likes even under concurrent requests
  const update = alreadyLiked
    ? { $pull: { likes: userId } }
    : { $addToSet: { likes: userId } };

  const updated = await Blog.findByIdAndUpdate(id, update, { new: true }).select('likes');

  res.json({
    success: true,
    liked: !alreadyLiked,
    likeCount: updated.likes.length,
  });
});

// POST /api/blogs/upload-image (inline editor image upload)
const uploadEditorImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }
  const url = await uploadImage(req.file, 'articles');
  res.status(201).json({
    success: true,
    url,
    message: 'Image uploaded successfully.',
  });
});

module.exports = {
  getBlogs,
  getCategorySummary,
  getMyBlogs,
  getBlogForEdit,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
  toggleLike,
  uploadEditorImage,
};
