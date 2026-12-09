import { AnimatePresence, motion } from "motion/react";
import Icon from "./Icon";
import { Spinner } from "./Button";

const BURST = [0, 60, 120, 180, 240, 300];

/** Heart toggle used on spot and tutorial cards. Stops the click from reaching a parent link. */
export default function FavoriteButton({ saved, pending, onToggle, label = "favorites", className = "" }) {
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      whileTap={{ scale: 0.8 }}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? `Remove from ${label}` : `Save to ${label}`}
      className={`flex size-10 items-center justify-center rounded-full backdrop-blur-md transition-colors duration-200 ${
        saved ? "bg-accent text-ink" : "border border-white/10 bg-ink/60 text-fg hover:bg-ink/80"
      } ${className}`}
    >
      {pending ? (
        <Spinner />
      ) : (
        <motion.span key={String(saved)} initial={{ scale: saved ? 0.3 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
          <Icon name="heart" filled={saved} className="size-[18px]" />
        </motion.span>
      )}

      {/* Little particle burst when something gets saved */}
      <AnimatePresence initial={false}>
        {saved && !pending && (
          <span key="burst" className="pointer-events-none absolute inset-0">
            {BURST.map((deg) => (
              <motion.span
                key={deg}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{
                  opacity: 0,
                  x: Math.cos((deg * Math.PI) / 180) * 26,
                  y: Math.sin((deg * Math.PI) / 180) * 26,
                  scale: 0.3,
                }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="absolute top-1/2 left-1/2 -mt-[3px] -ml-[3px] size-1.5 rounded-full bg-accent"
              />
            ))}
          </span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
