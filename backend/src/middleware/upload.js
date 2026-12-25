const multer = require('multer');
const path = require('path');
const env = require('../config/env');
const ApiError = require('../utilities/ApiError');
const { ALLOWED_EXTS } = require('../services/imageUpload');

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedExtList = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  if (!ALLOWED_EXTS[file.mimetype] || !allowedExtList.includes(ext)) {
    return cb(new ApiError(400, 'Only JPG, PNG, WebP, and GIF image files are allowed.'), false);
  }
  cb(null, true);
};

// Keep uploads in memory so they stream directly to Cloudinary without leaving temp files on disk
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: env.maxUploadSizeMb * 1024 * 1024,
  },
});

module.exports = upload;
