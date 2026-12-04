import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import Button from "@/components/Button";
import baseUrl from "@/constants/baseUrl";

const INPUT = "w-full rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-3 text-sm text-text outline-none focus:border-slate-400";

export default function SpotForm({ spot: initialSpot, onSave, onCancel }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(initialSpot || id);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", latitude: "", longitude: "", address: "", categoryId: "", imageUrl: "" });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${baseUrl}/categories`);
        setCategories(data.categories || []);
      } catch (err) {
        console.error(err);
      }
      if (initialSpot) {
        setForm({ name: initialSpot.name || "", description: initialSpot.description || "", latitude: String(initialSpot.latitude || ""), longitude: String(initialSpot.longitude || ""), address: initialSpot.address || "", categoryId: String(initialSpot.categoryId || ""), imageUrl: initialSpot.imageUrl || "" });
      } else if (id) {
        try {
          const { data } = await api.get(`/spots/${id}`);
          const s = data.spot;
          setForm({ name: s.name || "", description: s.description || "", latitude: String(s.latitude || ""), longitude: String(s.longitude || ""), address: s.address || "", categoryId: String(s.categoryId || ""), imageUrl: s.imageUrl || "" });
        } catch (err) {
          toast({ text: err.response?.data?.message || "Failed to load spot.", type: "error" });
        }
      }
    })();
  }, [initialSpot, id]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const payload = { name: form.name, description: form.description, latitude: Number(form.latitude), longitude: Number(form.longitude), address: form.address, categoryId: Number(form.categoryId), imageUrl: form.imageUrl?.trim() ? form.imageUrl.trim() : null };
    setSaving(true);
    try {
      if (isEdit) await api.put(`/spots/${initialSpot?.id || id}`, payload);
      else await api.post("/spots", payload);
      toast({ text: isEdit ? "Spot updated." : "Spot created.", type: "success" });
      if (onSave) onSave();
      else navigate("/spots");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save spot.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="rounded-lg border border-red-900/50 bg-red-900/10 p-4 text-red-300 text-sm">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Name</label>
          <input type="text" value={form.name} onChange={(e) => handleChange("name", e.target.value)} placeholder="Spot name" className={INPUT} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Category</label>
          <select value={form.categoryId} onChange={(e) => handleChange("categoryId", e.target.value)} className={INPUT}>
            <option value="">Select category</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Description</label>
        <textarea rows="4" value={form.description} onChange={(e) => handleChange("description", e.target.value)} placeholder="Describe this spot..." className={INPUT} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Latitude</label>
          <input type="number" step="any" value={form.latitude} onChange={(e) => handleChange("latitude", e.target.value)} placeholder="Latitude" className={INPUT} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Longitude</label>
          <input type="number" step="any" value={form.longitude} onChange={(e) => handleChange("longitude", e.target.value)} placeholder="Longitude" className={INPUT} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Address</label>
          <input type="text" value={form.address} onChange={(e) => handleChange("address", e.target.value)} placeholder="Address" className={INPUT} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Image URL (optional)</label>
        <input type="url" value={form.imageUrl} onChange={(e) => handleChange("imageUrl", e.target.value)} placeholder="https://example.com/photo.jpg — paste a direct image link" className={INPUT} />
      </div>
      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-skate-border/50">
        <button type="button" onClick={onCancel ? onCancel : () => navigate("/spots")} className="flex-1 rounded-lg border border-skate-border bg-transparent px-4 py-3 text-sm font-bold text-text-secondary hover:bg-skate-surface-2 transition-colors">Cancel</button>
        <Button type="submit" loading={saving} disabled={saving}>{saving ? "Saving…" : isEdit ? "Update Spot" : "Create Spot"}</Button>
      </div>
    </form>
  );
}