import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";
import { resolveAvatarUrl } from "@/lib/helpers";
import Icon from "@/components/Icon";
import Button from "@/components/Button";

const LEVEL_LABEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
const LEVEL_OPTIONS = ["beginner", "intermediate", "advanced"];

function withCacheBust(url) {
  if (!url) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}t=${Date.now()}`;
}

function avatarSrc(url) {
  return withCacheBust(resolveAvatarUrl(url));
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ displayName: "", skillLevel: "beginner", preferredTricks: "" });
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  function handleLogout() {
    authStore.clear();
    toast({ text: "Logged out.", type: "success" });
    navigate("/");
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/auth/me");
        setUser(data.user || null);
        setAvatarFailed(false);
      } catch (err) {
        toast({ text: err.response?.data?.message || "Failed to load profile.", type: "error" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function openEdit() {
    setForm({
      displayName: user?.displayName || "",
      skillLevel: user?.skillLevel || "beginner",
      preferredTricks: Array.isArray(user?.preferredTricks) ? user.preferredTricks.join(", ") : "",
    });
    setSelectedAvatarFile(null);
    setPreviewAvatarUrl("");
    setEditing(true);
  }

  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast({ text: "Only JPG, PNG, and WebP images are allowed.", type: "error" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ text: "File too large. Maximum size is 2 MB.", type: "error" });
      return;
    }
    if (previewAvatarUrl) URL.revokeObjectURL(previewAvatarUrl);
    setSelectedAvatarFile(file);
    setPreviewAvatarUrl(URL.createObjectURL(file));
  }

  function clearPhoto() {
    if (previewAvatarUrl) URL.revokeObjectURL(previewAvatarUrl);
    setSelectedAvatarFile(null);
    setPreviewAvatarUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function closeModal() {
    if (previewAvatarUrl) URL.revokeObjectURL(previewAvatarUrl);
    setSelectedAvatarFile(null);
    setPreviewAvatarUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setEditing(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (saving || uploading) return;
    setSaving(true);
    try {
      let updatedUser = user;
      if (selectedAvatarFile) {
        setUploading(true);
        const formData = new FormData();
        formData.append("avatar", selectedAvatarFile);
        const { data: uploaded } = await api.post("/auth/profile/avatar", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        updatedUser = uploaded.user;
        setUploading(false);
      }
      const payload = {
        displayName: form.displayName,
        skillLevel: form.skillLevel,
        preferredTricks: form.preferredTricks
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const { data } = await api.put("/auth/profile", payload);
      const finalUser = data.user || updatedUser;
      setUser(finalUser);
      setAvatarFailed(false);
      authStore.setUser(finalUser);
      closeModal();
      toast({ text: "Profile updated.", type: "success" });
    } catch (err) {
      toast({ text: err.response?.data?.message || "Failed to update profile.", type: "error" });
    } finally {
      setUploading(false);
      setSaving(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center"><div className="h-40 w-40 rounded-2xl border border-skate-border bg-skate-surface-2 animate-pulse" /></div>
  );

  const displayName = user?.displayName || user?.username || "–";
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long" })
    : null;

  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/")}>
            <Icon name="chevronLeft" className="w-4 h-4" /> Back
          </Button>
        </div>
        <h1 className="font-display text-3xl font-bold text-text mb-2">Profile</h1>
        <p className="text-text-muted text-sm mb-10">Your SkateBase account.</p>

        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center mb-8">
            <div className="relative">
              {user?.avatarUrl && !avatarFailed ? (
                <img
                  src={avatarSrc(user.avatarUrl)}
                  alt="Avatar"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-24 h-24 rounded-full border border-skate-border avatar-img"
                />
              ) : (
                <div className="w-24 h-24 rounded-full border border-skate-border bg-skate-surface-2 flex items-center justify-center">
                  <Icon name="user" className="w-10 h-10 text-text-muted" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h2 className="font-display text-2xl font-bold text-text">{displayName}</h2>
              <p className="text-text-secondary">{user?.email || "–"}</p>
            </div>
            <Button variant="outline" onClick={openEdit}>Edit Profile</Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-xl border border-skate-border bg-skate-surface-2 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Skill level</p>
              <p className="text-text font-medium">{LEVEL_LABEL[user?.skillLevel] || user?.skillLevel || "–"}</p>
            </div>
            <div className="rounded-xl border border-skate-border bg-skate-surface-2 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Favorite tricks</p>
              <p className="text-text font-medium">
                {Array.isArray(user?.preferredTricks) && user.preferredTricks.length > 0
                  ? user.preferredTricks.join(", ")
                  : "–"}
              </p>
            </div>
            {memberSince && (
              <div className="rounded-xl border border-skate-border bg-skate-surface-2 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Member since</p>
                <p className="text-text font-medium">{memberSince}</p>
              </div>
            )}
          </div>

          <div className="mt-8">
            <Button onClick={handleLogout} className="w-full">
              <Icon name="logOut" className="w-4 h-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
          <div className="w-full max-w-lg rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-lg">
            <h3 className="font-display text-xl font-bold text-text mb-6">Edit Profile</h3>
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div>
                <label htmlFor="displayName" className="block text-xs font-medium text-text-secondary mb-1.5">Display Name</label>
                <input
                  id="displayName"
                  type="text"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="Your public name"
                  className="w-full rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-2.5 text-sm text-text outline-none focus:border-slate-400"
                />
              </div>
              <div>
                <label htmlFor="skillLevel" className="block text-xs font-medium text-text-secondary mb-1.5">Skill Level</label>
                <select
                  id="skillLevel"
                  value={form.skillLevel}
                  onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                  className="w-full rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-2.5 text-sm text-text outline-none focus:border-slate-400"
                >
                  {LEVEL_OPTIONS.map((level) => (
                    <option key={level} value={level}>{LEVEL_LABEL[level]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="preferredTricks" className="block text-xs font-medium text-text-secondary mb-1.5">Preferred Tricks</label>
                <input
                  id="preferredTricks"
                  type="text"
                  value={form.preferredTricks}
                  onChange={(e) => setForm({ ...form, preferredTricks: e.target.value })}
                  placeholder="ollie, kickflip, heelflip"
                  className="w-full rounded-lg border border-skate-border bg-skate-surface-2 px-4 py-2.5 text-sm text-text outline-none focus:border-slate-400"
                />
                <p className="text-[11px] text-text-muted mt-1">Separate tricks with commas.</p>
              </div>
              <div>
                <label htmlFor="avatar" className="block text-xs font-medium text-text-secondary mb-1.5">Profile Photo</label>
                <div className="flex items-center gap-4">
                  {previewAvatarUrl ? (
                    <img src={previewAvatarUrl} alt="Preview" className="w-16 h-16 rounded-full border border-skate-border avatar-img" />
                  ) : user?.avatarUrl && !avatarFailed ? (
                    <img
                      src={avatarSrc(user.avatarUrl)}
                      alt="Current"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-16 h-16 rounded-full border border-skate-border avatar-img"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full border border-skate-border bg-skate-surface-2 flex items-center justify-center">
                      <Icon name="user" className="w-6 h-6 text-text-muted" />
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      id="avatar"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading || saving}>
                      Choose Photo
                    </Button>
                    {selectedAvatarFile && (
                      <button type="button" onClick={clearPhoto} className="text-xs text-text-muted hover:text-text text-left">
                        Clear selection
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-text-muted mt-1">JPG, PNG, or WebP. Maximum 2 MB.</p>
              </div>
              <div className="flex gap-3 mt-2">
                <Button type="button" variant="secondary" onClick={closeModal} disabled={saving} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" loading={saving || uploading} className="flex-1">
                  {uploading ? "Uploading..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}