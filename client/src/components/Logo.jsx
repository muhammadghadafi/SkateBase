import { Link } from "react-router";

// A skate wheel with a motion arc.
export function LogoMark({ className = "size-9" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--color-accent)" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="var(--color-ink)" strokeWidth="7" />
      <circle cx="32" cy="32" r="5" fill="var(--color-ink)" />
      <path d="M32 14a18 18 0 0 1 18 18" fill="none" stroke="var(--color-accent)" strokeWidth="3" />
    </svg>
  );
}

export default function Logo({ onClick }) {
  return (
    <Link to="/" onClick={onClick} aria-label="SkateBase home" className="group flex items-center gap-2.5">
      <LogoMark className="size-9 transition-transform duration-700 ease-out group-hover:rotate-[200deg]" />
      <span className="font-display text-2xl">
        Skate<span className="text-accent">base</span>
      </span>
    </Link>
  );
}
