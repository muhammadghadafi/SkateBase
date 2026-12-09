import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion } from "motion/react";
import api, { errorMessage } from "../helpers/api";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import { toast } from "../helpers/toast";
import { capitalize, formatDate } from "../helpers/helpers";
import Button from "../components/Button";
import Icon from "../components/Icon";
import Avatar from "../components/Avatar";
import SpotImage from "../components/SpotImage";
import { BackLink, Card, ErrorState, Page } from "../components/Page";
import { Reveal, SplitText } from "../components/Motion";

function validCoords(spot) {
  const lat = Number(spot.latitude);
  const lng = Number(spot.longitude);
  const ok = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return ok ? { lat, lng } : null;
}

export default function SpotDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuth((state) => state.user);
  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const saved = useFavorites((state) => (spot ? state.isSpotSaved(spot) : false));
  const pending = useFavorites((state) => Boolean(state.pending[`spot:${id}`]));
  const toggleSpot = useFavorites((state) => state.toggleSpot);
  const [deleting, setDeleting] = useState(false);

  async function fetchSpot() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get(`/spots/${id}`);

      setSpot(data.spot);
    } catch (error) {
      setError(errorMessage(error, "Spot not found."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSpot();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- fetch ulang kalau id berubah

  if (loading) {
    return (
      <Page width="max-w-6xl">
        <div className="aspect-[21/9] animate-pulse rounded-2xl bg-panel" />
        <div className="mt-8 h-10 w-1/2 animate-pulse rounded bg-panel" />
      </Page>
    );
  }

  if (error) {
    return (
      <Page width="max-w-6xl">
        <BackLink to="/spots">All spots</BackLink>
        <ErrorState message={error} onRetry={fetchSpot} />
      </Page>
    );
  }

  const canManage = user && (spot.creator?.id === user.id || user.role === "admin");
  const coords = validCoords(spot);
  const saves = Math.max(0, (spot.favoriteCount || 0) + Number(saved) - Number(Boolean(spot.isFavorited)));

  async function handleDelete() {
    if (!window.confirm(`Delete "${spot.name}"? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await api.delete(`/spots/${spot.id}`);
      toast({ text: "Spot deleted.", type: "success" });
      navigate("/spots");
    } catch (err) {
      toast({ text: errorMessage(err, "Couldn't delete the spot."), type: "error" });
      setDeleting(false);
    }
  }

  return (
    <Page width="max-w-6xl">
      <BackLink to="/spots">All spots</BackLink>

      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line sm:aspect-[21/9]">
        <motion.div initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: [0.2, 0.75, 0.2, 1] }} className="h-full w-full">
          <SpotImage spot={spot} />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          {spot.Category?.name && (
            <Reveal delay={0.2} y={10}>
              <span className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold tracking-wider text-ink uppercase">
                {spot.Category.name}
              </span>
            </Reveal>
          )}
          <SplitText lines={[spot.name]} delay={0.3} className="font-display text-5xl sm:text-7xl" />
          {spot.address && (
            <p className="mt-3 flex items-center gap-2 text-fg/80">
              <Icon name="mapPin" className="size-4" /> {spot.address}
            </p>
          )}
        </div>
      </div>

      <Reveal delay={0.4} className="mt-6 flex flex-wrap gap-3">
        {user && (
          <Button variant={saved ? "primary" : "outline"} loading={pending} onClick={() => toggleSpot(spot)}>
            {!pending && <Icon name="heart" filled={saved} className="size-4" />}
            {saved ? "Saved" : "Save spot"}
          </Button>
        )}
        {coords && (
          <Button variant="outline" href={`https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`}>
            <Icon name="external" className="size-4" /> Directions
          </Button>
        )}
        {canManage && (
          <div className="flex gap-3 sm:ml-auto">
            <Button variant="ghost" to={`/spots/${spot.id}/edit`}>
              <Icon name="edit" className="size-4" /> Edit
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              {!deleting && <Icon name="trash" className="size-4" />} Delete
            </Button>
          </div>
        )}
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
        <Reveal as="section" delay={0.1}>
          <p className="eyebrow mb-4">About this spot</p>
          <p className="text-lg leading-relaxed whitespace-pre-line text-fg/85">
            {spot.description || "No description yet."}
          </p>

          {coords && (
            <div className="mt-10 overflow-hidden rounded-xl border border-line">
              <iframe
                title={`Map of ${spot.name}`}
                src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=15&output=embed`}
                className="h-80 w-full grayscale-[60%] invert-[90%] hue-rotate-180"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </Reveal>

        <Reveal as="aside" delay={0.2}>
          <Card className="divide-y divide-line">
            <dl className="grid grid-cols-2 gap-px">
              {[
                ["Category", capitalize(spot.Category?.name) || "–"],
                ["Saves", saves],
                ["Latitude", coords ? coords.lat.toFixed(5) : "–"],
                ["Longitude", coords ? coords.lng.toFixed(5) : "–"],
              ].map(([label, value]) => (
                <div key={label} className="p-5">
                  <dt className="eyebrow">{label}</dt>
                  <dd className="mt-2 text-lg font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center gap-3 p-5">
              <Avatar src={spot.creator?.avatarUrl} name={spot.creator?.username} className="size-10 text-xs" />
              <div>
                <p className="text-sm text-mute">Added by</p>
                <p className="font-semibold">@{spot.creator?.username || "unknown"}</p>
              </div>
              <p className="ml-auto text-xs text-mute">{formatDate(spot.createdAt)}</p>
            </div>
          </Card>
        </Reveal>
      </div>
    </Page>
  );
}
