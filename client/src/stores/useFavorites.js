import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import api, { errorMessage } from '../helpers/api'
import { toast } from '../helpers/toast'
import useAuth from './useAuth'

// Field tutorial yang disimpan beda nama dengan hasil search YouTube
function toVideo(tutorial) {
    return {
        videoId: tutorial.videoId,
        title: tutorial.title,
        channelName: tutorial.channelTitle,
        thumbnail: tutorial.thumbnailUrl,
        url: tutorial.videoUrl,
        durationSeconds: tutorial.duration,
    }
}

// Spot & tutorial yang disimpan user. Jadi sumber data untuk semua tombol hati di app
const useFavorites = create(
    devtools(
        immer((set, get) => ({
            spots: [],
            videos: [],
            status: "idle", // idle | loading | ready | error
            error: "",
            pending: {}, // toggle yang lagi jalan, contoh "spot:3"

            reset: () => set((state) => {
                state.spots = []
                state.videos = []
                state.status = "idle"
                state.error = ""
                state.pending = {}
            }, false, "favorites/reset"),

            fetchFavorites: async () => {
                if (!useAuth.getState().token) return get().reset()

                set({ status: "loading", error: "" }, false, "favorites/fetchPending")
                try {
                    const [spots, videos] = await Promise.all([
                        api.get("/favorites", { params: { limit: 100 } }),
                        api.get("/favorite-tutorials"),
                    ])

                    set({
                        spots: spots.data.spots || [],
                        videos: (videos.data.tutorials || []).map(toVideo),
                        status: "ready",
                    }, false, "favorites/fetchSuccess")
                } catch (error) {
                    set({ status: "error", error: errorMessage(error, "Failed to load favorites.") }, false, "favorites/fetchFailed")
                }
            },

            // Sebelum favorites ke-load, pakai flag isFavorited dari server
            isSpotSaved: (spot) =>
                get().status === "ready" ? get().spots.some((s) => s.id === spot.id) : Boolean(spot.isFavorited),

            isVideoSaved: (videoId) => get().videos.some((v) => v.videoId === videoId),

            toggleSpot: async (spot) => {
                const isSaved = get().isSpotSaved(spot)

                return toggle(set, get, `spot:${spot.id}`, {
                    request: () => (isSaved ? api.delete(`/favorites/${spot.id}`) : api.post("/favorites", { spotId: spot.id })),
                    // immer: langsung mutate draft state
                    update: (state) => {
                        if (isSaved) state.spots = state.spots.filter((s) => s.id !== spot.id)
                        else state.spots.unshift({ ...spot, isFavorited: true })
                    },
                    message: isSaved ? "Spot removed from favorites." : "Spot saved to favorites.",
                })
            },

            toggleVideo: async (video) => {
                const isSaved = get().isVideoSaved(video.videoId)

                return toggle(set, get, `video:${video.videoId}`, {
                    request: () =>
                        isSaved
                            ? api.delete(`/favorite-tutorials/${video.videoId}`)
                            : api.post("/favorite-tutorials", {
                                videoId: video.videoId,
                                title: video.title,
                                thumbnailUrl: video.thumbnail,
                                channelTitle: video.channelName,
                                videoUrl: video.url || `https://www.youtube.com/watch?v=${video.videoId}`,
                                duration: video.durationSeconds ?? undefined,
                            }),
                    update: (state) => {
                        if (isSaved) state.videos = state.videos.filter((v) => v.videoId !== video.videoId)
                        else state.videos.unshift(video)
                    },
                    message: isSaved ? "Tutorial removed from favorites." : "Tutorial saved to favorites.",
                })
            },
        }))
        , { name: "favorites" })
)

// Dipakai toggleSpot & toggleVideo: cegah double click, request ke server, lalu update state
async function toggle(set, get, key, { request, update, message }) {
    if (!useAuth.getState().token) {
        toast({ text: "Sign in to save favorites." })
        return false
    }
    if (get().pending[key]) return false

    set((state) => {
        state.pending[key] = true
    }, false, "favorites/togglePending")
    try {
        await request()

        set(update, false, "favorites/toggleSuccess")
        toast({ text: message, type: "success" })
        return true
    } catch (error) {
        toast({ text: errorMessage(error, "Couldn't update favorites."), type: "error" })
        return false
    } finally {
        set((state) => {
            delete state.pending[key]
        }, false, "favorites/toggleDone")
    }
}

// Kosongkan favorites setiap user logout
useAuth.subscribe((state, prev) => {
    if (prev.token && !state.token) useFavorites.getState().reset()
})

export default useFavorites
