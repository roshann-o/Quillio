import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_META, CATEGORIES } from '../utilities/constants';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import api from '../services/api';

export default function CategoriesPage() {
  useDocumentMeta({
    title: 'Categories',
    description: 'Explore curated editorial topics on Quillio.',
  });

  const [counts, setCounts] = useState({});
  const [popularTags, setPopularTags] = useState([]);

  useEffect(() => {
    api.get('/blogs/categories/summary')
      .then(({ data }) => {
        const map = {};
        (data.categories || []).forEach((c) => { map[c.name] = c.count; });
        setCounts(map);
        setPopularTags(data.popularTags || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-2">
          Index
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.02em]">
          Explore by Category
        </h1>
        <p className="mt-3 text-muted text-[15px] leading-relaxed">
          From quiet morning routines to practical software engineering—choose a desk and start reading.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {CATEGORIES.map((name) => {
          const meta = CATEGORY_META[name];
          const count = counts[name] ?? 0;
          return (
            <Link
              key={name}
              to={`/explore?category=${encodeURIComponent(name)}`}
              className="card-editorial group overflow-hidden flex flex-col hover:shadow-card-hover hover:-translate-y-0.5"
            >
              <div className="aspect-[16/9] overflow-hidden bg-canvas relative">
                <img
                  src={meta.image}
                  alt={name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-surface/95 backdrop-blur px-3 py-1 text-[11px] font-semibold text-ink border border-border">
                  {count} {count === 1 ? 'story' : 'stories'}
                </span>
              </div>
              <div className="p-6 flex flex-col flex-1">
                <h2 className="font-serif text-2xl font-semibold text-ink group-hover:text-accent transition-colors">
                  {name}
                </h2>
                <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
                  {meta.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                  Read {name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {popularTags.length > 0 && (
        <div className="mt-16 rounded-2xl border border-border bg-surface p-8 shadow-card">
          <h3 className="font-serif text-2xl font-semibold text-ink mb-4">Popular Tags</h3>
          <div className="flex flex-wrap gap-2.5">
            {popularTags.map((tag) => (
              <Link
                key={tag.name}
                to={`/explore?tag=${encodeURIComponent(tag.name)}`}
                className="rounded-full border border-border bg-canvas px-4 py-1.5 text-sm text-ink transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
              >
                #{tag.name} <span className="text-muted text-xs ml-1">{tag.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
