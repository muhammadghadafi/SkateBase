import { create } from "zustand";
import api, { errorMessage } from "@/lib/api";

/** Spot listing (with search/filter/page) and the category list shared by forms and filters. */
const useSpotStore = create((set, get) => ({
  spots: [],
  totalSpots: 0,
  totalPages: 1,
  loading: false,
  error: "",
  categories: [],
  _requestId: 0,

  fetchSpots: async (params = {}) => {
    const requestId = get()._requestId + 1;
    set({ _requestId: requestId, loading: true, error: "" });
    try {
      const { data } = await api.get("/spots", { params });
      if (requestId !== get()._requestId) return; // a newer search replaced this one
      set({
        spots: data.spots || [],
        totalSpots: data.totalSpots || 0,
        totalPages: data.totalPages || 1,
        loading: false,
      });
    } catch (error) {
      if (requestId !== get()._requestId) return;
      set({ spots: [], loading: false, error: errorMessage(error, "Failed to load spots.") });
    }
  },

  /** Loads categories once; later calls reuse the cached list. */
  fetchCategories: async () => {
    if (get().categories.length) return;
    try {
      const { data } = await api.get("/categories");
      set({ categories: data.categories || [] });
    } catch {
      // Filters and forms still work without the list.
    }
  },
}));

export default useSpotStore;
