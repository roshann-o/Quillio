import { Link } from 'react-router-dom';
import { ArrowLeft, Feather } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function NotFoundPage() {
  useDocumentMeta({ title: 'Page Not Found' });
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="h-14 w-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mb-5">
        <Feather className="h-7 w-7" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink mt-2">
        This page wandered off.
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted leading-relaxed">
        The link you followed may be broken or the story may have been moved.
      </p>
      <Link to="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" /> Return Home
      </Link>
    </div>
  );
}
