const AuditLog = require('../models/AuditLog');

function formatValue(val) {
  if (val === undefined || val === null) return '(empty)';
  if (Array.isArray(val)) return val.length ? val.join(', ') : '(none)';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  const str = String(val).trim();
  if (!str) return '(empty)';
  return str.length > 140 ? `${str.slice(0, 137)}...` : str;
}

/**
 * Computes a concise, readable diff between two blog snapshots before and after editing.
 */
function diffBlogChanges(before, after) {
  const changes = [];
  const simpleFields = ['title', 'subtitle', 'excerpt', 'category', 'status', 'coverImage'];

  for (const field of simpleFields) {
    const prev = before[field] ?? '';
    const next = after[field] ?? '';
    if (String(prev) !== String(next)) {
      changes.push({
        field,
        from: formatValue(prev),
        to: formatValue(next),
      });
    }
  }

  const prevTags = Array.isArray(before.tags) ? [...before.tags].sort().join(', ') : '';
  const nextTags = Array.isArray(after.tags) ? [...after.tags].sort().join(', ') : '';
  if (prevTags !== nextTags) {
    changes.push({
      field: 'tags',
      from: prevTags || '(none)',
      to: nextTags || '(none)',
    });
  }

  if (String(before.content || '') !== String(after.content || '')) {
    const prevLen = String(before.content || '').length;
    const nextLen = String(after.content || '').length;
    changes.push({
      field: 'content',
      from: `${prevLen} chars`,
      to: `${nextLen} chars`,
    });
  }

  return changes;
}

/**
 * Records an activity audit log entry without ever throwing or disrupting the main request.
 */
async function logActivity({
  actor = null,
  actorName = 'System',
  actorUsername = '',
  actorRole = 'system',
  action,
  targetType,
  targetId = '',
  targetTitle = '',
  summary,
  changes = [],
}) {
  try {
    await AuditLog.create({
      actor: actor?._id || actor || null,
      actorName: actor?.name || actorName,
      actorUsername: actor?.username || actorUsername,
      actorRole: actor?.role || actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      targetTitle: String(targetTitle || '').slice(0, 180),
      summary: String(summary || action).slice(0, 400),
      changes: Array.isArray(changes) ? changes : [],
    });
  } catch (err) {
    console.warn('[AUDIT] Failed to record activity log:', err.message);
  }
}

module.exports = { logActivity, diffBlogChanges };
