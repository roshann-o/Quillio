const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  clientUrl: process.env.CLIENT_URL || (nodeEnv === 'production' ? '' : 'http://localhost:5173'),
  mongoUri: process.env.MONGODB_URI || '',
  useMemoryDb: nodeEnv === 'production' ? false : String(process.env.USE_MEMORY_DB || '').toLowerCase() === 'true',
  // Never auto-seed sample data in production
  autoSeed: nodeEnv === 'production' ? false : String(process.env.AUTO_SEED || 'true').toLowerCase() === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_fallback_secret_change_in_env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 5,
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    get configured() {
      return Boolean(this.cloudName && this.apiKey && this.apiSecret);
    },
  },
};

if (env.nodeEnv === 'production') {
  const rawSecret = process.env.JWT_SECRET || '';
  const looksPlaceholder = /change_me|replace_with|dev_only|fallback/i.test(rawSecret);
  if (!rawSecret || rawSecret.length < 32 || looksPlaceholder) {
    console.error('FATAL: JWT_SECRET must be a strong, non-placeholder random string (32+ chars) in production.');
    process.exit(1);
  }
  if (!env.clientUrl) {
    console.warn('[WARN] CLIENT_URL is not set in production. Browser CORS requests will be blocked until CLIENT_URL is configured.');
  }
  if (!env.cloudinary.configured) {
    console.warn('[WARN] CLOUDINARY_* variables are not fully set in production. Image uploads will fail until configured.');
  }
}

module.exports = env;
