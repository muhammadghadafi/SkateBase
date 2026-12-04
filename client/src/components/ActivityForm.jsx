import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import Button from "@/components/Button";
import baseUrl from "@/constants/baseUrl";

const INPUT = "w-full rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-3 text-sm text-text outline-none focus:border-skate-accent";

export default function ActivityForm({ activity: initialActivity, onSave, onCancel }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(initialActivity || id);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ date: "", trickName: "", categoryId: "", durationMinutes: "", notes: "", rating: "", videoUrl: "" });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${baseUrl}/categories`);
        setCategories(data.categories || []);
      } catch (err) {
        console.error(err);
      }
      const apply = (a) => {
        const d = a.date ? new Date(a.date).toISOString().slice(0, 16) : "";
        setForm({ date: d, trickName: a.trickName || "", categoryId: String(a.categoryId || ""), durationMinutes: String(a.durationMinutes || ""), notes: a.notes || "", rating: String(a.rating || ""), videoUrl: a.videoUrl || "" });
      };
      if (initialActivity) {
        apply(initialActivity);
      } else if (id) {
        try {
          const { data } = await api.get(`/activities/${id}`);
          apply(data.activity);
        } catch (err) {
          toast({ text: err.response?.data?.message || "Failed to load activity.", type: "error" });
        }
      }
    })();
  }, [initialActivity, id]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const payload = { date: form.date, trickName: form.trickName, categoryId: Number(form.categoryId) || undefined, durationMinutes: Number(form.durationMinutes) || undefined, notes: form.notes, rating: Number(form.rating) || undefined, videoUrl: form.videoUrl };
    setSaving(true);
    try {
      if (isEdit) await api.put(`/activities/${initialActivity?.id || id}`, payload);
      else await api.post("/activities", payload);
      toast({ text: isEdit ? "Activity updated." : "Activity created.", type: "success" });
      if (onSave) onSave();
      else navigate("/activities");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save activity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="rounded-lg border border-red-900/50 bg-red-900/10 p-4 text-red-300 text-sm">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Date</label>
          <input type="datetime-local" value={form.date} onChange={(e) => handleChange("date", e.target.value)} className={INPUT} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Trick</label>
          <input type="text" value={form.trickName} onChange={(e) => handleChange("trickName", e.target.value)} placeholder="Kickflip" className={INPUT} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Category</label>
          <select value={form.categoryId} onChange={(e) => handleChange("categoryId", e.target.value)} className={INPUT}>
            <option value="">None</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Duration</label>
          <input type="number" value={form.durationMinutes} onChange={(e) => handleChange("durationMinutes", e.target.value)} placeholder="min" className={INPUT} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Rating</label>
          <select value={form.rating} onChange={(e) => handleChange("rating", e.target.value)} className={INPUT}>
            <option value="">None</option>
            {[1, 2, 3, 4, 5].map((r) => (<option key={r} value={r}>{r}</option>))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Video</label>
          <input type="url" value={form.videoUrl} onChange={(e) => handleChange("videoUrl", e.target.value)} placeholder="youtu.be/..." className={INPUT} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Notes</label>
        <textarea rows="4" value={form.notes} onChange={(e) => handleChange("notes", e.target.value)} placeholder="Notes..." className={INPUT} />
      </div>
      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-skate-border/50">
        <button type="button" onClick={onCancel ? onCancel : () => navigate("/activities")} className="flex-1 rounded-lg border border-skate-border bg-transparent px-4 py-3 text-sm font-bold text-text-secondary hover:bg-skate-surface-2 transition-colors">Cancel</button>
        <Button type="submit" loading={saving} disabled={saving}>{saving ? "Saving…" : isEdit ? "Update Activity" : "Log Activity"}</Button>
      </div>
    </form>
  );
}