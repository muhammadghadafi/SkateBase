import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";
import Button from "@/components/Button";
import { formatDate, formatDuration } from "@/lib/helpers";

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trick, setTrick] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();
  const isAuthenticated = authStore.isAuthenticated();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get("/activities", { params: { trick: trick || undefined, limit: 20 } });
        setActivities(data.activities || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load activities.");
      } finally {
        setLoading(false);
      }
    })();
  }, [trick, reloadKey]);

  async function handleDelete(id) {
    if (!window.confirm("Delete this activity?")) return;
    try {
      await api.delete(`/activities/${id}`);
      toast({ text: "Activity deleted.", type: "success" });
      setActivities((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      toast({ text: err.response?.data?.message || "Failed to delete activity.", type: "error" });
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center"><div className="h-40 w-40 rounded-2xl border border-skate-border bg-skate-surface-2 animate-pulse" /></div>
  );

  return (
    <div className="min-h-screen bg-skate-bg">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-text">Activities</h1>
            <p className="text-text-muted text-sm">Your skateboarding session history.</p>
          </div>
          {isAuthenticated && (
            <Link to="/activities/create" className="self-start md:self-center"><Button>+ Log Activity</Button></Link>
          )}
        </div>

        <div className="rounded-xl border border-skate-border bg-skate-surface p-5 shadow-sm mb-8">
          <form onSubmit={(e) => { e.preventDefault(); setReloadKey((k) => k + 1); }} className="flex flex-col sm:flex-row gap-4 items-end">
            <input type="text" value={trick} onChange={(e) => setTrick(e.target.value)} placeholder="Filter by trick name..." className="flex-1 rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-3 text-sm text-text outline-none focus:border-slate-400" />
            <button type="submit" className="rounded-lg bg-slate-200 px-4 py-3 text-sm font-bold text-[#17232e] hover:bg-white transition-colors">Filter</button>
          </form>
        </div>

        {error ? (
          <div className="text-center py-20 rounded-xl border border-skate-border bg-skate-surface p-6">
            <p className="text-text-secondary mb-4">{error}</p>
            <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto border border-skate-border rounded-xl bg-skate-surface">
              <table className="w-full text-left">
                <thead className="bg-skate-surface-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <tr>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Trick</th>
                    <th className="px-5 py-4">Duration</th>
                    <th className="px-5 py-4">Rating</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.length === 0 ? (
                    <tr><td colSpan="6" className="px-5 py-12 text-center text-text-muted">No activities yet. Log your first session!</td></tr>
                  ) : (
                    activities.map((a) => (
                      <tr key={a.id} className="border-t border-skate-border/50 hover:bg-skate-surface-2 transition-colors">
                        <td className="px-5 py-4 text-sm text-text">{formatDate(a.date)}</td>
                        <td className="px-5 py-4 text-sm font-medium text-text">{a.trickName}</td>
                        <td className="px-5 py-4 text-sm text-text-secondary">{formatDuration(a.durationMinutes)}</td>
                        <td className="px-5 py-4 text-sm">{a.rating ? Array.from({ length: a.rating }, () => "★").join("") + Array.from({ length: 5 - a.rating }, () => "☆").join("") : "–"}</td>
                        <td className="px-5 py-4 text-sm text-text-secondary">{a.Category?.name || "–"}</td>
                        <td className="px-5 py-4 text-right text-sm">
                          <Button variant="ghost" onClick={() => navigate(`/activities/${a.id}/edit`)} className="text-xs px-3 py-1.5">Edit</Button>
                          <Button variant="danger" onClick={() => handleDelete(a.id)} className="text-xs px-3 py-1.5">Delete</Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
