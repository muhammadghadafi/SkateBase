import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";
import Icon from "@/components/Icon";
import Button from "@/components/Button";
import SpotPlaceholder from "@/components/SpotPlaceholder";
import { spotImageFor } from "@/lib/spotImages";

export default function SpotDetail() {
  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  const { id } = useParams();
  const navigate = useNavigate();
  const user = authStore.getUser();
  const isAuthenticated = authStore.isAuthenticated();

  async function toggleFavorite() {
    if (!isAuthenticated) {
      toast({ text: "Sign in to save spots.", type: "error" });
      navigate("/login");
      return;
    }

    try {
      if (spot.isFavorited) {
        await api.delete(`/favorites/${spot.id}`);
      } else {
        await api.post("/favorites", { spotId: spot.id });
      }

      const updatedSpot = {
        ...spot,
        isFavorited: !spot.isFavorited,
        favoriteCount: Math.max(
          0,
          Number(spot.favoriteCount || 0) + (spot.isFavorited ? -1 : 1)
        ),
      };

      setSpot(updatedSpot);

      toast({
        text: updatedSpot.isFavorited
          ? "Added to favorites."
          : "Removed from favorites.",
        type: "success",
      });
    } catch (err) {
      toast({
        text:
          err.response?.data?.message || "Failed to update favorites.",
        type: "error",
      });
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this spot?")) return;

    try {
      await api.delete(`/spots/${id}`);
      toast({ text: "Spot deleted.", type: "success" });
      navigate("/spots");
    } catch {
      toast({ text: "Delete failed.", type: "error" });
    }
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await api.get(`/spots/${id}`);
        setSpot(data.spot || null);
      } catch (err) {
        setError(err.response?.data?.message || "Spot not found.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#17232e]">
        <div className="h-48 w-48 animate-pulse rounded-2xl border border-slate-700 bg-[#10191f]" />
      </div>
    );
  }

  if (error || !spot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#17232e] p-6">
        <div className="rounded-xl border border-slate-700 bg-[#10191f] p-8 text-center">
          <p className="mb-4 text-slate-400">
            {error || "Spot not found."}
          </p>
          <Button onClick={() => navigate("/spots")}>Back</Button>
        </div>
      </div>
    );
  }

  const isOwner = user && spot.creator?.id === user.id;
  const localImage = spotImageFor(spot.name);
  const hasImage = Boolean(localImage || spot.imageUrl) && !imgFailed;

  const lat = spot.latitude != null ? Number(spot.latitude) : null;
  const lng = spot.longitude != null ? Number(spot.longitude) : null;

  const hasValidCoords =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  const mapsUrl = hasValidCoords
    ? `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`
    : null;

  return (
    <div className="min-h-screen bg-[#17232e]">
      <div className="mx-auto max-w-5xl px-6 py-8">
        {/* Back navigation */}
        <Link
          to="/spots"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-white"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to spots
        </Link>

        {/* Main card */}
        <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-[#10191f] shadow-xl shadow-black/20">
          {/* Spot image */}
          <div className="relative h-72 overflow-hidden sm:h-96">
            {hasImage ? (
              <img
                src={localImage || spot.imageUrl}
                alt={spot.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <SpotPlaceholder
                categoryName={spot.Category?.name}
                className="absolute inset-0 h-full w-full"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#10191f]/40 via-transparent to-transparent" />

            {/* Image category badge */}
            <div className="absolute left-4 top-4">
              <span className="inline-flex items-center rounded-lg border border-white/20 bg-[#101820]/80 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md">
                {spot.Category?.name || "Spot"}
              </span>
            </div>
          </div>

          {/* Spot information */}
          <div className="p-6 sm:p-9">
            <div className="mb-4">
              <span className="inline-flex items-center rounded-md border border-slate-500/50 bg-slate-400/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-300">
                {spot.Category?.name || "Spot"}
              </span>
            </div>

            <h1 className="mb-4 font-display text-3xl font-bold text-slate-100 sm:text-4xl">
              {spot.name}
            </h1>

            {spot.description && (
              <p className="mb-7 text-base leading-relaxed text-slate-400 sm:text-lg">
                {spot.description}
              </p>
            )}

            {/* Spot metadata */}
            <div className="grid grid-cols-1 gap-5 border-t border-slate-700/60 pt-6 text-sm text-slate-400 sm:grid-cols-2">
              <p className="flex min-w-0 items-center gap-2.5">
                <Icon
                  name="mapPin"
                  className="h-5 w-5 shrink-0 text-slate-500"
                />
                <span className="break-words">
                  {spot.address || "No address"}
                </span>
              </p>

              <p className="flex items-center gap-2.5">
                <Icon
                  name="user"
                  className="h-5 w-5 shrink-0 text-slate-500"
                />
                by{" "}
                <span className="font-medium text-slate-200">
                  {spot.creator?.username || "–"}
                </span>
              </p>

              <p className="flex items-center gap-2.5">
                <Icon
                  name="clock"
                  className="h-5 w-5 shrink-0 text-slate-500"
                />
                {spot.latitude}, {spot.longitude}
              </p>

              <p className="flex items-center gap-2.5">
                <Icon
                  name="star"
                  className="h-5 w-5 shrink-0 text-slate-500"
                />
                {spot.favoriteCount || 0} saves
              </p>
            </div>

            {/* Google Maps */}
            {mapsUrl && (
              <div className="mt-7">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300/20 bg-slate-200 px-5 py-3 text-sm font-bold text-[#17232e] shadow-lg transition-all duration-200 hover:border-white hover:bg-white hover:shadow-slate-300/10"
                >
                  <Icon name="mapPin" className="h-4 w-4" />
                  Open in Google Maps
                  <Icon name="arrowUpRight" className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-8 flex flex-wrap gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={toggleFavorite}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-200 ${
                spot.isFavorited
                  ? "border border-slate-300/30 bg-slate-200 text-[#17232e] hover:bg-white"
                  : "border border-slate-600 bg-[#10191f] text-slate-300 hover:border-slate-400 hover:bg-slate-700/50 hover:text-white"
              }`}
            >
              <Icon
                name="heart"
                className={`h-5 w-5 ${spot.isFavorited ? "fill-current" : ""}`}
              />
              {spot.isFavorited ? "Saved" : "Save spot"}
            </button>
          )}

          {isOwner && (
            <Link
              to={`/spots/${id}/edit`}
              className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm font-bold text-slate-300 transition-colors hover:border-slate-400 hover:bg-slate-700/50 hover:text-white"
            >
              Edit
            </Link>
          )}

          {isOwner && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-xl border border-red-900/50 px-5 py-2.5 text-sm font-bold text-red-400 transition-colors hover:bg-red-900/20 hover:text-red-300"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}