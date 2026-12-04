export default function Button({
  children,
  type = "button",
  disabled = false,
  loading = false,
  variant = "primary",
  className = "",
  ...props
}) {
  const variants = {
    primary:
      "bg-slate-200 text-[#17232e] hover:bg-white focus:ring-slate-400",
    secondary:
      "border border-slate-700 text-slate-300 hover:bg-slate-700/50 focus:ring-slate-500",
    outline:
      "border border-slate-500 text-slate-300 hover:bg-slate-400/10 hover:text-white focus:ring-slate-400",
    ghost:
      "text-slate-400 hover:text-white hover:bg-slate-700/50 focus:ring-slate-500",
    danger:
      "border border-red-900/50 text-red-400 hover:bg-red-900/20 hover:text-red-300 focus:ring-red-500/30",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${className}
      `.trim()}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 2 5.373 2 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}