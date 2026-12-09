import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import api, { errorMessage } from "../helpers/api";
import Button from "../components/Button";
import Icon from "../components/Icon";
import VideoCard from "../components/VideoCard";
import Chip from "../components/Chip";
import { controlClass } from "../components/Field";
import { EmptyState, ErrorState, Page, PageHeader, SkeletonGrid } from "../components/Page";

const TRICKS = ["Ollie", "Kickflip", "Heelflip", "Pop shove-it", "Boardslide", "50-50 grind", "Manual", "Frontside 180", "Tre flip"];

const CACHE_KEY = "skatebase_recommended_tutorials";
const CACHE_TTL = 30 * 60 * 1000;

// Shown when YouTube is unreachable and nothing is cached.
const FALLBACK = [
  {
    videoId: "EOStxu-2KHs",
    title: "Learn Ollie - Skateboard Trick Tutorial",
    channelName: "Tom Cat Skateboarding",
    thumbnail: "https://i.ytimg.com/vi/EOStxu-2KHs/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=EOStxu-2KHs",
  },
  {
    videoId: "Bp1j0Q5eYcw",
    title: "How To Kickflip - Beginner Skateboard Tutorial",
    channelName: "Skiddy Skates",
    thumbnail: "https://i.ytimg.com/vi/Bp1j0Q5eYcw/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=Bp1j0Q5eYcw",
  },
];

function readCache({ allowStale = false } = {}) {
  try {
    const { videos, savedAt } = JSON.parse(sessionStorage.getItem(CACHE_KEY)) || {};
    const fresh = Date.now() - savedAt < CACHE_TTL;
    return videos?.length && (fresh || allowStale) ? videos : null;
  } catch {
    return null;
  }
}

function shuffle(list) {
  return list
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item);
}

/** A random mix of trick tutorials, cached for the browser session. */
async function loadRecommended() {
  const cached = readCache();
  if (cached) return { videos: cached };
  try {
    const trick = TRICKS[Math.floor(Math.random() * TRICKS.length)];
    const { data } = await api.get("/tutorials/search", { params: { q: trick, maxResults: 30 } });
    const unique = [...new Map((data.videos || []).map((v) => [v.videoId, v])).values()];
    const videos = shuffle(unique).slice(0, 18);
    if (videos.length) sessionStorage.setItem(CACHE_KEY, JSON.stringify({ videos, savedAt: Date.now() }));
    return { videos };
  } catch {
    return {
      videos: readCache({ allowStale: true }) || FALLBACK,
      notice: "YouTube is unavailable right now, so here are some saved picks.",
    };
  }
}

async function searchTutorials(query, pageToken) {
  const { data } = await api.get("/tutorials/search", { params: { q: query, maxResults: 12, pageToken } });
  return { videos: data.videos || [], next: data.nextPageToken, prev: data.prevPageToken };
}

export default function Tutorials() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [input, setInput] = useState(query);
  const pageToken = params.get("page") || undefined;

  const [data, setData] = useState({ videos: [] }); // { videos, notice?, next?, prev? }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Ada query -> search YouTube, kalau kosong -> rekomendasi acak
  async function fetchTutorials() {
    try {
      setLoading(true);
      setError("");
      const result = query ? await searchTutorials(query, pageToken) : await loadRecommended();

      setData(result);
    } catch (error) {
      setError(errorMessage(error, "YouTube search failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  // fetch ulang setiap query / halaman di URL berubah
  useEffect(() => {
    fetchTutorials();
  }, [query, pageToken]); // eslint-disable-line react-hooks/exhaustive-deps

  function runSearch(text) {
    const q = text.trim();
    setInput(q);
    setParams(q ? { q } : {});
  }

  function goToPage(token) {
    setParams({ q: query, page: token });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Powered by YouTube"
        title="Tutorials"
        description="Search any trick, watch it here, and save the ones worth rewatching."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(input);
        }}
        className="relative"
      >
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-mute" />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search a trick, e.g. kickflip"
          aria-label="Search tutorials"
          className={`${controlClass} h-13 pr-28 pl-11 text-base`}
        />
        <Button type="submit" size="sm" className="absolute top-1/2 right-2 -translate-y-1/2">
          Search
        </Button>
      </form>

      <div className="no-scrollbar mt-4 mb-12 flex gap-2 overflow-x-auto pb-1">
        {TRICKS.map((trick) => {
          const active = query.toLowerCase() === trick.toLowerCase();
          return (
            <Chip key={trick} group="trick" active={active} onClick={() => runSearch(active ? "" : trick)}>
              {trick}
            </Chip>
          );
        })}
      </div>

      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-3xl">{query ? `Results for “${query}”` : "Recommended for you"}</h2>
        {query && (
          <button type="button" onClick={() => runSearch("")} className="text-sm text-dim hover:text-fg">
            Clear
          </button>
        )}
      </div>

      {data?.notice && (
        <p className="mb-6 flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-3 text-sm text-dim">
          <Icon name="alert" className="size-4 text-accent" /> {data.notice}
        </p>
      )}

      {loading ? (
        <SkeletonGrid count={6} className="aspect-video" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchTutorials} />
      ) : data.videos.length === 0 ? (
        <EmptyState icon="play" title="No tutorials found" description="Try a different trick name." />
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {data.videos.map((video, i) => (
            <VideoCard key={video.videoId} video={video} index={i} />
          ))}
        </div>
      )}

      {!loading && (data?.prev || data?.next) && (
        <nav className="mt-14 flex justify-center gap-3" aria-label="Pagination">
          <Button variant="outline" disabled={!data.prev} onClick={() => goToPage(data.prev)}>
            <Icon name="chevronLeft" className="size-4" /> Previous
          </Button>
          <Button variant="outline" disabled={!data.next} onClick={() => goToPage(data.next)}>
            Next <Icon name="chevronRight" className="size-4" />
          </Button>
        </nav>
      )}
    </Page>
  );
}
