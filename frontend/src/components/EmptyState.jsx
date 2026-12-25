import { Link } from 'react-router-dom';
import { Feather } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Feather,
  title = 'Nothing here yet',
  description = 'Once stories are created, they will appear right here.',
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary mt-6">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button type="button" onClick={onAction} className="btn-primary mt-6">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
