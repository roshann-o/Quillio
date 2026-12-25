/**
 * Secure one-time CLI bootstrap script to promote an EXISTING registered user to admin.
 * There is intentionally NO public HTTP endpoint for promoting accounts to admin.
 *
 * Usage (from backend/):
 *   node src/scripts/promoteAdmin.js your-registered-email@example.com
 *   OR set ADMIN_EMAIL in env and run:
 *   npm run promote-admin
 */
const validator = require('validator');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { logActivity } = require('../services/auditLogger');

(async () => {
  const rawEmail = process.argv[2] || process.env.ADMIN_EMAIL || '';
  const email = String(rawEmail).trim().toLowerCase();

  if (!email || !validator.isEmail(email)) {
    console.error('Usage: node src/scripts/promoteAdmin.js <registered-email>');
    console.error('Provide a valid email address belonging to an existing registered Quillio user.');
    process.exit(1);
  }

  let connected = false;
  try {
    await connectDB();
    connected = true;

    const user = await User.findOne({ email });
    if (!user) {
      console.error(`No registered user found with that email. Register the account on Quillio first.`);
      process.exit(1);
    }

    const previousRole = user.role;
    const previousActive = user.isActive;

    if (user.role === 'admin' && user.isActive) {
      console.log(`Account "${user.name}" (@${user.username}) is already an active administrator.`);
      return;
    }

    user.role = 'admin';
    user.isActive = true;
    await user.save();

    const changes = [];
    if (previousRole !== 'admin') changes.push({ field: 'role', from: previousRole, to: 'admin' });
    if (!previousActive) changes.push({ field: 'isActive', from: 'false', to: 'true' });

    await logActivity({
      actorName: 'Admin Bootstrap CLI',
      actorUsername: 'system-cli',
      actorRole: 'system',
      action: 'ADMIN_PROMOTED',
      targetType: 'user',
      targetId: user._id,
      targetTitle: `${user.name} (@${user.username})`,
      summary: `Promoted ${user.name} (@${user.username}) to administrator via one-time backend CLI.`,
      changes,
    });

    console.log(`SUCCESS: "${user.name}" (@${user.username}) is now an active administrator.`);
  } catch (err) {
    console.error('PROMOTE ADMIN FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    if (connected) await disconnectDB();
  }
})();
