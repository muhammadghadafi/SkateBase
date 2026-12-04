/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useMemo, useRef, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";

export const SpotsContext = createContext(null);

export function SpotsProvider({ children }) {
  const [spots, setSpots] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const cacheRef = useRef(new Map());
  const reqIdRef = useRef(0);

  const fetchSpots = useCallback(async (params = {}) => {
    const key = JSON.stringify(params || {});
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/spots", { params });
      if (reqId !== reqIdRef.current) return;
      const list = data.spots || [];
      setSpots(list);
      cacheRef.current.set(key, { spots: list, meta: data });
      return data;
    } catch (err) {
      if (reqId !== reqIdRef.current) return;
      setError(err.response?.data?.message || "Failed to load spots.");
      setSpots([]);
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.get("/categories");
      setCategories(data.categories || []);
      return data.categories || [];
    } catch (err) {
      console.error(err);
      return [];
    }
  }, []);

  const createSpot = useCallback(async (payload) => {
    const { data } = await api.post("/spots", payload);
    cacheRef.current.clear();
    return data;
  }, []);

  const updateSpot = useCallback(async (id, payload) => {
    const { data } = await api.put(`/spots/${id}`, payload);
    setSpots((prev) => prev.map((s) => (s.id === id ? { ...s, ...data.spot } : s)));
    cacheRef.current.clear();
    return data;
  }, []);

  const deleteSpot = useCallback(async (id) => {
    await api.delete(`/spots/${id}`);
    setSpots((prev) => prev.filter((s) => s.id !== id));
    cacheRef.current.clear();
  }, []);

  const toggleFavorite = useCallback(async (spot) => {
    try {
      if (spot.isFavorited) {
        await api.delete(`/favorites/${spot.id}`);
        toast({ text: "Spot removed from favorites.", type: "success" });
      } else {
        await api.post("/favorites", { spotId: spot.id });
        toast({ text: "Spot saved successfully!", type: "success" });
      }
      setSpots((prev) =>
        prev.map((s) =>
          s.id === spot.id ? { ...s, isFavorited: !s.isFavorited } : s
        )
      );
      cacheRef.current.clear();
    } catch (error) {
      toast({
        text: error.response?.data?.message || "Failed to update spot favorite. Please try again.",
        type: "error",
      });
    }
  }, []);

  const value = useMemo(
    () => ({
      spots,
      categories,
      loading,
      error,
      fetchSpots,
      fetchCategories,
      createSpot,
      updateSpot,
      deleteSpot,
      toggleFavorite,
    }),
    [spots, categories, loading, error, fetchSpots, fetchCategories, createSpot, updateSpot, deleteSpot, toggleFavorite]
  );

  return <SpotsContext.Provider value={value}>{children}</SpotsContext.Provider>;
}