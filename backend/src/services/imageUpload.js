const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const ApiError = require('../utilities/ApiError');

const ALLOWED_EXTS = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

if (env.cloudinary.configured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `quillio/${folder}`,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url) {
          return reject(new Error('Cloudinary upload returned no secure URL.'));
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

function saveBufferLocally(file) {
  const uploadDir = path.resolve(__dirname, '../../uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const safeExt = ALLOWED_EXTS[file.mimetype] || '.jpg';
  const filename = `quillio-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
  return `/uploads/${filename}`;
}

/**
 * Uploads an image file (Multer memoryStorage file object) to Cloudinary.
 * Falls back to local disk ONLY in non-production when Cloudinary is not configured.
 */
async function uploadImage(file, folder = 'general') {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'Please select a valid image file to upload.');
  }

  if (env.cloudinary.configured) {
    try {
      return await uploadBufferToCloudinary(file.buffer, folder);
    } catch (err) {
      console.error('[UPLOAD] Cloudinary upload failed:', err.message);
      throw new ApiError(502, 'Could not upload image right now. Please try again.');
    }
  }

  if (env.nodeEnv === 'production') {
    throw new ApiError(
      500,
      'Cloud image storage is not configured. Please set CLOUDINARY_* environment variables.'
    );
  }

  return saveBufferLocally(file);
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts a Cloudinary public_id ONLY if the URL belongs to this app's
 * configured Cloudinary cloud AND sits inside the dedicated "quillio/" folder.
 * Returns null for Unsplash, external URLs, local /uploads/ paths, or other clouds.
 */
function extractCloudinaryPublicId(url) {
  if (!url || typeof url !== 'string' || !env.cloudinary.configured) return null;
  const trimmed = url.trim();
  const expectedPrefix = `https://res.cloudinary.com/${env.cloudinary.cloudName}/`;
  if (!trimmed.startsWith(expectedPrefix)) return null;

  const match = trimmed.match(/\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(quillio\/.+?)\.[a-zA-Z0-9]+(?:\?.*)?$/);
  return match ? match[1] : null;
}

/**
 * Checks whether ANY blog cover, blog Markdown content, or user avatar still references this URL.
 * Requires models lazily to avoid circular imports.
 */
async function isImageStillReferenced(url) {
  if (!url) return false;
  const Blog = require('../models/Blog');
  const User = require('../models/User');
  const safeUrlRegex = new RegExp(escapeRegex(url));

  const [blogMatch, userMatch] = await Promise.all([
    Blog.exists({
      $or: [{ coverImage: url }, { content: safeUrlRegex }],
    }),
    User.exists({ profilePicture: url }),
  ]);

  return Boolean(blogMatch || userMatch);
}

/**
 * Safely deletes a previously stored Cloudinary image AFTER a MongoDB update/delete succeeds.
 * - Ignores non-Cloudinary URLs, external URLs, and local /uploads/ backups.
 * - Skips deletion if any database document still references the URL.
 * - Never throws — logs failures gracefully so MongoDB operations are never corrupted.
 */
async function deleteImageIfUnused(previousUrl) {
  try {
    const publicId = extractCloudinaryPublicId(previousUrl);
    if (!publicId) return { deleted: false, reason: 'not-managed-cloudinary-url' };

    const referenced = await isImageStillReferenced(previousUrl.trim());
    if (referenced) {
      return { deleted: false, reason: 'still-referenced' };
    }

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });

    if (result?.result === 'ok') {
      return { deleted: true, publicId };
    }

    console.warn(`[UPLOAD] Cloudinary cleanup returned "${result?.result}" for ${publicId}`);
    return { deleted: false, reason: result?.result || 'unknown', publicId };
  } catch (err) {
    console.warn('[UPLOAD] Cloudinary cleanup failed gracefully:', err.message);
    return { deleted: false, reason: 'error', error: err.message };
  }
}

module.exports = {
  uploadImage,
  deleteImageIfUnused,
  extractCloudinaryPublicId,
  ALLOWED_EXTS,
};
