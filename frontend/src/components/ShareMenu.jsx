import { useState, useRef, useEffect } from 'react';
import { Share2, Link2, Check, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ShareMenu({ title, excerpt }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef(null);
  const url = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleShareClick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: excerpt, url });
        return;
      } catch {
        // User cancelled or unsupported — fall back to menu
      }
    }
    setOpen((prev) => !prev);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Article link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy link automatically.');
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title || '');

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleShareClick}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30 hover:bg-canvas"
      >
        <Share2 className="h-4 w-4" />
        Share
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface p-2 shadow-card-hover z-30">
          <button
            type="button"
            onClick={copyLink}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-ink hover:bg-canvas"
          >
            <span className="inline-flex items-center gap-2">
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4 text-muted" />}
              {copied ? 'Copied!' : 'Copy link'}
            </span>
          </button>
          <a
            href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink hover:bg-canvas"
          >
            <span>Share on X</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" />
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink hover:bg-canvas"
          >
            <span>Share on LinkedIn</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" />
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink hover:bg-canvas"
          >
            <span>Share on Facebook</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" />
          </a>
        </div>
      )}
    </div>
  );
}
