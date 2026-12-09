import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api, { errorMessage } from "../helpers/api";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import { formatDate } from "../helpers/helpers";
import Button from "../components/Button";
import Icon from "../components/Icon";
import { BackLink, ErrorState, Page } from "../components/Page";

// YouTube returns ISO-8601 durations ("PT4M13S").
function isoToSeconds(iso = "") {
  const [, h = 0, m = 0, s = 0] = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return Number(h) * 3600 + Number(m) * 60 + Number(s) || null;
}

export default function TutorialDetail() {
  const { videoId } = useParams();
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const saved = useFavorites((state) => state.isVideoSaved(videoId));
  const pending = useFavorites((state) => Boolean(state.pending[`video:${videoId}`]));
  const toggleVideo = useFavorites((state) => state.toggleVideo);

  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");

  async function fetchVideo() {
    try {
      setVideo(null);
      setError("");
      const { data } = await api.get(`/tutorials/${videoId}`);

      setVideo(data.video);
    } catch (error) {
      setError(errorMessage(error, "Couldn't load this video."));
    }
  }

  useEffect(() => {
    fetchVideo();
  }, [videoId]); // eslint-disable-line react-hooks/exhaustive-deps -- fetch ulang kalau video berubah

  return (
    <Page width="max-w-5xl">
      <BackLink to="/tutorials">All tutorials</BackLink>

      {/* The player only needs the id, so it starts loading before the details arrive. */}
      <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-panel">
        <iframe
          title={video?.title || "Tutorial video"}
          src={`https://www.youtube.com/embed/${videoId}?rel=0`}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      {error ? (
        <div className="mt-8">
          <ErrorState message={error} onRetry={fetchVideo} />
        </div>
      ) : !video ? (
        <div className="mt-8 space-y-3">
          <div className="h-8 w-2/3 animate-pulse rounded bg-panel" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-panel" />
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{video.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-dim">
              <span className="font-semibold text-fg">{video.channelName}</span>
              {video.viewCount && (
                <span className="flex items-center gap-1.5">
                  <Icon name="eye" className="size-4" /> {Number(video.viewCount).toLocaleString()} views
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Icon name="calendar" className="size-4" /> {formatDate(video.publishedAt)}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 gap-3">
            {isAuthenticated && (
              <Button
                variant={saved ? "primary" : "outline"}
                loading={pending}
                onClick={() => toggleVideo({ ...video, durationSeconds: isoToSeconds(video.duration) })}
              >
                {!pending && <Icon name="heart" filled={saved} className="size-4" />}
                {saved ? "Saved" : "Save"}
              </Button>
            )}
            <Button variant="ghost" href={video.url}>
              YouTube <Icon name="external" className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </Page>
  );
}
