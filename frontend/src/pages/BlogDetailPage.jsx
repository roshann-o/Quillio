import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageSquare,
  Clock,
  Eye,
  Flag,
  Pencil,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import Avatar from '../components/Avatar';
import CategoryPill from '../components/CategoryPill';
import MarkdownRenderer from '../components/MarkdownRenderer';
import ShareMenu from '../components/ShareMenu';
import CommentSection from '../components/CommentSection';
import BlogCard from '../components/BlogCard';
import ConfirmModal from '../components/ConfirmModal';
import ReportModal from '../components/ReportModal';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatCount, formatDate, resolveImageUrl } from '../utilities/format';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();

  const [blog, setBlog] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useDocumentMeta({
    title: blog?.title || 'Reading Story',
    description: blog?.excerpt || 'Read this story on Quillio.',
    image: blog?.coverImage ? resolveImageUrl(blog.coverImage) : undefined,
    type: 'article',
  });

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/blogs/${slug}`);
        if (!active) return;
        setBlog(data.blog);
        setRelated(data.related || []);
        setLiked(Boolean(data.blog.isLiked));
        setLikeCount(data.blog.likeCount || 0);
        setCommentCount(data.blog.commentCount || 0);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [slug]);

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      toast('Please sign in to like stories.', { icon: '💜' });
      return navigate('/login', { state: { from: `/blog/${slug}` } });
    }
    if (liking || !blog) return;
    setLiking(true);
    try {
      const { data } = await api.post(`/blogs/${blog._id}/like`);
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!blog) return;
    setDeleting(true);
    try {
      await api.delete(`/blogs/${blog._id}`);
      toast.success('Article deleted.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  };

  const handleCommentCount = useCallback((count) => {
    setCommentCount(count);
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 space-y-6">
        <div className="h-5 w-24 rounded-full skeleton" />
        <div className="h-12 w-full rounded-xl skeleton" />
        <div className="h-6 w-3/4 rounded-lg skeleton" />
        <div className="h-80 w-full rounded-2xl skeleton" />
        <div className="space-y-3 pt-4">
          <div className="h-4 w-full rounded skeleton" />
          <div className="h-4 w-11/12 rounded skeleton" />
          <div className="h-4 w-5/6 rounded skeleton" />
        </div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl font-semibold text-ink">Story not found</h1>
        <p className="mt-3 text-muted text-sm">
          {error || 'This essay may have been removed or is still a private draft.'}
        </p>
        <Link to="/explore" className="btn-primary mt-8">
          <ArrowLeft className="h-4 w-4" /> Back to Explore
        </Link>
      </div>
    );
  }

  const canManage = isAuthenticated && (String(blog.author?._id) === String(user?._id) || isAdmin);
  const authorUsername = blog.author?.username || blog.author?._id;

  return (
    <article className="pb-16">
      {/* Header */}
      <header className="mx-auto max-w-3xl px-4 sm:px-6 pt-10 sm:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <CategoryPill category={blog.category} to={`/explore?category=${encodeURIComponent(blog.category)}`} size="md" />
            {blog.status === 'draft' && (
              <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Private Draft
              </span>
            )}
            {blog.isSample && (
              <span className="rounded-full bg-surface border border-border px-3 py-1 text-xs font-medium text-muted">
                Editorial Sample
              </span>
            )}
          </div>

          {canManage && (
            <div className="flex items-center gap-2">
              <Link
                to={`/edit/${blog._id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Link>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          )}
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink leading-[1.12] tracking-[-0.025em]">
          {blog.title}
        </h1>

        {blog.subtitle && (
          <p className="mt-4 text-lg sm:text-xl text-muted leading-relaxed">
            {blog.subtitle}
          </p>
        )}

        {/* Author + Meta bar */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-7 border-b border-border">
          <Link to={`/profile/${authorUsername}`} className="flex items-center gap-3.5 group">
            <Avatar src={blog.author?.profilePicture} name={blog.author?.name} size="md" />
            <div>
              <p className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                {blog.author?.name}
              </p>
              <p className="text-xs text-muted flex flex-wrap items-center gap-2">
                <span>{formatDate(blog.publishedAt || blog.createdAt)}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {blog.readingTime || 1} min read
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {formatCount(blog.views || 0)} views
                </span>
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={liking || blog.status !== 'published'}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                liked
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border bg-surface text-ink hover:border-accent/40'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-accent' : ''}`} />
              <span>{formatCount(likeCount)}</span>
            </button>
            <ShareMenu title={blog.title} excerpt={blog.excerpt} />
          </div>
        </div>
      </header>

      {/* Cover Image */}
      {blog.coverImage && (
        <div className="mx-auto max-w-5xl px-4 sm:px-6 mt-8">
          <div className="overflow-hidden rounded-[22px] border border-border bg-surface shadow-card">
            <img
              src={resolveImageUrl(blog.coverImage)}
              alt={blog.title}
              className="w-full max-h-[560px] object-cover"
            />
          </div>
        </div>
      )}

      {/* Article Content */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 mt-12">
        <MarkdownRenderer content={blog.content} />

        {/* Tags */}
        {blog.tags?.length > 0 && (
          <div className="mt-12 flex flex-wrap gap-2">
            {blog.tags.map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${encodeURIComponent(tag)}`}
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-muted hover:border-accent hover:text-accent transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Bottom Engagement Bar */}
        <div className="mt-10 rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4 shadow-subtle">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={liking || blog.status !== 'published'}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                liked
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border bg-canvas text-ink hover:border-accent/40'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-accent' : ''}`} />
              {liked ? 'Liked' : 'Like'} ({formatCount(likeCount)})
            </button>
            <a
              href="#comments"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-canvas px-4 py-2 text-sm font-medium text-ink hover:border-ink/30"
            >
              <MessageSquare className="h-4 w-4 text-muted" />
              {commentCount}
            </a>
          </div>

          <div className="flex items-center gap-2">
            <ShareMenu title={blog.title} excerpt={blog.excerpt} />
            {isAuthenticated && !canManage && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            )}
          </div>
        </div>

        {/* Author Card */}
        <div className="mt-10 rounded-2xl border border-border bg-surface p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5 shadow-card">
          <Link to={`/profile/${authorUsername}`}>
            <Avatar src={blog.author?.profilePicture} name={blog.author?.name} size="lg" />
          </Link>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">Written by</p>
            <Link to={`/profile/${authorUsername}`}>
              <h3 className="font-serif text-2xl font-semibold text-ink hover:text-accent transition-colors">
                {blog.author?.name}
              </h3>
            </Link>
            <p className="text-sm text-muted mt-1 leading-relaxed">
              {blog.author?.bio || 'Writer on Quillio sharing stories, notes, and observations.'}
            </p>
          </div>
          <Link to={`/profile/${authorUsername}`} className="btn-secondary py-2 px-5 shrink-0">
            View Profile
          </Link>
        </div>

        {/* Comments */}
        {blog.status === 'published' && (
          <CommentSection blogId={blog._id} onCountChange={handleCommentCount} />
        )}
      </div>

      {/* Related Stories */}
      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-24 pt-14 border-t border-border">
          <h2 className="font-serif text-3xl font-semibold text-ink mb-8">More Stories to Read</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {related.map((item) => (
              <BlogCard key={item._id} blog={item} />
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Delete this story?"
        message="This action cannot be undone. Your story and all its responses will be permanently deleted."
        confirmLabel="Delete Permanently"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <ReportModal
        open={reportOpen}
        targetType="blog"
        targetId={blog._id}
        onClose={() => setReportOpen(false)}
      />
    </article>
  );
}
