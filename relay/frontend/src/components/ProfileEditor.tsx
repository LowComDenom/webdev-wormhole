import { useState, type FormEvent } from "react";

export interface ProfileFormValues {
  displayName: string;
  bio: string;
  statusText: string;
}

export function ProfileEditor({
  initial,
  onSave,
}: {
  initial: ProfileFormValues;
  onSave: (next: ProfileFormValues) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const valid = form.displayName.trim().length >= 2;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave(form);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="space-y-1">
        <label htmlFor="profile-name" className="text-xs font-semibold">
          Display Name
        </label>
        <input
          id="profile-name"
          value={form.displayName}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
          placeholder="Display name"
          aria-invalid={!valid}
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
        {!valid && (
          <p className="text-xs text-red-600 dark:text-red-400">
            Display name must be at least 2 characters.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="profile-status" className="text-xs font-semibold">
          Status
        </label>
        <input
          id="profile-status"
          value={form.statusText}
          onChange={(e) => setForm({ ...form, statusText: e.target.value })}
          placeholder="Status"
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="profile-bio" className="text-xs font-semibold">
          Bio
        </label>
        <textarea
          id="profile-bio"
          rows={3}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          placeholder="Short bio"
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving || !valid}
          className="rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
        {savedNotice && (
          <span role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
            Profile saved.
          </span>
        )}
      </div>
    </form>
  );
}
