export default function Loading({ message = "Preparing your experience..." }) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-skate-bg">
      {/* Decorative accents */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border-[20px] border-skate-surface-2 opacity-80" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full border-[16px] border-skate-border opacity-60" />

      <div className="relative z-10 text-center">
        <div className="mb-6 inline-flex items-center justify-center gap-2">
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-slate-300" />
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-slate-300 [animation-delay:150ms]" />
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-slate-300 [animation-delay:300ms]" />
        </div>

        <p className="text-sm font-medium uppercase tracking-[1px] text-text-secondary">
          {message}
        </p>
      </div>
    </div>
  );
}
