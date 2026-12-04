/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import authStore from "@/store/authStore";

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const [favoriteSpots, setFavoriteSpots] = useState([]);
  const [favoriteTutorials, setFavoriteTutorials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const reqIdRef = useRef(0);

  const clear = useCallback(() => {
    setFavoriteSpots([]);
    setFavoriteTutorials([]);
    setError("");
  }, []);

  const fetchFavorites = useCallback(async () => {
    if (!authStore.isAuthenticated()) {
      clear();
      return;
    }
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    try {
      const [spotsRes, tutorialsRes] = await Promise.all([
        api.get("/favorites"),
        api.get("/favorite-tutorials"),
      ]);
      if (reqId !== reqIdRef.current) return;
      setFavoriteSpots(spotsRes.data.spots || []);
      setFavoriteTutorials(tutorialsRes.data.tutorials || []);
    } catch (err) {
      if (reqId !== reqIdRef.current) return;
      setError(err.response?.data?.message || "Failed to load favorites.");
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, [clear]);

  const removeSpot = useCallback(async (spotId) => {
    try {
      await api.delete(`/favorites/${spotId}`);
      setFavoriteSpots((prev) => prev.filter((s) => s.id !== spotId));
      toast({ text: "Spot removed from favorites.", type: "success" });
    } catch (err) {
      toast({ text: err.response?.data?.message || "Failed to update spot favorite. Please try again.", type: "error" });
    }
  }, []);

  const removeTutorial = useCallback(async (videoId) => {
    try {
      await api.delete(`/favorite-tutorials/${videoId}`);
      setFavoriteTutorials((prev) => prev.filter((t) => t.videoId !== videoId));
      toast({ text: "Tutorial removed from favorites.", type: "success" });
    } catch (err) {
      toast({ text: err.response?.data?.message || "Failed to update tutorial favorite. Please try again.", type: "error" });
    }
  }, []);

  const value = useMemo(
    () => ({
      favoriteSpots,
      favoriteTutorials,
      loading,
      error,
      fetchFavorites,
      clear,
      removeSpot,
      removeTutorial,
    }),
    [favoriteSpots, favoriteTutorials, loading, error, fetchFavorites, clear, removeSpot, removeTutorial]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export const FavoritesContextInstance = FavoritesContext;

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}