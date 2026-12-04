import { useEffect, useState } from "react";
import { Link } from "react-router";
import authStore from "@/store/authStore";
import { useFavorites } from "@/store/FavoritesContext";
import Icon from "@/components/Icon";
import Button from "@/components/Button";
import SpotCard from "@/components/SpotCard";

export default function Favorites() {
  const { favoriteSpots, favoriteTutorials, loading, error, fetchFavorites, removeTutorial } = useFavorites();
  const [filter, setFilter] = useState("all");
  const user = authStore.getUser();

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const spots = favoriteSpots;
  const tutorials = favoriteTutorials;

  const showSpots = filter === "all" || filter === "spots";
  const showTutorials = filter === "all" || filter === "tutorials";
  const isEmpty =
    (showSpots && spots.length === 0) && (showTutorials && tutorials.length === 0);

  return (
    <div className="min-h-screen bg-skate-bg">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex items-center gap-2 mb-8">
          <Link to="/" className="text-sm font-medium text-skate-accent hover:text-skate-accent-hover">
            <Icon name="chevronLeft" className="w-4 h-4" /> Back
          </Link>
        </div>
        <h1 className="font-display text-4xl font-bold text-text mb-2">Favorites</h1>
        <p className="text-text-muted text-sm mb-6">Your saved skate spots and tutorials.</p>

        <div className="flex gap-2 mb-8">
          {[
            { key: "all", label: "All" },
            { key: "spots", label: "Spots" },
            { key: "tutorials", label: "Videos" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border ${filter === f.key ? "border-skate-accent bg-skate-accent text-white" : "border-skate-border text-text-secondary hover:bg-skate-surface-2"}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20 rounded-xl border border-skate-border bg-skate-surface p-6">
            <p className="text-text-muted">Loading favorites...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20 rounded-xl border border-skate-border bg-skate-surface p-6">
            <p className="text-text-secondary mb-4">{error}</p>
            <Button onClick={() => fetchFavorites()}>Try again</Button>
          </div>
        ) : isEmpty ? (
          <div className="text-center py-20 rounded-xl border border-skate-border bg-skate-surface p-6">
            <p className="text-text-muted">No favorites yet.</p>
          </div>
        ) : (
          <div className="space-y-10">
            {showSpots && spots.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted mb-4">Spots</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {spots.map((spot) => (
                    <SpotCard
                      key={spot.id}
                      spot={{ ...spot, isFavorited: true }}
                      currentUserId={user?.id}
                      onFavoriteChange={() => fetchFavorites()}
                    />
                  ))}
                </div>
              </div>
            )}

            {showTutorials && tutorials.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted mb-4">Videos</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {tutorials.map((t) => (
                    <div key={t.videoId} className="group relative block rounded-xl overflow-hidden border border-skate-border bg-skate-surface hover:border-skate-accent/50 transition-all hover:-translate-y-1">
                      <a href={t.videoUrl} target="_blank" rel="noopener noreferrer">
                        <div className="relative aspect-video overflow-hidden">
                          {t.thumbnailUrl ? (
                            <img src={t.thumbnailUrl} alt={t.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-skate-surface-2" />
                          )}
                          {t.duration ? (
                            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                              {Math.floor(t.duration / 60)}:{String(t.duration % 60).padStart(2, "0")}
                            </span>
                          ) : null}
                        </div>
                        <div className="p-4">
                          <h3 className="font-semibold text-text text-sm line-clamp-2 group-hover:text-skate-accent transition-colors">{t.title}</h3>
                          {t.channelTitle && <p className="text-xs text-text-muted mt-2">{t.channelTitle}</p>}
                        </div>
                      </a>
                      <button
                        type="button"
                        onClick={() => removeTutorial(t.videoId)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 backdrop-blur-sm hover:bg-black/80"
                        aria-label="Remove tutorial favorite"
                      >
                        <Icon name="heart" className="w-5 h-5 text-skate-accent" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}