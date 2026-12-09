import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import api, { errorMessage } from "../helpers/api";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import { toast } from "../helpers/toast";
import { capitalize, formatDate } from "../helpers/helpers";
import { trackSpotlight } from "../helpers/motion";
import Avatar from "../components/Avatar";
import Button from "../components/Button";
import Field from "../components/Field";
import Icon from "../components/Icon";
import { Card, ErrorState, Page } from "../components/Page";
import { CountUp, Reveal, SplitText } from "../components/Motion";
import { motion } from "motion/react";

const LEVELS = ["beginner", "intermediate", "advanced"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;

export default function Profile() {
  const setStoredUser = useAuth((state) => state.setUser);
  const savedSpots = useFavorites((state) => state.spots.length);
  const savedVideos = useFavorites((state) => state.videos.length);
  const [editing, setEditing] = useState(false);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchProfile() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/auth/me");

      setUser(data.user);
    } catch (error) {
      setError(errorMessage(error, "Failed to load your profile."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProfile();
  }, []); // fetch sekali saat halaman dibuka

  function onSaved(updated) {
    setUser(updated);
    setStoredUser({ ...useAuth.getState().user, ...updated });
    setEditing(false);
  }

  if (loading) {
    return (
      <Page width="max-w-4xl">
        <div className="h-72 animate-pulse rounded-2xl bg-panel" />
      </Page>
    );
  }
  if (error) {
    return (
      <Page width="max-w-4xl">
        <ErrorState message={error} onRetry={fetchProfile} />
      </Page>
    );
  }

  const name = user.displayName || user.username;
  const tricks = Array.isArray(user.preferredTricks) ? user.preferredTricks : [];

  return (
    <Page width="max-w-4xl">
      <Card className="overflow-hidden">
        <div className="relative h-36 overflow-hidden bg-accent sm:h-48">
          <motion.img
            src="/images/spots/malioboro.jpg"
            alt=""
            initial={{ scale: 1.3 }}
            animate={{ scale: 1.05 }}
            transition={{ duration: 2, ease: [0.2, 0.75, 0.2, 1] }}
            className="h-full w-full object-cover opacity-70 mix-blend-luminosity grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-panel to-transparent" />
        </div>
        <div className="px-6 pb-8 sm:px-10">
          <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.2 }}>
              <Avatar src={user.avatarUrl} name={name} className="relative size-28 text-3xl ring-4 !ring-panel" />
            </motion.div>
            {!editing && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Icon name="edit" className="size-4" /> Edit profile
              </Button>
            )}
          </div>
          <SplitText lines={[name]} delay={0.3} className="mt-5 font-display text-6xl" />
          <p className="mt-1 text-dim">
            @{user.username} · {user.email}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-bold tracking-wider text-accent uppercase">
              {capitalize(user.skillLevel)}
            </span>
            {tricks.map((t) => (
              <span key={t} className="rounded-full border border-line px-3 py-1 text-xs text-dim">
                {t}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {editing ? (
        <EditProfile user={user} onCancel={() => setEditing(false)} onSaved={onSaved} />
      ) : (
        <Reveal delay={0.3} className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Saved spots", value: savedSpots, to: "/favorites" },
            { label: "Saved tutorials", value: savedVideos, to: "/favorites" },
            { label: "Member since", value: formatDate(user.createdAt, { month: "short", year: "numeric" }) },
          ].map((stat) => {
            const body = (
              <>
                <p className="eyebrow">{stat.label}</p>
                <p className="mt-3 font-display text-5xl">{typeof stat.value === "number" ? <CountUp value={stat.value} /> : stat.value}</p>
              </>
            );
            return stat.to ? (
              <Link key={stat.label} to={stat.to} onMouseMove={trackSpotlight} className="spotlight rounded-2xl border border-line bg-panel p-6 transition-all duration-300 hover:-translate-y-1 hover:border-line-strong">
                {body}
              </Link>
            ) : (
              <Card key={stat.label} className="p-6">
                {body}
              </Card>
            );
          })}
        </Reveal>
      )}
    </Page>
  );
}

function EditProfile({ user, onCancel, onSaved }) {
  const [form, setForm] = useState({
    displayName: user.displayName || user.username || "",
    skillLevel: user.skillLevel || "beginner",
    preferredTricks: (user.preferredTricks || []).join(", "),
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const bind = (field) => ({ value: form[field], onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })) });

  function pickPhoto(e) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!IMAGE_TYPES.includes(picked.type)) return toast({ text: "Use a JPG, PNG, or WebP image.", type: "error" });
    if (picked.size > MAX_SIZE) return toast({ text: "Image must be 2 MB or smaller.", type: "error" });
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (file) {
        const body = new FormData();
        body.append("avatar", file);
        await api.post("/auth/profile/avatar", body);
      }
      const { data } = await api.put("/auth/profile", {
        displayName: form.displayName.trim(),
        skillLevel: form.skillLevel,
        preferredTricks: form.preferredTricks.split(",").map((t) => t.trim()).filter(Boolean),
      });
      toast({ text: "Profile updated.", type: "success" });
      onSaved(data.user);
    } catch (err) {
      toast({ text: errorMessage(err, "Couldn't update your profile."), type: "error" });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6">
      <Card className="space-y-6 p-6 sm:p-8">
        <h2 className="font-display text-3xl">Edit profile</h2>

        <div className="flex items-center gap-5">
          <Avatar src={preview || user.avatarUrl} name={form.displayName} className="size-20 text-xl" />
          <div className="flex flex-col items-start gap-1.5">
            <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(",")} onChange={pickPhoto} className="hidden" />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Icon name="camera" className="size-4" /> {file ? "Change photo" : "Upload photo"}
            </Button>
            <p className="text-xs text-mute">{file ? file.name : "JPG, PNG or WebP, up to 2 MB."}</p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Display name" required {...bind("displayName")} />
          <Field as="select" label="Skill level" {...bind("skillLevel")}>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {capitalize(level)}
              </option>
            ))}
          </Field>
        </div>
        <Field
          label="Favorite tricks"
          placeholder="ollie, kickflip, 50-50"
          hint="Separate with commas. Your AI coach uses these to tailor advice."
          {...bind("preferredTricks")}
        />

        <div className="flex justify-end gap-3 border-t border-line pt-6">
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </div>
      </Card>
    </form>
  );
}
