import { useState } from "react";
import { Link } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";
import Icon from "./Icon";
import SpotPlaceholder from "./SpotPlaceholder";
import { spotImageFor } from "@/lib/spotImages";

/**
 * SpotCard — presentational card for a skate spot with favorite toggle.
 */
export default function SpotCard({ spot, onFavoriteChange }) {
  const [toggling, setToggling] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isAuthenticated = authStore.isAuthenticated();
  const isFavorited = Boolean(spot.isFavorited);
  const localImage = spotImageFor(spot.name);
  const hasImage = Boolean(localImage || spot.imageUrl) && !imgFailed;

  async function toggleFavorite() {
    if (!authStore.isAuthenticated()) {
      toast({ text: "Please log in to save favorites.", type: "info" });
      return;
    }

    setToggling(true);

    try {
      if (isFavorited) {
        await api.delete(`/favorites/${spot.id}`);
        toast({ text: "Spot removed from favorites.", type: "success" });
      } else {
        await api.post("/favorites", { spotId: spot.id });
        toast({ text: "Spot saved successfully!", type: "success" });
      }

      if (onFavoriteChange) onFavoriteChange();
    } catch (error) {
      toast({
        text:
          error.response?.data?.message ||
          "Failed to update spot favorite. Please try again.",
        type: "error",
      });
    } finally {
      setToggling(false);
    }
  }

  return (
    <Link to={`/spots/${spot.id}`} className="group block cursor-pointer">
      <article className="relative h-full overflow-hidden rounded-2xl border border-slate-700/60 bg-[#10191f] transition-all duration-300 hover:-translate-y-2 hover:border-slate-400/60 hover:shadow-xl hover:shadow-black/40">
        {/* Spot image */}
        <div className="relative h-48 overflow-hidden">
          {hasImage ? (
            <img
              src={localImage || spot.imageUrl}
              alt={spot.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <SpotPlaceholder
              categoryName={spot.Category?.name}
              className="absolute inset-0 h-full w-full"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#10191f]/95 via-transparent to-transparent" />

          {/* Category badge */}
          <div className="absolute left-3 top-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#101820]/80 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-slate-100 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              {spot.Category?.name || "Spot"}
            </span>
          </div>

          {/* Favorite button */}
          {isAuthenticated && (
            <div className="absolute right-3 top-3">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleFavorite();
                }}
                disabled={toggling}
                className={`flex items-center justify-center rounded-lg border p-2 transition-all duration-200 ${toggling
                    ? "border-white/10 bg-[#101820]/80 text-slate-300"
                    : isFavorited
                      ? "border-slate-300/30 bg-slate-200 text-[#101820] shadow-lg"
                      : "border-white/15 bg-black/40 text-white hover:border-slate-300/40 hover:bg-slate-200 hover:text-[#101820]"
                  }`}
                aria-label={
                  isFavorited ? "Remove from favorites" : "Add to favorites"
                }
              >
                {toggling ? (
                  <svg
                    className="h-4 w-4 animate-spin text-current"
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
                ) : (
                  <Icon
                    name="heart"
                    className={`h-5 w-5 ${isFavorited ? "fill-current" : ""}`}
                  />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Spot information */}
        <div className="p-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="line-clamp-1 font-display text-xl font-bold text-slate-100 transition-colors group-hover:text-slate-300">
              {spot.name}
            </h3>

            <span
              className={`shrink-0 rounded border px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${isFavorited
                  ? "border-slate-400/50 bg-slate-300/10 text-slate-200"
                  : "border-slate-700/60 text-slate-400"
                }`}
            >
              {isFavorited
                ? "Saved"
                : spot.favoriteCount > 0
                  ? spot.favoriteCount
                  : "–"}
            </span>
          </div>

          <p className="mb-4 line-clamp-2 text-sm text-slate-400">
            {spot.description || "No description available."}
          </p>

          {/* Location and creator */}
          <div className="flex items-center gap-4 border-t border-slate-700/50 pt-3 text-xs text-slate-500">
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{spot.address || "–"}</span>
            </span>

            <span className="flex shrink-0 items-center gap-1.5">
              <Icon name="user" className="h-3.5 w-3.5" />
              by{" "}
              <span className="font-medium text-slate-200">
                {spot.creator?.username || "–"}
              </span>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}