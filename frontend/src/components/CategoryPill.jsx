import { Link } from 'react-router-dom';

export default function CategoryPill({ category, active = false, to, onClick, size = 'sm' }) {
  const base =
    size === 'sm'
      ? 'px-3 py-1 text-[11px] font-medium tracking-wide'
      : 'px-4 py-1.5 text-xs font-medium tracking-wide';

  const styles = active
    ? 'bg-accent text-white border border-accent shadow-subtle'
    : 'bg-accent-soft text-[#5242B0] border border-accent/10 hover:border-accent/35 hover:bg-[#E6E0FA]';

  const classes = `inline-flex items-center rounded-full transition-all duration-150 whitespace-nowrap ${base} ${styles}`;

  if (to) {
    return (
      <Link to={to} className={classes}>
        {category}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {category}
      </button>
    );
  }

  return <span className={classes}>{category}</span>;
}
