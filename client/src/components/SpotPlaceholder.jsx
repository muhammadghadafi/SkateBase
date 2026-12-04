/**
 * SpotPlaceholder — inline SVG skateboard deck used when a spot has no image.
 * Zero external image dependencies; styled by category color.
 */
export default function SpotPlaceholder({ categoryName, className = "" }) {
  const color = (() => {
    const map = {
      street: "#cbd5e1",
      park: "#94a3b8",
      vert: "#64748b",
      flatground: "#e2e8f0",
      transition: "#a8b5c4",
    };
    return map[(categoryName || "").toLowerCase()] || "#94a3b8";
  })();

  return (
    <div className={`relative overflow-hidden rounded-xl bg-skate-surface-2 ${className}`}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        style={{ display: "block" }}
        role="img"
        aria-label={`Skate spot — ${categoryName || "spot"}`}
      >
        <defs>
          <linearGradient id="deckGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#172023" />
            <stop offset="100%" stopColor="#0f171a" />
          </linearGradient>
        </defs>
        {/* Deck */}
        <rect x="20" y="40" width="280" height="120" rx="24" fill="url(#deckGrad)" stroke="#233034" strokeWidth="2" />
        {/* Grip tape lines */}
        <g stroke="#233034" strokeWidth="3" strokeLinecap="round" opacity="0.35">
          <line x1="45" y1="60" x2="275" y2="60" />
          <line x1="45" y1="90" x2="275" y2="90" />
          <line x1="45" y1="120" x2="275" y2="120" />
          <line x1="45" y1="150" x2="275" y2="150" />
        </g>
        {/* Category accent strip */}
        <rect x="20" y="40" width="60" height="6" rx="3" fill={color} />
        {/* Wheels */}
        <circle cx="50" cy="180" r="13" fill="#0f171a" stroke="#233034" strokeWidth="2" />
        <circle cx="270" cy="180" r="13" fill="#0f171a" stroke="#233034" strokeWidth="2" />
        <circle cx="50" cy="180" r="5" fill={color} />
        <circle cx="270" cy="180" r="5" fill={color} />
        <circle cx="50" cy="20" r="11" fill="#0f171a" stroke="#233034" strokeWidth="2" />
        <circle cx="270" cy="20" r="11" fill="#0f171a" stroke="#233034" strokeWidth="2" />
      </svg>
      <div className="absolute inset-0 flex items-end p-4">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur text-xs font-semibold text-white uppercase tracking-wider">
          {categoryName || "Spot"}
        </span>
      </div>
    </div>
  );
}
