import { Link } from 'react-router-dom';

export function QuillioMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#191919" />
      <path
        d="M46 15C33.5 16.5 22.5 25.5 18 39L14 50L25 46C38.5 41.5 47.5 30.5 49 18L46 15Z"
        fill="#EFECFC"
      />
      <path
        d="M14 50L39.5 24.5"
        stroke="#7665D8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="46.5" cy="46.5" r="4.2" fill="#7665D8" />
    </svg>
  );
}

export default function QuillioLogo({ to = '/', size = 'md', showMark = true, light = false }) {
  const sizes = {
    sm: { text: 'text-xl', mark: 24 },
    md: { text: 'text-[25px]', mark: 28 },
    lg: { text: 'text-3xl', mark: 34 },
  }[size] || { text: 'text-[25px]', mark: 28 };

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      {showMark && <QuillioMark size={sizes.mark} />}
      <span
        className={`font-serif font-semibold tracking-[-0.03em] leading-none ${sizes.text} ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        quillio<span className="text-accent">.</span>
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} aria-label="Quillio home" className="inline-flex items-center hover:opacity-90 transition-opacity">
      {content}
    </Link>
  );
}
