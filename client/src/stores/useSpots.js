import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import api, { errorMessage } from '../helpers/api'

// List spot (search / filter / page) + list category yang dipakai di filter & form
const useSpots = create(
    devtools((set, get) => ({
        spots: [],
        totalSpots: 0,
        totalPages: 1,
        loading: false,
        error: "",
        categories: [],
        requestId: 0,

        fetchSpots: async (params = {}) => {
            const requestId = get().requestId + 1
            set({ requestId, loading: true, error: "" }, false, "spots/fetchPending")
            try {
                const { data } = await api.get("/spots", { params })
                if (requestId !== get().requestId) return // sudah ada search yang lebih baru

                set({
                    spots: data.spots || [],
                    totalSpots: data.totalSpots || 0,
                    totalPages: data.totalPages || 1,
                    loading: false,
                }, false, "spots/fetchSuccess")
            } catch (error) {
                if (requestId !== get().requestId) return

                set({ spots: [], loading: false, error: errorMessage(error, "Failed to load spots.") }, false, "spots/fetchFailed")
            }
        },

        // Category cukup di-fetch sekali, selanjutnya pakai cache
        fetchCategories: async () => {
            if (get().categories.length) return
            try {
                const { data } = await api.get("/categories")

                set({ categories: data.categories || [] }, false, "spots/fetchCategories")
            } catch {
                // filter & form tetap jalan tanpa list category
            }
        },
    }), { name: "spots" })
)

export default useSpots
