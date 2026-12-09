import { create } from "zustand";
import api, { errorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import useAuthStore from "@/store/authStore";

// Saved tutorials come back with different field names than search results.
const toVideo = (t) => ({
  videoId: t.videoId,
  title: t.title,
  channelName: t.channelTitle,
  thumbnail: t.thumbnailUrl,
  url: t.videoUrl,
  durationSeconds: t.duration,
});

/**
 * The signed-in user's saved spots and tutorials.
 * Once loaded it is the source of truth for every heart button in the app.
 */
const useFavoriteStore = create((set, get) => ({
  spots: [],
  videos: [],
  status: "idle", // idle | loading | ready | error
  error: "",
  pending: {}, // keys of toggles in flight, e.g. "spot:3"

  reset: () => set({ spots: [], videos: [], status: "idle", error: "", pending: {} }),

  fetchFavorites: async () => {
    if (!useAuthStore.getState().token) return get().reset();
    set({ status: "loading", error: "" });
    try {
      const [spots, videos] = await Promise.all([api.get("/favorites", { params: { limit: 100 } }), api.get("/favorite-tutorials")]);
      set({
        spots: spots.data.spots || [],
        videos: (videos.data.tutorials || []).map(toVideo),
        status: "ready",
      });
    } catch (error) {
      set({ status: "error", error: errorMessage(error, "Failed to load favorites.") });
    }
  },

  /** Whether a spot is saved; falls back to the server flag until favorites load. */
  isSpotSaved: (spot) =>
    get().status === "ready" ? get().spots.some((s) => s.id === spot.id) : Boolean(spot.isFavorited),

  isVideoSaved: (videoId) => get().videos.some((v) => v.videoId === videoId),

  toggleSpot: (spot) =>
    toggle(set, get, `spot:${spot.id}`, get().isSpotSaved(spot), {
      remove: () => api.delete(`/favorites/${spot.id}`),
      add: () => api.post("/favorites", { spotId: spot.id }),
      apply: (saved) => ({
        spots: saved ? [{ ...spot, isFavorited: true }, ...get().spots] : get().spots.filter((s) => s.id !== spot.id),
      }),
      noun: "Spot",
    }),

  toggleVideo: (video) =>
    toggle(set, get, `video:${video.videoId}`, get().isVideoSaved(video.videoId), {
      remove: () => api.delete(`/favorite-tutorials/${video.videoId}`),
      add: () =>
        api.post("/favorite-tutorials", {
          videoId: video.videoId,
          title: video.title,
          thumbnailUrl: video.thumbnail,
          channelTitle: video.channelName,
          videoUrl: video.url || `https://www.youtube.com/watch?v=${video.videoId}`,
          duration: video.durationSeconds ?? undefined,
        }),
      apply: (saved) => ({
        videos: saved ? [video, ...get().videos] : get().videos.filter((v) => v.videoId !== video.videoId),
      }),
      noun: "Tutorial",
    }),
}));

async function toggle(set, get, key, isSaved, { remove, add, apply, noun }) {
  if (!useAuthStore.getState().token) {
    toast({ text: "Sign in to save favorites." });
    return false;
  }
  if (get().pending[key]) return false;

  set({ pending: { ...get().pending, [key]: true } });
  try {
    await (isSaved ? remove() : add());
    set(apply(!isSaved));
    toast({ text: isSaved ? `${noun} removed from favorites.` : `${noun} saved to favorites.`, type: "success" });
    return true;
  } catch (error) {
    toast({ text: errorMessage(error, "Couldn't update favorites."), type: "error" });
    return false;
  } finally {
    const pending = { ...get().pending };
    delete pending[key];
    set({ pending });
  }
}

// Clear saved items whenever the user signs out.
useAuthStore.subscribe((state, prev) => {
  if (prev.token && !state.token) useFavoriteStore.getState().reset();
});

export default useFavoriteStore;
