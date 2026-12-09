import { motion } from "motion/react";

/**
 * Filter pill. Chips sharing a `group` slide one highlight between them.
 */
export default function Chip({ active, group, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative isolate h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${
        active ? "border-accent text-ink" : "border-line text-dim hover:border-line-strong hover:text-fg"
      }`}
    >
      {active && (
        <motion.span
          layoutId={`chip-${group}`}
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
          className="absolute inset-0 -z-10 rounded-full bg-accent"
        />
      )}
      {children}
    </button>
  );
}
