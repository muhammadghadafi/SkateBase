import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api, { errorMessage } from "../helpers/api";
import useSpots from "../stores/useSpots";
import { toast } from "../helpers/toast";
import { capitalize } from "../helpers/helpers";
import Button from "../components/Button";
import Field from "../components/Field";
import { Card, ErrorState, Page, PageHeader } from "../components/Page";

const EMPTY = { name: "", description: "", categoryId: "", address: "", latitude: "", longitude: "", imageUrl: "" };

const toForm = (spot) => Object.fromEntries(Object.keys(EMPTY).map((k) => [k, spot[k] == null ? "" : String(spot[k])]));

/** Create (/spots/create) or edit (/spots/:id/edit) a spot. */
export default function SpotEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const backTo = isEdit ? `/spots/${id}` : "/spots";

  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");

  // Mode edit: ambil data spot untuk mengisi form (reusable form, sama seperti FormMovie di materi)
  async function fetchSpot() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get(`/spots/${id}`);

      setSpot(data.spot);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isEdit) fetchSpot();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- fetch ulang kalau id berubah

  if (loading) {
    return (
      <Page width="max-w-3xl">
        <div className="h-[600px] animate-pulse rounded-xl bg-panel" />
      </Page>
    );
  }
  if (error) {
    return (
      <Page width="max-w-3xl">
        <ErrorState message={error} onRetry={fetchSpot} />
      </Page>
    );
  }

  return (
    <Page width="max-w-3xl">
      <PageHeader
        back={{ to: backTo, label: isEdit ? "Back to spot" : "All spots" }}
        eyebrow={isEdit ? "Edit spot" : "New spot"}
        title={isEdit ? spot.name : "Add a spot"}
        description={isEdit ? "Update the details for this spot." : "Share a place worth skating with the community."}
      />
      <SpotForm key={id || "new"} initial={spot ? toForm(spot) : EMPTY} spotId={id} backTo={backTo} />
    </Page>
  );
}

function SpotForm({ initial, spotId, backTo }) {
  const navigate = useNavigate();
  const { categories, fetchCategories } = useSpots();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const bind = (field) => ({
    value: form[field],
    onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })),
  });

  function fillMyLocation() {
    if (!navigator.geolocation) return toast({ text: "Location isn't available in this browser.", type: "error" });
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((f) => ({ ...f, latitude: coords.latitude.toFixed(6), longitude: coords.longitude.toFixed(6) }));
        setLocating(false);
      },
      () => {
        toast({ text: "Couldn't get your location.", type: "error" });
        setLocating(false);
      },
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      name: form.name.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      categoryId: Number(form.categoryId),
      imageUrl: form.imageUrl.trim() || null,
    };
    try {
      const { data } = spotId ? await api.put(`/spots/${spotId}`, payload) : await api.post("/spots", payload);
      toast({ text: spotId ? "Spot updated." : "Spot added. Thanks for sharing!", type: "success" });
      navigate(`/spots/${data.spot.id}`);
    } catch (err) {
      const fieldErrors = err.response?.data?.errors;
      toast({ text: fieldErrors?.[0]?.message || errorMessage(err, "Couldn't save the spot."), type: "error" });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-6 p-6 sm:p-8">
        <h2 className="font-display text-2xl">Basics</h2>
        <div className="grid gap-6 sm:grid-cols-[1fr_220px]">
          <Field label="Spot name" placeholder="e.g. GBK Skatepark" required {...bind("name")} />
          <Field as="select" label="Category" required {...bind("categoryId")}>
            <option value="" disabled>
              Choose…
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {capitalize(c.name)}
              </option>
            ))}
          </Field>
        </div>
        <Field
          as="textarea"
          label="Description"
          rows={4}
          placeholder="Obstacles, surface, best time to skate, security…"
          {...bind("description")}
        />
        <Field
          label="Image URL"
          type="url"
          placeholder="https://…"
          hint="Optional. Paste a direct link to a photo."
          {...bind("imageUrl")}
        />
      </Card>

      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl">Location</h2>
          <Button variant="ghost" size="sm" loading={locating} onClick={fillMyLocation}>
            Use my location
          </Button>
        </div>
        <Field label="Address" placeholder="Street, city" {...bind("address")} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Latitude" type="number" step="any" min="-90" max="90" required placeholder="-6.2088" {...bind("latitude")} />
          <Field label="Longitude" type="number" step="any" min="-180" max="180" required placeholder="106.8456" {...bind("longitude")} />
        </div>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" to={backTo}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {spotId ? "Save changes" : "Publish spot"}
        </Button>
      </div>
    </form>
  );
}
