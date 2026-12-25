import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FilePenLine,
  Settings,
  Heart,
  Eye,
  Pencil,
  Trash2,
  ExternalLink,
  PenLine,
  Camera,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Avatar from '../components/Avatar';
import CategoryPill from '../components/CategoryPill';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatCount, formatDate } from '../utilities/format';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  useDocumentMeta({ title: 'Writer Dashboard' });
  const { user, updateUserState } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const fileRef = useRef(null);

  const [blogs, setBlogs] = useState([]);
  const [stats, setStats] = useState({ publishedCount: 0, draftCount: 0, totalLikes: 0, totalViews: 0 });
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    bio: user?.bio || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.profilePicture || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const setActiveTab = (tab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const fetchMyBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/blogs/my-blogs');
      setBlogs(data.blogs || []);
      setStats(data.stats || { publishedCount: 0, draftCount: 0, totalLikes: 0, totalViews: 0 });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyBlogs();
  }, [fetchMyBlogs]);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      username: user?.username || '',
      bio: user?.bio || '',
    });
    setAvatarPreview(user?.profilePicture || '');
  }, [user]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/blogs/${deleteTarget}`);
      toast.success('Article deleted.');
      setDeleteTarget(null);
      fetchMyBlogs();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append('name', profileForm.name.trim());
      fd.append('username', profileForm.username.trim().toLowerCase());
      fd.append('bio', profileForm.bio.trim());
      if (avatarFile) fd.append('profilePicture', avatarFile);

      const { data } = await api.put('/users/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUserState(data.user);
      setAvatarFile(null);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const published = blogs.filter((b) => b.status === 'published');
  const drafts = blogs.filter((b) => b.status === 'draft');

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'blogs', label: 'My Blogs', icon: FileText, badge: published.length },
    { id: 'drafts', label: 'Drafts', icon: FilePenLine, badge: drafts.length },
    { id: 'settings', label: 'Profile Settings', icon: Settings },
  ];

  const renderArticleTable = (list, emptyTitle, emptyDesc) => {
    if (loading) {
      return (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-2xl skeleton" />)}
        </div>
      );
    }
    if (list.length === 0) {
      return (
        <EmptyState
          title={emptyTitle}
          description={emptyDesc}
          actionLabel="Write a Story"
          actionTo="/write"
        />
      );
    }
    return (
      <div className="card-editorial overflow-hidden divide-y divide-border">
        {list.map((blog) => (
          <div
            key={blog._id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-canvas/40 transition-colors"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <CategoryPill category={blog.category} />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    blog.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {blog.status}
                </span>
                <span className="text-xs text-muted">{formatDate(blog.updatedAt || blog.createdAt)}</span>
              </div>
              <Link
                to={blog.status === 'published' ? `/blog/${blog.slug}` : `/edit/${blog._id}`}
                className="font-serif text-lg font-semibold text-ink hover:text-accent transition-colors line-clamp-1"
              >
                {blog.title}
              </Link>
              <div className="mt-1.5 flex items-center gap-4 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {formatCount(blog.views || 0)} views</span>
                <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {formatCount(blog.likeCount || 0)} likes</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {blog.status === 'published' && (
                <Link
                  to={`/blog/${blog.slug}`}
                  className="rounded-full border border-border bg-surface p-2 text-muted hover:text-ink hover:border-ink/30"
                  title="View live"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              )}
              <Link
                to={`/edit/${blog._id}`}
                className="rounded-full border border-border bg-surface p-2 text-muted hover:text-accent hover:border-accent/40"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setDeleteTarget(blog._id)}
                className="rounded-full border border-border bg-surface p-2 text-muted hover:text-red-600 hover:bg-red-50"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Writer'}`}
      subtitle="Manage your stories, drafts, and personal profile."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Published', value: stats.publishedCount, icon: FileText },
              { label: 'Private Drafts', value: stats.draftCount, icon: FilePenLine },
              { label: 'Total Likes', value: formatCount(stats.totalLikes), icon: Heart },
              { label: 'Total Views', value: formatCount(stats.totalViews), icon: Eye },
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

          {/* Quick Profile & CTA */}
          <div className="card-editorial p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <Avatar src={user?.profilePicture} name={user?.name} size="lg" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">{user?.name}</h2>
                <p className="text-xs text-accent">@{user?.username}</p>
                <p className="text-xs text-muted mt-1 line-clamp-1 max-w-md">
                  {user?.bio || 'Add a short bio in Profile Settings so readers get to know you.'}
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <Link to={`/profile/${user?.username}`} className="btn-secondary py-2 px-4 text-xs">
                Public Profile
              </Link>
              <Link to="/write" className="btn-primary py-2 px-4 text-xs">
                <PenLine className="h-3.5 w-3.5" /> Create Blog
              </Link>
            </div>
          </div>

          {/* Recent Articles */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">Recent Articles</h2>
              {blogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('blogs')}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  View all
                </button>
              )}
            </div>
            {renderArticleTable(
              blogs.slice(0, 5),
              'Your writing desk is ready',
              'Draft an outline or publish your very first essay to share it with the Quillio community.'
            )}
          </div>
        </div>
      )}

      {activeTab === 'blogs' && (
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink mb-5">Published Stories</h2>
          {renderArticleTable(
            published,
            'No published stories yet',
            'When you publish a draft, it will immediately appear on Explore and right here.'
          )}
        </div>
      )}

      {activeTab === 'drafts' && (
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink mb-5">Private Drafts</h2>
          {renderArticleTable(
            drafts,
            'No saved drafts',
            'Drafts remain completely private until you decide to hit Publish.'
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <form onSubmit={handleProfileSave} className="card-editorial p-6 sm:p-8 max-w-2xl space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-ink">Profile Settings</h2>

          <div className="flex items-center gap-5">
            <Avatar src={avatarPreview} name={profileForm.name} size="xl" />
            <div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-secondary py-2 px-4 text-xs"
              >
                <Camera className="h-3.5 w-3.5" /> Change Photo
              </button>
              <p className="text-[11px] text-muted mt-2">JPG, PNG, or WebP up to 5 MB.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setAvatarFile(file);
                    setAvatarPreview(URL.createObjectURL(file));
                  }
                }}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Username</label>
              <input
                type="text"
                required
                value={profileForm.username}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, username: e.target.value.toLowerCase().replace(/\s+/g, '') })
                }
                className="input-editorial"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Bio</label>
            <textarea
              rows={3}
              maxLength={300}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              placeholder="Tell readers a bit about what you write and care about..."
              className="input-editorial resize-none"
            />
            <p className="text-[11px] text-muted text-right mt-1">{profileForm.bio.length}/300</p>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary px-7">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete article?"
        message="This story and all its comments will be permanently removed."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
