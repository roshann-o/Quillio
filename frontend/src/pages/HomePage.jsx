import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PenLine, Sparkles, TrendingUp, BookOpen } from 'lucide-react';
import BlogCard from '../components/BlogCard';
import Avatar from '../components/Avatar';
import NewsletterBanner from '../components/NewsletterBanner';
import { BlogCardSkeleton, FeaturedSkeleton } from '../components/Skeletons';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { CATEGORY_META } from '../utilities/constants';
import { formatCount } from '../utilities/format';
import api from '../services/api';

export default function HomePage() {
  useDocumentMeta({
    title: '',
    description:
      'Discover ideas, share experiences and explore stories from people who see the world differently on Quillio.',
  });

  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [latest, setLatest] = useState([]);
  const [categories, setCategories] = useState([]);
  const [writers, setWriters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      setError('');
      try {
        const [featRes, trendRes, latestRes, catRes, writerRes] = await Promise.all([
          api.get('/blogs?featured=true&limit=3'),
          api.get('/blogs?sort=popular&limit=4'),
          api.get('/blogs?sort=newest&limit=6'),
          api.get('/blogs/categories/summary'),
          api.get('/users/recommended?limit=4'),
        ]);
        if (!active) return;
        setFeatured(featRes.data.blogs || []);
        setTrending(trendRes.data.blogs || []);
        setLatest(latestRes.data.blogs || []);
        setCategories(catRes.data.categories || []);
        setWriters(writerRes.data.writers || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => { active = false; };
  }, []);

  const heroFeatured = featured[0] || latest[0];
  const secondaryFeatured = featured.slice(1, 3);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="pointer-events-none absolute top-0 right-1/4 h-96 w-96 rounded-full bg-accent-soft/70 blur-3xl -z-10" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-muted shadow-subtle mb-7">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Every idea deserves a story.
            </span>

            <h1 className="font-serif text-[2.9rem] sm:text-6xl lg:text-[4.4rem] font-semibold text-ink leading-[1.06] tracking-[-0.03em]">
              Your thoughts.{' '}
              <span className="italic font-medium text-accent">Beautifully</span> written.
            </h1>

            <p className="mt-6 mx-auto max-w-xl text-base sm:text-lg text-muted leading-relaxed">
              Discover ideas, share experiences and explore stories from people who see the world
              differently.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link to="/explore" className="btn-primary px-8 py-3.5 text-sm w-full sm:w-auto">
                Explore Stories <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/write" className="btn-secondary px-8 py-3.5 text-sm w-full sm:w-auto">
                <PenLine className="h-4 w-4 text-accent" /> Start Writing
              </Link>
            </div>
          </div>

          {/* Subtle Editorial Metrics Strip */}
          <div className="mt-16 pt-8 border-t border-border/80 max-w-3xl mx-auto grid grid-cols-3 gap-6 text-center">
            <div>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                {categories.length || 7}
              </p>
              <p className="text-xs sm:text-sm text-muted mt-1">Curated Topics</p>
            </div>
            <div>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                {latest.length > 0 ? `${categories.reduce((s, c) => s + c.count, 0)}+` : '10+'}
              </p>
              <p className="text-xs sm:text-sm text-muted mt-1">Published Essays</p>
            </div>
            <div>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                {writers.length || 4}
              </p>
              <p className="text-xs sm:text-sm text-muted mt-1">Featured Voices</p>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            Could not load stories right now: {error}. Make sure the Quillio backend API is running.
          </div>
        </div>
      )}

      {/* Featured Story */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-2">
              Editors&apos; Pick
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.02em]">
              Featured Stories
            </h2>
          </div>
          <Link to="/explore" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-accent transition-colors">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <FeaturedSkeleton />
        ) : heroFeatured ? (
          <div className="space-y-8">
            <BlogCard blog={heroFeatured} variant="featured" />
            {secondaryFeatured.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {secondaryFeatured.map((blog) => (
                  <BlogCard key={blog._id} blog={blog} />
                ))}
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Trending + Popular Categories split */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Trending */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="h-5 w-5 text-accent" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Trending on Quillio
              </h2>
            </div>

            <div className="card-editorial p-6">
              {loading ? (
                <div className="space-y-5">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-20 rounded-xl skeleton" />
                  ))}
                </div>
              ) : (
                trending.map((blog) => (
                  <BlogCard key={blog._id} blog={blog} variant="compact" />
                ))
              )}
            </div>
          </div>

          {/* Popular Categories */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Popular Topics
              </h2>
              <Link to="/categories" className="text-xs font-medium text-accent hover:underline">
                Browse all
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {categories.slice(0, 6).map((cat) => {
                const meta = CATEGORY_META[cat.name];
                return (
                  <Link
                    key={cat.name}
                    to={`/explore?category=${encodeURIComponent(cat.name)}`}
                    className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-4 flex items-center gap-3.5 transition-all hover:shadow-card hover:border-accent/40"
                  >
                    <img
                      src={meta?.image}
                      alt={cat.name}
                      className="h-12 w-12 rounded-xl object-cover shrink-0 transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate group-hover:text-accent transition-colors">
                        {cat.name}
                      </p>
                      <p className="text-xs text-muted">{cat.count} {cat.count === 1 ? 'story' : 'stories'}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recently Published */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-24">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted mb-2 inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-accent" /> Fresh From Our Writers
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.02em]">
              Recently Published
            </h2>
          </div>
          <Link to="/explore?sort=newest" className="btn-secondary py-2 px-5 text-xs sm:text-sm">
            Explore More <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {loading
            ? [1, 2, 3, 4, 5, 6].map((i) => <BlogCardSkeleton key={i} />)
            : latest.map((blog) => <BlogCard key={blog._id} blog={blog} />)}
        </div>
      </section>

      {/* Recommended Writers */}
      {writers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-24">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-2">
              Voices to Follow
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.02em]">
              Recommended Writers
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {writers.map((writer) => (
              <Link
                key={writer._id}
                to={`/profile/${writer.username}`}
                className="card-editorial p-6 text-center hover:shadow-card-hover hover:-translate-y-0.5 flex flex-col items-center"
              >
                <Avatar src={writer.profilePicture} name={writer.name} size="lg" className="mb-4" />
                <h3 className="font-serif text-lg font-semibold text-ink">{writer.name}</h3>
                <p className="text-xs text-accent mt-0.5">@{writer.username}</p>
                <p className="text-xs text-muted mt-3 line-clamp-2 leading-relaxed flex-1">
                  {writer.bio || 'Independent writer sharing perspectives on Quillio.'}
                </p>
                <div className="mt-5 pt-4 border-t border-border w-full flex items-center justify-around text-xs text-muted">
                  <span><strong className="text-ink">{writer.articleCount}</strong> stories</span>
                  <span><strong className="text-ink">{formatCount(writer.totalLikes)}</strong> likes</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <NewsletterBanner />
    </div>
  );
}
