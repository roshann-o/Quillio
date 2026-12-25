import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2, Flag, Send } from 'lucide-react';
import Avatar from './Avatar';
import ReportModal from './ReportModal';
import ConfirmModal from './ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { formatRelativeDate } from '../utilities/format';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function CommentSection({ blogId, onCountChange }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  const fetchComments = useCallback(async () => {
    try {
      const { data } = await api.get(`/blogs/${blogId}/comments`);
      setComments(data.comments || []);
      onCountChange?.((data.comments || []).length);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [blogId, onCountChange]);

  useEffect(() => {
    if (blogId) fetchComments();
  }, [blogId, fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/blogs/${blogId}/comments`, { content: content.trim() });
      const next = [data.comment, ...comments];
      setComments(next);
      onCountChange?.(next.length);
      setContent('');
      toast.success('Your comment has been posted.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/comments/${deleteTarget}`);
      const next = comments.filter((c) => c._id !== deleteTarget);
      setComments(next);
      onCountChange?.(next.length);
      toast.success('Comment deleted.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <section id="comments" className="mt-16 pt-12 border-t border-border">
      <div className="flex items-center gap-2.5 mb-8">
        <MessageSquare className="h-5 w-5 text-accent" />
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
          Responses <span className="text-muted font-sans text-lg font-normal">({comments.length})</span>
        </h2>
      </div>

      {/* Add comment */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="card-editorial p-5 sm:p-6 mb-10">
          <div className="flex items-center gap-3 mb-3">
            <Avatar src={user?.profilePicture} name={user?.name} size="sm" />
            <span className="text-sm font-medium text-ink">Share your perspective</span>
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a thoughtful response..."
            className="input-editorial resize-none bg-canvas/50"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting || content.trim().length < 2}
              className="btn-primary py-2 px-5"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Posting...' : 'Post Response'}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-border bg-accent-soft/60 p-6 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium text-ink">Join the conversation</p>
            <p className="text-sm text-muted">Sign in to leave a response and connect with this author.</p>
          </div>
          <Link to="/login" className="btn-primary py-2 px-5 shrink-0">Sign In</Link>
        </div>
      )}

      {/* Comment list */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl skeleton" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted py-6 text-center rounded-2xl border border-dashed border-border bg-surface/60">
          No responses yet. Be the first to share a thoughtful note.
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => {
            const canDelete =
              isAuthenticated && (String(comment.author?._id) === String(user?._id) || isAdmin);
            return (
              <div key={comment._id} className="card-editorial p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <Link
                    to={`/profile/${comment.author?.username || comment.author?._id}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar src={comment.author?.profilePicture} name={comment.author?.name} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-ink flex items-center gap-2">
                        {comment.author?.name}
                        {comment.author?.role === 'admin' && (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                            Editor
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted">{formatRelativeDate(comment.createdAt)}</p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1">
                    {isAuthenticated && !canDelete && (
                      <button
                        type="button"
                        onClick={() => setReportTarget(comment._id)}
                        title="Report comment"
                        className="rounded-full p-2 text-muted hover:bg-canvas hover:text-ink"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(comment._id)}
                        title="Delete comment"
                        className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-[15px] text-ink/90 leading-relaxed whitespace-pre-line">
                  {comment.content}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete response?"
        message="This comment will be permanently removed from the conversation."
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ReportModal
        open={Boolean(reportTarget)}
        targetType="comment"
        targetId={reportTarget}
        onClose={() => setReportTarget(null)}
      />
    </section>
  );
}
