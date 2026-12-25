import { Link } from 'react-router-dom';
import QuillioLogo from './QuillioLogo';
import { CATEGORIES } from '../utilities/constants';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <QuillioLogo size="lg" />
            <p className="text-sm text-muted max-w-sm leading-relaxed">
              Your thoughts. Beautifully written. An independent editorial home for curious minds,
              thoughtful writers, and stories worth lingering over.
            </p>
            <p className="text-xs text-muted/80 pt-2">
              Every idea deserves a story.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-muted">
              <li><Link to="/" className="hover:text-ink transition-colors">Home</Link></li>
              <li><Link to="/explore" className="hover:text-ink transition-colors">Explore</Link></li>
              <li><Link to="/categories" className="hover:text-ink transition-colors">Categories</Link></li>
              <li><Link to="/about" className="hover:text-ink transition-colors">About</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink mb-4">
              Topics
            </h4>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-muted">
              {CATEGORIES.map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat)}`}
                    className="hover:text-ink transition-colors"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink mb-4">
              Writers
            </h4>
            <ul className="space-y-2.5 text-sm text-muted">
              <li><Link to="/write" className="hover:text-ink transition-colors">Start Writing</Link></li>
              <li><Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-ink transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-ink transition-colors">Create Account</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>© {new Date().getFullYear()} quillio. Built with care as a full-stack editorial platform.</p>
          <p>Sample essays are clearly labeled to distinguish them from community posts.</p>
        </div>
      </div>
    </footer>
  );
}
