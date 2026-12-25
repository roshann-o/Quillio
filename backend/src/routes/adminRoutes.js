const express = require('express');
const {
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
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);
router.get('/blogs', getAllBlogs);
router.patch('/blogs/:id/featured', toggleFeaturedBlog);
router.delete('/blogs/:id', deleteBlogAsAdmin);
router.get('/comments', getAllComments);
router.delete('/comments/:id', deleteCommentAsAdmin);
router.get('/reports', getReports);
router.patch('/reports/:id', updateReportStatus);
router.get('/audit-logs', getAuditLogs);

module.exports = router;
