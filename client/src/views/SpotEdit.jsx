import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api from "@/lib/api";
import SpotForm from "@/components/SpotForm";
import Button from "@/components/Button";
import Loading from "@/components/Loading";

export default function SpotEdit() {
  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/spots/${id}`);
        setSpot(data.spot || null);
      } catch (err) {
        setError(err.response?.data?.message || "Spot not found.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading && !spot) return <Loading message="Loading spot…" />;
  if (error) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center p-6">
      <div className="text-center rounded-xl border border-skate-border bg-skate-surface p-8">
        <p className="text-text-secondary mb-4">{error}</p>
        <Button onClick={() => navigate("/spots")}>Back to spots</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate(`/spots/${id}`)}>
            ← Back to spot
          </Button>
        </div>
        <h1 className="font-display text-3xl font-bold text-text mb-2">Edit Spot</h1>
        <p className="text-text-muted text-sm mb-10">Update the spot details.</p>
        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-sm">
          <SpotForm spot={spot} onSave={() => navigate(`/spots/${id}`)} onCancel={() => navigate(`/spots/${id}`)} />
        </div>
      </div>
    </div>
  );
}