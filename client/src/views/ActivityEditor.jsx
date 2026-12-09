import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api, { errorMessage } from "../helpers/api";
import useSpots from "../stores/useSpots";
import { toast } from "../helpers/toast";
import { capitalize } from "../helpers/helpers";
import Button from "../components/Button";
import Field from "../components/Field";
import Icon from "../components/Icon";
import { Card, ErrorState, Page, PageHeader } from "../components/Page";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

const toForm = (a) => ({
  date: a?.date ? String(a.date).slice(0, 10) : today(),
  trickName: a?.trickName || "",
  categoryId: a?.categoryId ? String(a.categoryId) : "",
  durationMinutes: a?.durationMinutes ? String(a.durationMinutes) : "",
  rating: a?.rating || 0,
  videoUrl: a?.videoUrl || "",
  notes: a?.notes || "",
});

/** Log (/activities/create) or edit (/activities/:id/edit) a session. */
export default function ActivityEditor() {
  const { id } = useParams();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");

  // Mode edit: ambil data session untuk mengisi form
  async function fetchActivity() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get(`/activities/${id}`);

      setActivity(data.activity);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) fetchActivity();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- fetch ulang kalau id berubah

  return (
    <Page width="max-w-2xl">
      <PageHeader
        back={{ to: "/activities", label: "All sessions" }}
        eyebrow={id ? "Edit session" : "New session"}
        title={id ? "Edit session" : "Log a session"}
        description="Note what you worked on and how it felt."
      />
      {loading ? (
        <div className="h-[520px] animate-pulse rounded-xl bg-panel" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchActivity} />
      ) : (
        <ActivityForm key={id || "new"} initial={toForm(activity)} activityId={id} />
      )}
    </Page>
  );
}

function ActivityForm({ initial, activityId }) {
  const navigate = useNavigate();
  const { categories, fetchCategories } = useSpots();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const bind = (field) => ({ value: form[field], onChange: (e) => set(field, e.target.value) });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    // Optional fields are omitted when empty so the API stores null.
    const payload = {
      date: form.date,
      trickName: form.trickName.trim(),
      categoryId: Number(form.categoryId) || undefined,
      durationMinutes: Number(form.durationMinutes) || undefined,
      rating: form.rating || undefined,
      videoUrl: form.videoUrl.trim() || undefined,
      notes: form.notes.trim(), // empty string clears notes on edit
    };
    try {
      if (activityId) await api.put(`/activities/${activityId}`, payload);
      else await api.post("/activities", payload);
      toast({ text: activityId ? "Session updated." : "Session logged. Keep pushing!", type: "success" });
      navigate("/activities");
    } catch (err) {
      const fieldErrors = err.response?.data?.errors;
      toast({ text: fieldErrors?.[0]?.message || errorMessage(err, "Couldn't save the session."), type: "error" });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="grid gap-6 sm:grid-cols-[1fr_180px]">
          <Field label="Trick" placeholder="e.g. Kickflip" required {...bind("trickName")} />
          <Field label="Date" type="date" required max={today()} {...bind("date")} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field as="select" label="Category" {...bind("categoryId")}>
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {capitalize(c.name)}
              </option>
            ))}
          </Field>
          <Field label="Duration (minutes)" type="number" min="1" placeholder="45" {...bind("durationMinutes")} />
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold tracking-wide text-dim">How did it go?</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set("rating", form.rating === n ? 0 : n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={form.rating === n}
                className="rounded-md p-1.5 text-accent transition-transform hover:scale-110"
              >
                <Icon name="star" filled={n <= form.rating} className={`size-7 ${n > form.rating ? "text-line-strong" : ""}`} />
              </button>
            ))}
          </div>
        </fieldset>

        <Field label="Video link" type="url" placeholder="https://youtu.be/…" hint="Optional clip of the session." {...bind("videoUrl")} />
        <Field as="textarea" label="Notes" rows={4} placeholder="What clicked? What to work on next time?" {...bind("notes")} />
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" to="/activities">
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {activityId ? "Save changes" : "Log session"}
        </Button>
      </div>
    </form>
  );
}
