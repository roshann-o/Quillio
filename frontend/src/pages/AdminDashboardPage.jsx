import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Users,
  FileText,
  MessageSquare,
  Flag,
  Star,
  Trash2,
  Shield,
  Ban,
  CheckCircle2,
  Eye,
  Heart,
  Mail,
  History,
  Search,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import Avatar from '../components/Avatar';
import CategoryPill from '../components/CategoryPill';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatCount, formatDate } from '../utilities/format';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  useDocumentMeta({ title: 'Admin Dashboard' });
  const { user: currentUser } = useAuth();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [categoryAnalytics, setCategoryAnalytics] = useState([]);
  const [popularBlogs, setPopularBlogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [comments, setComments] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [blogFilter, setBlogFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, blogsRes, commentsRes, reportsRes, auditRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/blogs'),
        api.get('/admin/comments'),
        api.get('/admin/reports'),
        api.get('/admin/audit-logs?limit=150'),
      ]);
      setStats(statsRes.data.stats);
      setCategoryAnalytics(statsRes.data.categoryAnalytics || []);
      setPopularBlogs(statsRes.data.popularBlogs || []);
      setUsers(usersRes.data.users || []);
      setBlogs(blogsRes.data.blogs || []);
      setComments(commentsRes.data.comments || []);
      setReports(reportsRes.data.reports || []);
      setAuditLogs(auditRes.data.logs || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleUserActive = async (targetUser) => {
    try {
      await api.patch(`/admin/users/${targetUser._id}`, { isActive: !targetUser.isActive });
      toast.success(targetUser.isActive ? 'User suspended.' : 'User reactivated.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    try {
      await api.patch(`/admin/users/${targetUser._id}`, { role: nextRole });
      toast.success(`Role updated to ${nextRole}.`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleFeatured = async (blogId) => {
    try {
      const { data } = await api.patch(`/admin/blogs/${blogId}/featured`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReportStatus = async (reportId, status) => {
    try {
      const { data } = await api.patch(`/admin/reports/${reportId}`, { status });
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const executeConfirm = async () => {
    if (!confirm) return;
    try {
      if (confirm.type === 'blog') {
        await api.delete(`/admin/blogs/${confirm.id}`);
        toast.success('Article removed.');
      } else if (confirm.type === 'comment') {
        await api.delete(`/admin/comments/${confirm.id}`);
        toast.success('Comment removed.');
      }
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const openReportCount = reports.filter((r) => r.status === 'open').length;

  const filteredBlogs = blogs.filter((b) => (blogFilter === 'all' ? true : b.status === blogFilter));

  const filteredAuditLogs = auditLogs.filter((log) => {
    if (auditActionFilter && log.action !== auditActionFilter) return false;
    if (auditSearch.trim()) {
      const q = auditSearch.trim().toLowerCase();
      return (
        (log.actorName || '').toLowerCase().includes(q) ||
        (log.actorUsername || '').toLowerCase().includes(q) ||
        (log.targetTitle || '').toLowerCase().includes(q) ||
        (log.summary || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const navItems = [
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users, badge: users.length },
    { id: 'blogs', label: 'All Blogs', icon: FileText, badge: blogs.length },
    { id: 'comments', label: 'Comments', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: Flag, badge: openReportCount },
    { id: 'audit', label: 'Audit Log', icon: History, badge: auditLogs.length },
  ];

  return (
    <DashboardLayout
      title="Admin & Moderation"
      subtitle="Platform analytics, user management, and editorial quality control."
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-2xl skeleton" />)}
        </div>
      ) : (
        <>
          {tab === 'overview' && stats && (
            <div className="space-y-8">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {[
                  { label: 'Total Users', value: stats.totalUsers, icon: Users },
                  { label: 'Published Articles', value: `${stats.publishedBlogs} / ${stats.totalBlogs}`, icon: FileText },
                  { label: 'Total Views', value: formatCount(stats.totalViews), icon: Eye },
                  { label: 'Total Likes', value: formatCount(stats.totalLikes), icon: Heart },
                  { label: 'Total Comments', value: stats.totalComments, icon: MessageSquare },
                  { label: 'Open Reports', value: stats.openReports, icon: Flag },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="card-editorial p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-medium text-muted">{label}</span>
                      <span className="h-8 w-8 rounded-xl bg-accent-soft text-accent inline-flex items-center justify-center">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="font-serif text-3xl font-semibold text-ink">{value}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted px-1">
                <Mail className="h-3.5 w-3.5 text-accent" />
                <span><strong className="text-ink">{stats.totalSubscribers}</strong> newsletter subscribers</span>
              </div>

              {/* Engagement Analytics Chart */}
              <div className="card-editorial p-6 sm:p-8">
                <h2 className="font-serif text-2xl font-semibold text-ink mb-1">
                  Views by Category
                </h2>
                <p className="text-xs text-muted mb-6">Live readership distribution across published articles.</p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryAnalytics} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9E6DF" vertical={false} />
                      <XAxis dataKey="category" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '14px',
                          border: '1px solid #E9E6DF',
                          boxShadow: '0 8px 24px rgba(25,25,25,0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="views" name="Views" fill="#7665D8" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Popular Articles */}
              <div className="card-editorial overflow-hidden">
                <div className="px-6 py-5 border-b border-border">
                  <h2 className="font-serif text-2xl font-semibold text-ink">Top Performing Articles</h2>
                </div>
                <div className="divide-y divide-border">
                  {popularBlogs.map((b, idx) => (
                    <div key={b._id} className="px-6 py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-serif text-xl font-semibold text-border w-6 text-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <Link
                            to={`/blog/${b.slug}`}
                            className="font-medium text-sm text-ink hover:text-accent truncate block"
                          >
                            {b.title}
                          </Link>
                          <p className="text-xs text-muted">
                            {b.author?.name} • {b.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted shrink-0">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" /> {formatCount(b.views)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" /> {formatCount(b.likeCount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card-editorial overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-canvas/60 text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">User</th>
                    <th className="px-4 py-3.5 font-semibold">Role</th>
                    <th className="px-4 py-3.5 font-semibold">Joined</th>
                    <th className="px-4 py-3.5 font-semibold">Activity</th>
                    <th className="px-4 py-3.5 font-semibold">Last Active</th>
                    <th className="px-4 py-3.5 font-semibold">Status</th>
                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u) => {
                    const isSelf = String(u._id) === String(currentUser?._id);
                    return (
                      <tr key={u._id} className="hover:bg-canvas/30">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar src={u.profilePicture} name={u.name} size="sm" />
                            <div>
                              <p className="font-medium text-ink">{u.name}</p>
                              <p className="text-xs text-muted">@{u.username} • {u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              u.role === 'admin' ? 'bg-accent-soft text-accent' : 'bg-canvas text-muted'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-muted whitespace-nowrap">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-4 py-4 text-xs text-muted whitespace-nowrap">
                          <span className="font-medium text-ink">{u.publishedCount ?? u.blogCount}</span> pub •{' '}
                          <span>{u.draftCount ?? 0}</span> draft •{' '}
                          <span>{u.commentCount ?? 0}</span> cmt •{' '}
                          <span>{formatCount(u.totalLikes ?? 0)}</span> likes
                        </td>
                        <td className="px-4 py-4 text-xs text-muted whitespace-nowrap">
                          {formatDate(u.lastActivityAt || u.createdAt)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isSelf ? (
                            <span className="text-xs text-muted">You</span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleUserRole(u)}
                                title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                                className="rounded-full border border-border bg-surface p-2 text-muted hover:text-accent hover:border-accent/40"
                              >
                                <Shield className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserActive(u)}
                                title={u.isActive ? 'Suspend user' : 'Activate user'}
                                className="rounded-full border border-border bg-surface p-2 text-muted hover:text-red-600 hover:bg-red-50"
                              >
                                {u.isActive ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'blogs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${blogs.length})` },
                  { id: 'published', label: `Published (${blogs.filter((b) => b.status === 'published').length})` },
                  { id: 'draft', label: `Drafts (${blogs.filter((b) => b.status === 'draft').length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBlogFilter(f.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                      blogFilter === f.id
                        ? 'bg-ink text-white border-ink'
                        : 'bg-surface text-muted border-border hover:border-ink/30 hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="card-editorial divide-y divide-border overflow-hidden">
                {filteredBlogs.length === 0 ? (
                  <p className="p-10 text-center text-sm text-muted">No stories match this filter.</p>
                ) : (
                  filteredBlogs.map((b) => (
                <div key={b._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-canvas/30">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <CategoryPill category={b.category} />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          b.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.isSample && (
                        <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] text-muted border border-border">
                          Sample
                        </span>
                      )}
                      <span className="text-xs text-muted">{formatDate(b.createdAt)}</span>
                    </div>
                    <Link to={`/blog/${b.slug}`} className="font-serif text-lg font-semibold text-ink hover:text-accent line-clamp-1">
                      {b.title}
                    </Link>
                    <p className="text-xs text-muted mt-0.5">
                      By {b.author?.name} • {formatCount(b.views)} views • {formatCount(b.likeCount)} likes
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(b._id)}
                      title={b.isFeatured ? 'Remove featured' : 'Mark featured'}
                      className={`rounded-full border p-2 transition-colors ${
                        b.isFeatured
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-border bg-surface text-muted hover:text-accent'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${b.isFeatured ? 'fill-accent' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirm({
                          type: 'blog',
                          id: b._id,
                          title: 'Delete article?',
                          message: `Permanently remove "${b.title}" and all its comments?`,
                        })
                      }
                      className="rounded-full border border-border bg-surface p-2 text-muted hover:text-red-600 hover:bg-red-50"
                      title="Delete article"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'comments' && (
            <div className="card-editorial divide-y divide-border overflow-hidden">
              {comments.length === 0 ? (
                <p className="p-10 text-center text-sm text-muted">No comments to moderate.</p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-muted mb-1">
                        <strong className="text-ink">{c.author?.name}</strong> on{' '}
                        <Link to={`/blog/${c.blog?.slug}`} className="text-accent hover:underline">
                          {c.blog?.title || 'Deleted article'}
                        </Link>{' '}
                        • {formatDate(c.createdAt)}
                      </p>
                      <p className="text-sm text-ink leading-relaxed">{c.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirm({
                          type: 'comment',
                          id: c._id,
                          title: 'Delete comment?',
                          message: 'This comment will be permanently removed from the platform.',
                        })
                      }
                      className="rounded-full border border-border bg-surface p-2 text-muted hover:text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="card-editorial divide-y divide-border overflow-hidden">
              {reports.length === 0 ? (
                <p className="p-10 text-center text-sm text-muted">All clear — no reported content right now.</p>
              ) : (
                reports.map((r) => (
                  <div key={r._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            r.status === 'open'
                              ? 'bg-amber-100 text-amber-800'
                              : r.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-canvas text-muted'
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="text-xs font-semibold text-ink">{r.reason}</span>
                        <span className="text-xs text-muted capitalize">({r.targetType})</span>
                      </div>
                      <p className="text-sm text-ink">
                        {r.blog ? (
                          <Link to={`/blog/${r.blog.slug}`} className="text-accent hover:underline font-medium">
                            {r.blog.title}
                          </Link>
                        ) : (
                          'Reported item'
                        )}
                      </p>
                      {r.details && <p className="text-xs text-muted mt-1">{r.details}</p>}
                      <p className="text-[11px] text-muted mt-1">
                        Reported by {r.reporter?.name || 'User'} • {formatDate(r.createdAt)}
                      </p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReportStatus(r._id, 'resolved')}
                          className="btn-primary py-1.5 px-4 text-xs"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportStatus(r._id, 'dismissed')}
                          className="btn-secondary py-1.5 px-4 text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search by actor, blog title, or action summary..."
                    className="input-editorial rounded-full pl-10 py-2.5 text-xs"
                  />
                </div>
                <select
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="input-editorial rounded-full py-2.5 text-xs sm:w-56"
                  aria-label="Filter audit logs by action"
                >
                  <option value="">All Actions</option>
                  {[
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
                  ].map((act) => (
                    <option key={act} value={act}>
                      {act.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="card-editorial divide-y divide-border overflow-hidden">
                {filteredAuditLogs.length === 0 ? (
                  <p className="p-10 text-center text-sm text-muted">
                    No activity audit entries recorded yet. New blog creations, edits, deletions, and admin actions will appear here automatically.
                  </p>
                ) : (
                  filteredAuditLogs.map((log) => (
                    <div key={log._id} className="p-5 space-y-2 hover:bg-canvas/30">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5242B0]">
                            {log.action.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs font-medium text-ink">
                            {log.actorName}
                            {log.actorUsername && <span className="text-muted"> (@{log.actorUsername})</span>}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted">
                          {new Date(log.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-ink/90">{log.summary}</p>
                      {Array.isArray(log.changes) && log.changes.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {log.changes.map((c, idx) => (
                            <span
                              key={`${log._id}-${c.field}-${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 py-1 text-[11px] text-muted"
                            >
                              <strong className="text-ink">{c.field}:</strong>
                              <span className="line-through opacity-75">{c.from}</span>
                              <span>→</span>
                              <span className="text-ink">{c.to}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirm)}
        title={confirm?.title || ''}
        message={confirm?.message || ''}
        confirmLabel="Delete"
        danger
        onConfirm={executeConfirm}
        onCancel={() => setConfirm(null)}
      />
    </DashboardLayout>
  );
}
