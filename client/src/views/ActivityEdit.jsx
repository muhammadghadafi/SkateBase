import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api from "@/lib/api";
import ActivityForm from "@/components/ActivityForm";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import Loading from "@/components/Loading";

export default function ActivityEdit() {
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/activities/${id}`);
        setActivity(data.activity || null);
      } catch (err) {
        setError(err.response?.data?.message || "Activity not found.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading && !activity) return <Loading message="Loading activity…" />;
  if (error) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center p-6">
      <div className="text-center rounded-xl border border-skate-border bg-skate-surface p-8">
        <p className="text-text-secondary mb-4">{error}</p>
        <Button onClick={() => navigate("/activities")}>Back to activities</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate(`/activities/${id}`)}>
            <Icon name="chevronLeft" className="w-4 h-4 mr-1.5" /> Back to activity
          </Button>
        </div>
        <h1 className="font-display text-3xl font-bold text-text mb-2">Edit Activity</h1>
        <p className="text-text-muted text-sm mb-10">Update your session.</p>
        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-sm">
          <ActivityForm activity={activity} onSave={() => navigate(`/activities/${id}`)} onCancel={() => navigate(`/activities/${id}`)} />
        </div>
      </div>
    </div>
  );
}