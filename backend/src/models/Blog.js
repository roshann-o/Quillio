const mongoose = require('mongoose');

const CATEGORIES = [
  'Technology',
  'Travel',
  'Lifestyle',
  'Programming',
  'Photography',
  'Personal Stories',
  'Education',
];

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [240, 'Subtitle cannot exceed 240 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    excerpt: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
      maxlength: [400, 'Excerpt cannot exceed 400 characters'],
    },
    content: {
      type: String,
      required: [true, 'Article content is required'],
      minlength: [20, 'Article content must be at least 20 characters'],
    },
    coverImage: {
      type: String,
      default: '',
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: CATEGORIES,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      set: (arr) =>
        Array.isArray(arr)
          ? [...new Set(arr.map((t) => String(t).trim().toLowerCase().replace(/^#/, '')).filter(Boolean))].slice(0, 8)
          : [],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    readingTime: {
      type: Number,
      default: 1,
      min: 1,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isSample: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

blogSchema.virtual('likeCount').get(function () {
  return Array.isArray(this.likes) ? this.likes.length : 0;
});

blogSchema.index({ title: 'text', subtitle: 'text', excerpt: 'text', content: 'text', tags: 'text' });
blogSchema.index({ status: 1, createdAt: -1 });
blogSchema.index({ status: 1, category: 1, createdAt: -1 });
blogSchema.index({ status: 1, views: -1 });

const Blog = mongoose.model('Blog', blogSchema);
Blog.CATEGORIES = CATEGORIES;

module.exports = Blog;
