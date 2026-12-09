import { Link } from "react-router";
import { motion } from "motion/react";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import { capitalize } from "../helpers/helpers";
import { EASE, trackSpotlight } from "../helpers/motion";
import Icon from "./Icon";
import SpotImage from "./SpotImage";
import FavoriteButton from "./FavoriteButton";

export default function SpotCard({ spot, index = 0 }) {
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const saved = useFavorites((state) => state.isSpotSaved(spot));
  const pending = useFavorites((state) => Boolean(state.pending[`spot:${spot.id}`]));
  const toggleSpot = useFavorites((state) => state.toggleSpot);

  // Lists without a count (e.g. favorites) skip the badge.
  const hasCount = typeof spot.favoriteCount === "number";
  // The server count doesn't know about toggles made on this page.
  const saves = Math.max(0, (spot.favoriteCount || 0) + Number(saved) - Number(Boolean(spot.isFavorited)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-5% 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay: (index % 3) * 0.1 }}
    >
      <Link
        to={`/spots/${spot.id}`}
        onMouseMove={trackSpotlight}
        className="spotlight group block overflow-hidden rounded-2xl border border-line bg-panel transition-[border-color,transform] duration-300 hover:-translate-y-1.5 hover:border-line-strong"
      >
        <div className="relative aspect-[4/3] overflow-hidden">
          <SpotImage spot={spot} className="transition-transform duration-[900ms] ease-out group-hover:scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-ink/30" />

          {spot.Category?.name && (
            <span className="absolute top-3 left-3 rounded-full border border-white/10 bg-ink/60 px-3 py-1 text-[11px] font-semibold tracking-wider text-fg uppercase backdrop-blur-md">
              {capitalize(spot.Category.name)}
            </span>
          )}

          {isAuthenticated && (
            <FavoriteButton
              saved={saved}
              pending={pending}
              onToggle={() => toggleSpot(spot)}
              className="absolute top-3 right-3 z-10"
            />
          )}

          {/* Arrow that pops in on hover */}
          <span className="absolute right-4 bottom-4 flex size-11 translate-y-3 scale-75 items-center justify-center rounded-full bg-accent text-ink opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
            <Icon name="arrowUpRight" className="size-5" />
          </span>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 text-lg font-bold tracking-tight">{spot.name}</h3>
            {hasCount && (
              <span className="mt-1 flex shrink-0 items-center gap-1 text-xs text-mute">
                <Icon name="heart" className={`size-3.5 ${saves > 0 ? "text-accent" : ""}`} filled={saves > 0} />
                {saves}
              </span>
            )}
          </div>
          <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-relaxed text-dim">
            {spot.description || "No description yet."}
          </p>
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4 text-xs text-mute">
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon name="mapPin" className="size-3.5" />
              <span className="truncate">{spot.address || "Unknown location"}</span>
            </span>
            {spot.creator?.username && <span className="shrink-0">@{spot.creator.username}</span>}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
