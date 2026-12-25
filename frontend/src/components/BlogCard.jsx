import { Link } from 'react-router-dom';
import { Heart, Clock, Eye } from 'lucide-react';
import Avatar from './Avatar';
import CategoryPill from './CategoryPill';
import { formatCount, formatDate, resolveImageUrl } from '../utilities/format';

export default function BlogCard({ blog, variant = 'grid' }) {
  const cover = resolveImageUrl(blog.coverImage);
  const likes = blog.likeCount ?? (Array.isArray(blog.likes) ? blog.likes.length : 0);
  const authorName = blog.author?.name || 'Quillio Writer';
  const authorUsername = blog.author?.username || blog.author?._id;
  const articleUrl = `/blog/${blog.slug}`;

  if (variant === 'featured') {
    return (
      <article className="card-editorial group overflow-hidden grid grid-cols-1 lg:grid-cols-12 hover:shadow-card-hover">
        <Link to={articleUrl} className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[420px] overflow-hidden bg-canvas">
          <img
            src={cover}
            alt={blog.title}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          {blog.isSample && (
            <span className="absolute top-4 left-4 rounded-full bg-surface/90 backdrop-blur px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted border border-border">
              Editorial Sample
            </span>
          )}
        </Link>

        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between bg-surface">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <CategoryPill category={blog.category} to={`/explore?category=${encodeURIComponent(blog.category)}`} />
              <span className="text-xs text-muted">{formatDate(blog.publishedAt || blog.createdAt)}</span>
            </div>

            <Link to={articleUrl} className="block group/title">
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-[2.1rem] font-semibold text-ink leading-[1.18] tracking-[-0.015em] group-hover/title:text-accent transition-colors">
                {blog.title}
              </h2>
            </Link>

            <p className="mt-4 text-muted text-[15px] leading-relaxed line-clamp-3">
              {blog.excerpt}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-border flex items-center justify-between gap-4">
            <Link to={`/profile/${authorUsername}`} className="flex items-center gap-3 min-w-0">
              <Avatar src={blog.author?.profilePicture} name={authorName} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{authorName}</p>
                <p className="text-xs text-muted flex items-center gap-1.5">
                  <Clock className="h-3 w-3" /> {blog.readingTime || 1} min read
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-3 text-xs text-muted shrink-0">
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5" /> {formatCount(likes)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" /> {formatCount(blog.views || 0)}
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="group flex gap-4 items-start py-4 border-b border-border last:border-b-0">
        <Link to={articleUrl} className="w-24 h-20 sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-canvas shrink-0">
          <img
            src={cover}
            alt={blog.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-medium text-accent">{blog.category}</span>
            <span className="text-border">•</span>
            <span className="text-[11px] text-muted">{blog.readingTime || 1} min read</span>
          </div>
          <Link to={articleUrl}>
            <h3 className="font-serif text-[17px] font-semibold text-ink leading-snug line-clamp-2 group-hover:text-accent transition-colors">
              {blog.title}
            </h3>
          </Link>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
            <span className="truncate">{authorName}</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Heart className="h-3 w-3" /> {formatCount(likes)}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="card-editorial group overflow-hidden flex flex-col h-full hover:shadow-card-hover hover:-translate-y-0.5">
      <Link to={articleUrl} className="relative aspect-[16/10] overflow-hidden bg-canvas block">
        <img
          src={cover}
          alt={blog.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          loading="lazy"
        />
        {blog.isSample && (
          <span className="absolute top-3 right-3 rounded-full bg-surface/90 backdrop-blur px-2.5 py-0.5 text-[10px] font-medium text-muted border border-border">
            Sample
          </span>
        )}
      </Link>

      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-3">
          <CategoryPill category={blog.category} to={`/explore?category=${encodeURIComponent(blog.category)}`} />
          <span className="text-xs text-muted inline-flex items-center gap-1">
            <Clock className="h-3 w-3" /> {blog.readingTime || 1} min
          </span>
        </div>

        <Link to={articleUrl} className="block">
          <h3 className="font-serif text-xl font-semibold text-ink leading-snug tracking-[-0.01em] line-clamp-2 group-hover:text-accent transition-colors">
            {blog.title}
          </h3>
        </Link>

        <p className="mt-2.5 text-sm text-muted leading-relaxed line-clamp-2 flex-1">
          {blog.excerpt}
        </p>

        <div className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-3">
          <Link to={`/profile/${authorUsername}`} className="flex items-center gap-2.5 min-w-0">
            <Avatar src={blog.author?.profilePicture} name={authorName} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink truncate">{authorName}</p>
              <p className="text-[11px] text-muted">{formatDate(blog.publishedAt || blog.createdAt)}</p>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted shrink-0">
            <Heart className={`h-3.5 w-3.5 ${blog.isLiked ? 'fill-accent text-accent' : ''}`} />
            {formatCount(likes)}
          </span>
        </div>
      </div>
    </article>
  );
}
