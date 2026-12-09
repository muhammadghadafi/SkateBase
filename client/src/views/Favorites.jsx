import { useEffect, useState } from "react";
import { motion } from "motion/react";
import useFavoriteStore from "@/store/favoriteStore";
import Button from "@/components/Button";
import SpotCard from "@/components/SpotCard";
import VideoCard from "@/components/VideoCard";
import { EmptyState, ErrorState, Page, PageHeader, SkeletonGrid } from "@/components/Page";

export default function Favorites() {
  const { spots, videos, status, error, fetchFavorites } = useFavoriteStore();
  const [tab, setTab] = useState("spots");

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const tabs = [
    { key: "spots", label: "Spots", count: spots.length },
    { key: "videos", label: "Tutorials", count: videos.length },
  ];
  const loading = status === "loading" && spots.length + videos.length === 0;

  return (
    <Page>
      <PageHeader eyebrow="Your collection" title="Favorites" description="Spots and tutorials you've saved for later." />

      <div className="mb-10 flex gap-1 border-b border-line" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`relative flex items-center gap-2 px-4 pb-3 text-sm font-semibold transition-colors ${tab === t.key ? "text-fg" : "text-dim hover:text-fg"}`}
          >
            {tab === t.key && (
              <motion.span layoutId="fav-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
            )}
            {t.label}
            <span className="rounded-full bg-panel-2 px-2 py-0.5 text-xs tabular-nums text-dim">{t.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonGrid count={3} />
      ) : status === "error" ? (
        <ErrorState message={error} onRetry={fetchFavorites} />
      ) : tab === "spots" ? (
        spots.length === 0 ? (
          <EmptyState
            icon="heart"
            title="No saved spots"
            description="Tap the heart on any spot to keep it here."
            action={<Button to="/spots">Browse spots</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {spots.map((spot, i) => (
              <SpotCard key={spot.id} spot={spot} index={i} />
            ))}
          </div>
        )
      ) : videos.length === 0 ? (
        <EmptyState
          icon="play"
          title="No saved tutorials"
          description="Save tutorials to build your own trick library."
          action={<Button to="/tutorials">Find tutorials</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video, i) => (
            <VideoCard key={video.videoId} video={video} index={i} />
          ))}
        </div>
      )}
    </Page>
  );
}
