import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, Heart, BookOpen, Settings, ArrowLeft } from 'lucide-react';
import Avatar from '../components/Avatar';
import BlogCard from '../components/BlogCard';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatCount, formatDate } from '../utilities/format';
import api from '../services/api';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ publishedCount: 0, totalLikes: 0, totalViews: 0 });
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useDocumentMeta({
    title: profile ? `${profile.name} (@${profile.username})` : 'Writer Profile',
    description: profile?.bio || 'Read stories published on Quillio.',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/users/${id}`);
        if (!active) return;
        setProfile(data.user);
        setStats(data.stats);
        setBlogs(data.blogs || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 space-y-8">
        <div className="h-48 rounded-3xl skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <div key={i} className="h-72 rounded-2xl skeleton" />)}
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink">Writer not found</h1>
        <p className="mt-2 text-sm text-muted">{error || 'This profile does not exist.'}</p>
        <Link to="/explore" className="btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" /> Explore Stories
        </Link>
      </div>
    );
  }

  const isOwnProfile = currentUser && String(currentUser._id) === String(profile._id);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Profile Header */}
      <div className="card-editorial p-7 sm:p-10 mb-14 flex flex-col md:flex-row items-start md:items-center gap-7">
        <Avatar src={profile.profilePicture} name={profile.name} size="xl" />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
              {profile.name}
            </h1>
            {profile.role === 'admin' && (
              <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                Editor
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-accent mt-1">@{profile.username}</p>
          <p className="mt-3 text-muted text-[15px] max-w-2xl leading-relaxed">
            {profile.bio || 'Independent writer sharing stories and perspectives on Quillio.'}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-6 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-accent" /> Joined {formatDate(profile.createdAt, { month: 'long', year: 'numeric' })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-accent" /> <strong className="text-ink">{stats.publishedCount}</strong> stories
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-accent" /> <strong className="text-ink">{formatCount(stats.totalLikes)}</strong> likes received
            </span>
          </div>
        </div>

        {isOwnProfile && (
          <Link to="/dashboard?tab=settings" className="btn-secondary py-2.5 px-5 shrink-0">
            <Settings className="h-4 w-4" /> Edit Profile
          </Link>
        )}
      </div>

      {/* Published stories */}
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mb-7">
          Published by {profile.name.split(' ')[0]}
        </h2>

        {blogs.length === 0 ? (
          <EmptyState
            title="No published stories yet"
            description={
              isOwnProfile
                ? 'Start your first draft and share it with the Quillio community.'
                : `${profile.name} hasn't published any stories yet.`
            }
            actionLabel={isOwnProfile ? 'Start Writing' : 'Explore Other Stories'}
            actionTo={isOwnProfile ? '/write' : '/explore'}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {blogs.map((blog) => (
              <BlogCard key={blog._id} blog={blog} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
