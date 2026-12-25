import { getInitials, resolveImageUrl } from '../utilities/format';

export default function Avatar({ src, name = 'Quillio', size = 'sm', className = '' }) {
  const sizeClass = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-24 w-24 text-2xl',
  }[size] || 'h-8 w-8 text-xs';

  const resolved = src ? resolveImageUrl(src, '') : '';

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-border shrink-0 ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-full bg-accent-soft text-accent border border-accent/20 font-semibold inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
