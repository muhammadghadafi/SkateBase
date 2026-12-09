import { Link } from "react-router";
import Icon from "./Icon";
import Button from "./Button";
import { Reveal, SplitText } from "./Motion";

/** Standard page container. */
export function Page({ width = "max-w-7xl", className = "", children }) {
  return <div className={`mx-auto w-full ${width} px-5 pt-10 pb-24 sm:px-8 lg:pt-14 ${className}`}>{children}</div>;
}

/** Eyebrow + animated condensed title + optional description and actions. */
export function PageHeader({ eyebrow, title, description, actions, back }) {
  return (
    <header className="mb-10">
      {back && <BackLink to={back.to}>{back.label}</BackLink>}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          {eyebrow && (
            <Reveal y={8}>
              <p className="eyebrow mb-3 flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-accent" />
                {eyebrow}
              </p>
            </Reveal>
          )}
          <SplitText lines={[title]} className="font-display text-5xl sm:text-7xl" />
          {description && (
            <Reveal delay={0.2} y={12}>
              <p className="mt-4 max-w-xl text-dim">{description}</p>
            </Reveal>
          )}
        </div>
        {actions && (
          <Reveal delay={0.25} y={12} className="flex flex-wrap gap-3">
            {actions}
          </Reveal>
        )}
      </div>
    </header>
  );
}

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="group mb-8 inline-flex items-center gap-2 text-sm font-medium text-dim transition-colors hover:text-fg">
      <span className="flex size-8 items-center justify-center rounded-full border border-line transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
        <Icon name="arrowLeft" className="size-4" />
      </span>
      {children}
    </Link>
  );
}

/** Bordered surface. */
export function Card({ className = "", children, ...props }) {
  return (
    <div className={`rounded-2xl border border-line bg-panel ${className}`} {...props}>
      {children}
    </div>
  );
}

/** Centered message for empty lists and errors. */
export function EmptyState({ icon = "search", title, description, action, tone = "neutral" }) {
  return (
    <Reveal className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-20 text-center">
      <span
        className={`mb-5 flex size-14 items-center justify-center rounded-full ${tone === "error" ? "bg-danger/10 text-danger" : "bg-accent/10 text-accent"}`}
      >
        <Icon name={tone === "error" ? "alert" : icon} />
      </span>
      <p className="font-display text-3xl">{title}</p>
      {description && <p className="mt-2 max-w-sm text-sm text-dim">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </Reveal>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <EmptyState
      tone="error"
      title="Something went wrong"
      description={message}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}

/** Grid of shimmering placeholders shaped like cards. */
export function SkeletonGrid({ count = 6, className = "aspect-[4/5]" }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-2xl bg-panel ${className}`} style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  );
}
