const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'BLOG_CREATED',
  'BLOG_PUBLISHED',
  'BLOG_EDITED',
  'BLOG_DELETED',
  'ADMIN_BLOG_DELETED',
  'BLOG_FEATURED_TOGGLED',
  'COMMENT_DELETED',
  'ADMIN_COMMENT_DELETED',
  'USER_ROLE_CHANGED',
  'USER_SUSPENDED',
  'USER_REACTIVATED',
  'REPORT_UPDATED',
  'ADMIN_PROMOTED',
];

const changeItemSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    from: { type: String, default: '' },
    to: { type: String, default: '' },
  },
  { _id: false }
);

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    actorName: { type: String, required: true, trim: true },
    actorUsername: { type: String, default: '', trim: true },
    actorRole: { type: String, default: 'system', trim: true },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['blog', 'user', 'comment', 'report', 'system'],
      required: true,
      index: true,
    },
    targetId: { type: String, default: '' },
    targetTitle: { type: String, default: '', trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    changes: { type: [changeItemSchema], default: [] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
AuditLog.AUDIT_ACTIONS = AUDIT_ACTIONS;

module.exports = AuditLog;
