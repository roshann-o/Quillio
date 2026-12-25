const express = require('express');
const { getRecommendedWriters, getUserProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/recommended', getRecommendedWriters);
router.put('/profile', protect, upload.single('profilePicture'), updateProfile);
router.get('/:id', getUserProfile);

module.exports = router;
