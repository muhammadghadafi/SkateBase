import { Link } from "react-router";

const VARIANTS = {
  primary: "bg-accent text-ink hover:bg-accent-hover hover:shadow-[0_0_32px_rgb(200_245_58/0.35)]",
  light: "bg-fg text-ink hover:bg-white",
  outline: "border border-line-strong text-fg hover:border-fg/60 hover:bg-white/5",
  ghost: "text-dim hover:bg-white/5 hover:text-fg",
  danger: "border border-danger/40 text-danger hover:bg-danger/10",
};

const SIZES = {
  sm: "h-9 px-3.5 text-xs gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-13 px-7 text-base gap-2.5",
  icon: "size-10",
};

export function Spinner({ className = "size-4" }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} />;
}

/**
 * Button. Pass `to` to render a router link, or `href` for an external link.
 */
export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  to,
  href,
  children,
  type = "button",
  disabled,
  ...props
}) {
  const classes = `inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {loading && <Spinner />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} disabled={disabled || loading} className={classes} {...props}>
      {content}
    </button>
  );
}
