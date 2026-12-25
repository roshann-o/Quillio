import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Tag } from 'lucide-react';
import BlogCard from '../components/BlogCard';
import CategoryPill from '../components/CategoryPill';
import EmptyState from '../components/EmptyState';
import { BlogCardSkeleton, FeaturedSkeleton } from '../components/Skeletons';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { CATEGORIES, SORT_OPTIONS } from '../utilities/constants';
import api from '../services/api';

export default function ExplorePage() {
  useDocumentMeta({
    title: 'Explore Stories',
    description: 'Search, filter by category or tag, and discover thoughtful essays on Quillio.',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 300);

  const selectedCategory = searchParams.get('category') || 'All';
  const selectedTag = searchParams.get('tag') || '';
  const selectedSort = searchParams.get('sort') || 'newest';

  const [blogs, setBlogs] = useState([]);
  const [featured, setFeatured] = useState(null);
  const [popularTags, setPopularTags] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, hasMore: false, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    api.get('/blogs/categories/summary')
      .then(({ data }) => setPopularTags(data.popularTags || []))
      .catch(() => {});
    api.get('/blogs?featured=true&limit=1')
      .then(({ data }) => setFeatured(data.blogs?.[0] || null))
      .catch(() => {});
  }, []);

  const fetchBlogs = useCallback(async (page = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '9',
        sort: selectedSort,
      });
      if (selectedCategory && selectedCategory !== 'All') params.set('category', selectedCategory);
      if (selectedTag) params.set('tag', selectedTag);
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

      const { data } = await api.get(`/blogs?${params.toString()}`);
      setBlogs((prev) => (append ? [...prev, ...(data.blogs || [])] : data.blogs || []));
      setPagination(data.pagination || { page: 1, hasMore: false, total: 0 });
    } catch {
      if (!append) setBlogs([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [selectedCategory, selectedTag, selectedSort, debouncedSearch]);

  useEffect(() => {
    fetchBlogs(1, false);
  }, [fetchBlogs]);

  const hasFilters = selectedCategory !== 'All' || Boolean(selectedTag) || Boolean(debouncedSearch.trim());
  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Page Header */}
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-2">
          Discover
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.02em]">
          Explore Stories
        </h1>
        <p className="mt-3 text-muted text-[15px] leading-relaxed">
          Browse essays across technology, travel, programming, photography, and everyday life.
        </p>
      </div>

      {/* Search & Sort bar */}
      <div className="mt-8 flex flex-col md:flex-row gap-3.5">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, topic, or keyword..."
            className="input-editorial rounded-full pl-11 pr-10"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 shrink-0">
          <SlidersHorizontal className="h-4 w-4 text-muted" />
          <select
            value={selectedSort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort articles"
            className="bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Category filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <CategoryPill
          category="All"
          active={selectedCategory === 'All'}
          size="md"
          onClick={() => updateParam('category', 'All')}
        />
        {CATEGORIES.map((cat) => (
          <CategoryPill
            key={cat}
            category={cat}
            active={selectedCategory === cat}
            size="md"
            onClick={() => updateParam('category', cat)}
          />
        ))}
      </div>

      {/* Tag filters */}
      {popularTags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted mr-1">
            <Tag className="h-3.5 w-3.5" /> Tags:
          </span>
          {popularTags.slice(0, 10).map((t) => {
            const active = selectedTag === t.name;
            return (
              <button
                key={t.name}
                type="button"
                onClick={() => updateParam('tag', active ? '' : t.name)}
                className={`rounded-full px-3 py-1 text-xs transition-colors border ${
                  active
                    ? 'bg-ink text-white border-ink'
                    : 'bg-surface text-muted border-border hover:border-ink/30 hover:text-ink'
                }`}
              >
                #{t.name}
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-2 text-xs font-medium text-accent hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Featured highlight when unfiltered */}
      {!hasFilters && selectedSort === 'newest' && (
        <div className="mt-10">
          {loading && !featured ? <FeaturedSkeleton /> : featured ? <BlogCard blog={featured} variant="featured" /> : null}
        </div>
      )}

      {/* Results count */}
      <div className="mt-12 mb-6 flex items-center justify-between">
        <p className="text-sm text-muted">
          Showing <span className="font-semibold text-ink">{blogs.length}</span> of{' '}
          <span className="font-semibold text-ink">{pagination.total}</span>{' '}
          {pagination.total === 1 ? 'story' : 'stories'}
          {selectedCategory !== 'All' && <> in <span className="text-accent font-medium">{selectedCategory}</span></>}
          {selectedTag && <> tagged <span className="text-accent font-medium">#{selectedTag}</span></>}
        </p>
      </div>

      {/* Blog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3, 4, 5, 6].map((i) => <BlogCardSkeleton key={i} />)}
        </div>
      ) : blogs.length === 0 ? (
        <EmptyState
          title="No matching stories found"
          description="Try a different keyword, clear a filter, or be the first to write an essay on this topic."
          actionLabel="Reset filters"
          onAction={clearAllFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {blogs.map((blog) => (
              <BlogCard key={blog._id} blog={blog} />
            ))}
          </div>

          {pagination.hasMore && (
            <div className="mt-12 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchBlogs(pagination.page + 1, true)}
                className="btn-secondary px-8"
              >
                {loadingMore ? 'Loading more stories...' : 'Load More Stories'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
