import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";
import Icon from "@/components/Icon";

const RECOMMENDED_KEYWORDS = [
  "skateboard kickflip tutorial",
  "skateboard tre flip tutorial",
  "skateboard heelflip tutorial",
  "skateboard pop shove it tutorial",
  "skateboard boardslide tutorial",
  "skateboard 50-50 grind tutorial",
  "skateboard manual tutorial",
  "skateboard frontside 180 tutorial",
  "skateboard varial kickflip tutorial",
  "skateboard inward heel tutorial",
];

const RECOMMENDATIONS_CACHE_KEY = "skatebase_recommended_tutorials";
const RECOMMENDATIONS_CACHE_TTL = 30 * 60 * 1000;
const RECOMMENDATIONS_MAX_RESULTS = 50;
const RECOMMENDATIONS_DISPLAY_LIMIT = 18;

const FALLBACK_TUTORIALS = [
  {
    videoId: "EOStxu-2KHs",
    title: "Learn Ollie - Skateboard Trick Tutorial",
    channelName: "Tom Cat Skateboarding",
    thumbnail: "https://i.ytimg.com/vi/EOStxu-2KHs/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=EOStxu-2KHs",
    durationSeconds: null,
  },
  {
    videoId: "Bp1j0Q5eYcw",
    title: "How To Kickflip - Beginner Skateboard Tutorial",
    channelName: "Skiddy Skates",
    thumbnail: "https://i.ytimg.com/vi/Bp1j0Q5eYcw/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=Bp1j0Q5eYcw",
    durationSeconds: null,
  },
];

function shuffle(list) {
  const arr = [...list];

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

function dedupeById(videos) {
  const seen = new Set();

  return videos.filter((video) => {
    if (!video?.videoId || seen.has(video.videoId)) return false;

    seen.add(video.videoId);
    return true;
  });
}

function loadCachedRecommendations() {
  try {
    const raw = sessionStorage.getItem(RECOMMENDATIONS_CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) {
      return parsed.length
        ? { videos: parsed, savedAt: 0, isFresh: false }
        : null;
    }

    if (!Array.isArray(parsed?.videos) || parsed.videos.length === 0) {
      return null;
    }

    const savedAt = Number(parsed.savedAt) || 0;

    return {
      videos: parsed.videos,
      savedAt,
      isFresh:
        savedAt > 0 &&
        Date.now() - savedAt < RECOMMENDATIONS_CACHE_TTL,
    };
  } catch {
    return null;
  }
}

function saveCachedRecommendations(videos) {
  try {
    sessionStorage.setItem(
      RECOMMENDATIONS_CACHE_KEY,
      JSON.stringify({
        videos,
        savedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota and privacy errors.
  }
}

function getFallbackRecommendations() {
  const cached = loadCachedRecommendations();

  return cached?.videos?.length
    ? cached.videos
    : FALLBACK_TUTORIALS;
}

export default function Tutorials() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [nextPageToken, setNextPageToken] = useState(null);
  const [prevPageToken, setPrevPageToken] = useState(null);
  const [favorites, setFavorites] = useState({});

  const reqIdRef = useRef(0);
  const isAuthenticated = authStore.isAuthenticated();

  // Load favorite tutorials without calling a state-updating
  // function directly from the effect body.
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    async function fetchFavorites() {
      try {
        const { data } = await api.get("/favorite-tutorials");

        if (!active) return;

        const map = {};

        for (const tutorial of data.tutorials || []) {
          map[tutorial.videoId] = tutorial;
        }

        setFavorites(map);
      } catch {
        // Ignore favorite loading errors.
      }
    }

    fetchFavorites();

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  async function toggleFavorite(video) {
    if (!authStore.isAuthenticated()) {
      toast({
        text: "Please log in to save favorites.",
        type: "info",
      });
      return;
    }

    const isFavorite = Boolean(favorites[video.videoId]);

    try {
      if (isFavorite) {
        await api.delete(`/favorite-tutorials/${video.videoId}`);

        setFavorites((prev) => {
          const next = { ...prev };
          delete next[video.videoId];
          return next;
        });

        toast({
          text: "Tutorial removed from favorites.",
          type: "success",
        });
      } else {
        await api.post("/favorite-tutorials", {
          videoId: video.videoId,
          title: video.title,
          thumbnailUrl: video.thumbnail,
          channelTitle: video.channelName,
          videoUrl: video.url,
          duration: video.durationSeconds,
        });

        setFavorites((prev) => ({
          ...prev,
          [video.videoId]: video,
        }));

        toast({
          text: "Tutorial saved successfully!",
          type: "success",
        });
      }
    } catch (err) {
      toast({
        text:
          err.response?.data?.message ||
          "Failed to update tutorial favorite. Please try again.",
        type: "error",
      });
    }
  }

  const search = useCallback(async (keyword, pageToken = null) => {
    const q = (keyword || "").trim();
    const reqId = ++reqIdRef.current;

    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/tutorials/search", {
        params: {
          q,
          maxResults: 12,
          pageToken,
        },
      });

      if (reqId !== reqIdRef.current) return;

      const results = data.videos || [];

      setVideos(results);
      setNextPageToken(data.nextPageToken || null);
      setPrevPageToken(data.prevPageToken || null);

      if (results.length > 0 && !q) {
        saveCachedRecommendations(results);
      }
    } catch {
      if (reqId !== reqIdRef.current) return;

      setError(
        "Showing saved tutorials. YouTube search is temporarily unavailable."
      );

      setVideos(getFallbackRecommendations());
      setNextPageToken(null);
      setPrevPageToken(null);
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Load recommendations using fresh cache first.
  // Retry YouTube when the cache expires.
  useEffect(() => {
    let active = true;

    async function loadRecommendations() {
      const reqId = ++reqIdRef.current;

      setLoading(true);
      setError("");

      try {
        const cached = loadCachedRecommendations();

        if (cached?.isFresh) {
          if (!active || reqId !== reqIdRef.current) return;

          setVideos(cached.videos);
        } else {
          const keyword =
            RECOMMENDED_KEYWORDS[
            Math.floor(Math.random() * RECOMMENDED_KEYWORDS.length)
            ];

          const { data } = await api.get("/tutorials/search", {
            params: {
              q: keyword,
              maxResults: RECOMMENDATIONS_MAX_RESULTS,
            },
          });

          if (!active || reqId !== reqIdRef.current) return;

          const list = shuffle(dedupeById(data.videos || [])).slice(
            0,
            RECOMMENDATIONS_DISPLAY_LIMIT
          );

          if (list.length > 0) {
            saveCachedRecommendations(list);
          }

          setVideos(list);
        }

        setNextPageToken(null);
        setPrevPageToken(null);
      } catch {
        if (!active || reqId !== reqIdRef.current) return;

        setError(
          "Showing saved tutorials. YouTube search is temporarily unavailable."
        );

        setVideos(getFallbackRecommendations());
        setNextPageToken(null);
        setPrevPageToken(null);
      } finally {
        if (active && reqId === reqIdRef.current) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => {
      active = false;
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    search(query);
  }

  return (
    <div className="min-h-screen bg-[#17232e]">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8">
          <h1 className="font-display text-4xl font-bold text-text mb-2">
            Skate Tutorials
          </h1>

          <p className="text-text-muted text-sm">
            Learn new tricks from YouTube tutorials.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-3 mb-8"
        >

          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tricks (e.g. Ollie, Kickflip, Heelflip)..."
            className="flex-1 rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-3 text-sm text-text outline-none focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none"
            style={{
              outline: "none",
              boxShadow: "none",
            }}
          />


          <button
            type="submit"
            disabled={loading}
            className="rounded-lg border border-skate-border bg-skate-surface-2 px-6 py-3 text-sm font-bold text-text transition-colors hover:bg-skate-surface disabled:opacity-50"
          >
            Search
          </button>
        </form>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-56 rounded-xl border border-skate-border bg-skate-surface-2 animate-pulse"
              />
            ))}
          </div>
        ) : error && videos.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-text-secondary mb-4">{error}</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-text-muted">
              No tutorials found. Try another keyword.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-6 border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-sm text-white/60">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {videos.map((video) => {
                const isFavorite =
                  isAuthenticated && Boolean(favorites[video.videoId]);

                return (
                  <div
                    key={video.videoId}
                    className="group relative block rounded-xl overflow-hidden border border-skate-border bg-skate-surface hover:border-slate-400/50 transition-all hover:-translate-y-1"
                  >
                    <a
                      href={
                        video.url ||
                        `https://www.youtube.com/watch?v=${video.videoId}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={(event) => {
                            event.currentTarget.src =
                              `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;
                          }}
                        />

                        {video.durationSeconds ? (
                          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                            {Math.floor(video.durationSeconds / 60)}:
                            {String(video.durationSeconds % 60).padStart(2, "0")}
                          </span>
                        ) : null}
                      </div>

                      <div className="p-4">
                        <h3 className="font-semibold text-text text-sm line-clamp-2 group-hover:text-slate-300 transition-colors">
                          {video.title}
                        </h3>

                        <p className="text-xs text-text-muted mt-2">
                          {video.channelName}
                        </p>
                      </div>
                    </a>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(video)}
                      className={`absolute top-3 right-3 p-2 rounded-lg transition-all duration-200 flex items-center justify-center ${isFavorite
                        ? "bg-slate-200 text-[#17232e] shadow-lg"
                        : "bg-black/40 text-white hover:bg-slate-700/50 border border-white/10"
                        }`}
                      aria-label={
                        isFavorite
                          ? "Remove tutorial from favorites"
                          : "Save tutorial"
                      }
                    >
                      <Icon
                        name="heart"
                        className={`w-5 h-5 ${isFavorite ? "fill-current text-white" : ""
                          }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            {nextPageToken || prevPageToken ? (
              <div className="mt-8 flex items-center justify-between text-sm text-text-muted">
                <span>
                  {videos.length} tutorial{videos.length === 1 ? "" : "s"} shown
                </span>

                <div className="flex gap-2">
                  <button
                    onClick={() => search(query, prevPageToken)}
                    disabled={!prevPageToken || loading}
                    className="rounded-lg border border-skate-border px-4 py-2 font-medium text-text-secondary hover:bg-skate-surface-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>

                  <button
                    onClick={() => search(query, nextPageToken)}
                    disabled={!nextPageToken || loading}
                    className="rounded-lg border border-skate-border px-4 py-2 font-medium text-text-secondary hover:bg-skate-surface-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}