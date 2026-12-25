const express = require('express');
const {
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
} = require('../controllers/blogController');
const { getComments, addComment } = require('../controllers/commentController');
const { protect, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/categories/summary', getCategorySummary);
router.get('/my-blogs', protect, getMyBlogs);
router.get('/edit/:id', protect, getBlogForEdit);
router.post('/upload-image', protect, upload.single('image'), uploadEditorImage);

router.get('/', optionalAuth, getBlogs);
router.post('/', protect, upload.single('coverImage'), createBlog);

router.get('/:id/comments', getComments);
router.post('/:id/comments', protect, addComment);
router.post('/:id/like', protect, toggleLike);

router.put('/:id', protect, upload.single('coverImage'), updateBlog);
router.delete('/:id', protect, deleteBlog);
router.get('/:slug', optionalAuth, getBlogBySlug);

module.exports = router;
