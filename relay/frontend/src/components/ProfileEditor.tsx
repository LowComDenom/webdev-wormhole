// Controlled accessible profile & avatar editor syncing with PATCH /api/profile and POST/DELETE /api/profile/avatar
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react";

export interface ProfileFormValues {
  displayName: string;
  bio: string;
  statusText: string;
  avatarUrl?: string | null;
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const getInitials = (name: string) => name.trim().split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase() || "?";

export function ProfileEditor({
  initial,
  onSave,
  onUploadAvatar,
  onRemoveAvatar,
}: {
  initial: ProfileFormValues;
  onSave: (next: ProfileFormValues) => Promise<void>;
  onUploadAvatar?: (file: File) => Promise<string>;
  onRemoveAvatar?: () => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initial.avatarUrl ?? null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const valid = form.displayName.trim().length >= 2;

  // Revoke temporary blob object URLs on replacement or unmount to prevent browser memory leaks
  useEffect(() => () => { if (objectUrl) URL.revokeObjectURL(objectUrl); }, [objectUrl]);

  async function handleAvatarPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) { setAvatarError("Avatar image must be 2 MB or smaller."); return; }

    setAvatarError(null);
    // Show an instant local preview while multipart FormData uploads to Cloudflare R2
    const localUrl = URL.createObjectURL(file);
    setObjectUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return localUrl; });
    setPreviewUrl(localUrl);

    if (!onUploadAvatar) return;
    setUploading(true);
    try {
      const remoteUrl = await onUploadAvatar(file);
      setForm((prev) => ({ ...prev, avatarUrl: remoteUrl }));
      setPreviewUrl(remoteUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Could not upload avatar.");
      setPreviewUrl(form.avatarUrl ?? null);
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError(null);
    setUploading(true);
    try {
      await onRemoveAvatar?.();
      setForm((prev) => ({ ...prev, avatarUrl: null }));
      setPreviewUrl(null);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Could not remove avatar.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true); setSavedNotice(false);
    try { await onSave(form); setSavedNotice(true); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-4">
        {previewUrl ? (
          <img src={previewUrl} alt={`${form.displayName} avatar`} className="h-16 w-16 aspect-square rounded-full object-cover ring-2 ring-border shrink-0" />
        ) : (
          <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary ring-2 ring-border">
            {getInitials(form.displayName)}
          </div>
        )}
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="profile-avatar" className="inline-flex cursor-pointer items-center rounded-md border border-border bg-background px-3 py-1 text-xs font-semibold hover:bg-muted">
              {uploading ? "Uploading..." : "Change Photo"}
              <input id="profile-avatar" type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={handleAvatarPick} className="sr-only" />
            </label>
            {previewUrl && (
              <button type="button" disabled={uploading} onClick={handleRemoveAvatar} className="rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-50">
                Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">PNG, JPEG, or WebP up to 2 MB.</p>
          {avatarError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{avatarError}</p>}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="profile-name" className="text-xs font-semibold">Display Name</label>
        <input id="profile-name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Display name" aria-invalid={!valid} className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm" />
        {!valid && <p className="text-xs text-red-600 dark:text-red-400">Display name must be at least 2 characters.</p>}
      </div>
      <div className="space-y-1">
        <label htmlFor="profile-status" className="text-xs font-semibold">Status</label>
        <input id="profile-status" value={form.statusText} onChange={(e) => setForm({ ...form, statusText: e.target.value })} placeholder="Status" className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm" />
      </div>
      <div className="space-y-1">
        <label htmlFor="profile-bio" className="text-xs font-semibold">Bio</label>
        <textarea id="profile-bio" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Short bio" className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm" />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving || uploading || !valid} className="rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer">
          {saving ? "Saving..." : "Save Profile"}
        </button>
        {savedNotice && <span role="status" className="text-xs text-emerald-600 dark:text-emerald-400">Profile saved.</span>}
      </div>
    </form>
  );
}
