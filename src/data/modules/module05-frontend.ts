import type { CurriculumModule } from "../types";
import frontendApiRaw from "../../../relay/frontend/src/lib/api.ts?raw";
import viteConfigRaw from "../../../relay/frontend/vite.config.ts?raw";
import gpuiCargoRaw from "../../../relay/gpui/Cargo.toml?raw";
import gpuiApiRaw from "../../../relay/gpui/src/api.rs?raw";
import gpuiMainRaw from "../../../relay/gpui/src/main.rs?raw";
import gpuiThreadRaw from "../../../relay/gpui/src/components/thread_header.rs?raw";
import gpuiProfileRaw from "../../../relay/gpui/src/components/profile_editor.rs?raw";
import gpuiBarsRaw from "../../../relay/gpui/src/components/activity_bars.rs?raw";
import { callout, codeBlock, file, prose, quiz, steps } from "./dsl";

export const module05: CurriculumModule = {
  id: "mod-05", number: 5, title: "Modern UI: React, Svelte, Solid, Vue, Angular & GPUI (Rust)", shortTitle: "UI & Clients",
  description: "Build Relay's interactive UI—optimistic threads, accessible profile forms, stats charts, typed API/WebSocket state management, Vite local dev, and a native GPUI (Rust) desktop client.",
  accent: "indigo", icon: "LayoutTemplate",
  lessons: [
    {
      id: "l-5-1", slug: "contemporary-reactivity-patterns", moduleId: "mod-05", number: "5.1",
      title: "Contemporary Component Patterns & Reactivity",
      subtitle: "Build Relay's optimistic message thread across React 19, Svelte 5, SolidJS 2, Vue 3.6, Angular 22, and GPU-accelerated GPUI (Rust).",
      durationMinutes: 18, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"], stackDimensions: ["frontend"], embeddedLab: "framework-comparator",
      walkthrough: {
        previousRecap: "In Modules 2–4 we built Relay's backend (database, REST API, WebSocket rooms, and OAuth/Passkey auth)—now we build the UI.",
        buildGoal: "Create `frontend/src/components/ThreadHeader.{uiExt}` implementing Relay's chat list and optimistic message send with rollback on error.",
        milestoneAfter: "Sending a message renders immediately at 0ms latency while syncing in the background with `/api/conversations/:id/messages`.",
        createdFiles: [file("frontend/src/components/ThreadHeader.{uiExt}", "Chat message list, syncing indicator, and optimistic message composer.")],
      },
      sections: [
        prose("reactivity-models", "Unidirectional Data Flow, VDOM vs. Signals, Optimistic UI & GPUI", [
          "Modern UIs use **unidirectional data flow**: data flows *down* via props and user events flow *up* via callbacks. **React 19** pairs its Virtual DOM (Fiber) with the React Compiler, Actions, `useOptimistic`, and `<ViewTransition>`. **Signal frameworks**—**Svelte 5** (`$state`/`$derived`), **SolidJS 2** (`createSignal`/`createMemo`), **Vue 3.6** (Alien Signals + opt-in **Vapor Mode**), and **Angular 22** (zoneless default `OnPush`, `signal()`, `linkedSignal()`, and stable Signal Forms)—update exact DOM nodes without diffing whole trees.",
          "**Optimistic UI** shows the sent bubble immediately at 0ms while the `POST` completes, rolling back cleanly on network failure. Always key list items with a stable database `id`. Notice we intentionally stick to **plain semantic HTML and minimal basic CSS** across Module 5 so you can focus purely on state and reactivity—in **Module 7** we will style every Relay component with Tailwind CSS v4, modern selectors, dark/light tokens, and custom animations.",
          "On our **GPUI (Rust)** desktop track (`https://gpui.rs/`), views are Rust `Entity<T>` structs implementing `Render` that batch GPU quads directly at 120fps, running network work on `cx.background_executor()` and redrawing via `cx.notify()`.",
        ]),
        callout("info", "New to Rust & GPUI (gpui.rs)? 60-second primer", "**GPUI** is the hybrid GPU UI framework built for Zed. Views live in an **`Entity<T>`** arena and implement **`Render`** using chained `div()` builders (`.flex()`, `.p(px(16.0))`, `.bg(rgb(0x0f1228))`). Async HTTP/WebSocket work runs off the UI thread on **`cx.background_executor()`**, updating state through `this.update(&mut cx, ...)` + **`cx.notify()`**.", { collapsible: true }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Optimistic Message Thread & Composer",
          description: "Switch between all 6 UI tracks—web examples use bare semantic HTML & basic CSS (styled fully in Module 7).",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              note: "React 19 Compiler auto-memoizes renders; pair with `<ViewTransition>` and `<Activity>`. Styled with Tailwind v4 & spring motion in Module 7.",
              code: `// React 19 optimistic message thread using plain semantic HTML + minimal basic inline CSS
import { useOptimistic, useState, useTransition, type FormEvent } from "react";
interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader({ title, initialMessages, sendToApi }: {
  title: string; initialMessages: Message[]; sendToApi: (body: string) => Promise<Message>;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  // Layers optimistic pending messages on top of confirmed messages; auto-reverts on error
  const [optimisticMsgs, addOptimistic] = useOptimistic(
    messages,
    (cur, body: string) => [...cur, { id: \`tmp-\${Date.now()}\`, body, pending: true }]
  );

  function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim(); if (!text) return;
    setDraft("");
    startTransition(async () => {
      addOptimistic(text);                    // 1) Instant 0ms UI update
      const saved = await sendToApi(text);    // 2) POST /api/conversations/:id/messages
      setMessages((prev) => [...prev, saved]); // 3) Commit confirmed DB record
    });
  }

  return (
    <section>
      <header><h2>{title}</h2><span>{optimisticMsgs.length} messages {isPending && "(syncing...)"}</span></header>
      <ul aria-live="polite">
        {optimisticMsgs.map((m) => <li key={m.id} style={{ opacity: m.pending ? 0.6 : 1 }}>{m.body}</li>)}
      </ul>
      <form onSubmit={handleSend}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message..." />
        <button type="submit">Send</button>
      </form>
    </section>
  );
}`,
            },
            svelte: {
              label: "Svelte 5 (Runes)", language: "svelte", filename: "frontend/src/components/ThreadHeader.svelte",
              note: "Svelte 5 compiles components into plain JS functions powered by Runes (`$props`, `$state`, `$derived`).",
              code: `<!-- Svelte 5 Runes: $props for inputs, $state for reactive state, $derived for computed values -->
<script lang="ts">
  interface Message { id: string; body: string; pending?: boolean }
  let { initialMessages = [], sendToApi }: { initialMessages: Message[]; sendToApi: (b: string) => Promise<Message> } = $props();
  let messages = $state<Message[]>([...initialMessages]), draft = $state("");
  let pendingCount = $derived(messages.filter((m) => m.pending).length);
  async function handleSend() {
    const text = draft.trim(); if (!text) return; draft = "";
    const tmp = \`tmp-\${Date.now()}\`; messages.push({ id: tmp, body: text, pending: true });
    try { const saved = await sendToApi(text); const i = messages.findIndex((m) => m.id === tmp); if (i !== -1) messages[i] = saved; }
    catch { messages = messages.filter((m) => m.id !== tmp); }
  }
</script>
<section>
  <header>{messages.length} messages {#if pendingCount > 0}(syncing...){/if}</header>
  <ul>{#each messages as msg (msg.id)}<li style:opacity={msg.pending ? 0.6 : 1}>{msg.body}</li>{/each}</ul>
  <input bind:value={draft} /><button onclick={handleSend}>Send</button>
</section>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              note: "SolidJS 2 brings async-aware `createMemo`, draft-first stores, and fine-grained DOM updates with zero VDOM.",
              code: `// Solid components run ONCE; call signal getters like messages() to subscribe specific DOM nodes
import { createSignal, createMemo, For, Show } from "solid-js";
interface Message { id: string; body: string; pending?: boolean }
export function ThreadHeader(props: { initialMessages: Message[]; sendToApi: (b: string) => Promise<Message> }) {
  const [messages, setMessages] = createSignal<Message[]>(props.initialMessages), [draft, setDraft] = createSignal("");
  const isSyncing = createMemo(() => messages().some((m) => m.pending));
  async function handleSend() {
    const text = draft().trim(); if (!text) return; setDraft("");
    const tmp = \`tmp-\${Date.now()}\`; setMessages((p) => [...p, { id: tmp, body: text, pending: true }]);
    try { const saved = await props.sendToApi(text); setMessages((p) => p.map((m) => (m.id === tmp ? saved : m))); }
    catch { setMessages((p) => p.filter((m) => m.id !== tmp)); }
  }
  return (
    <section>
      <header>{messages().length} messages <Show when={isSyncing()}>(syncing...)</Show></header>
      <ul><For each={messages()}>{(m) => <li style={{ opacity: m.pending ? 0.6 : 1 }}>{m.body}</li>}</For></ul>
      <input value={draft()} onInput={(e) => setDraft(e.currentTarget.value)} /><button onClick={handleSend}>Send</button>
    </section>
  );
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/components/ThreadHeader.vue",
              note: "Vue 3.6 runs on Alien Signals and supports opt-in Vapor Mode (`<script setup vapor lang=\"ts\">`).",
              code: `<!-- Add \`vapor\` to <script setup> for non-VDOM compilation in Vue 3.6 -->
<script setup lang="ts">
import { computed, ref } from "vue";
interface Message { id: string; body: string; pending?: boolean }
const props = defineProps<{ initialMessages: Message[]; sendToApi: (b: string) => Promise<Message> }>();
const messages = ref<Message[]>([...props.initialMessages]), draft = ref("");
const isSyncing = computed(() => messages.value.some((m) => m.pending));
async function handleSend() {
  const text = draft.value.trim(); if (!text) return; draft.value = "";
  const tmp = \`tmp-\${Date.now()}\`; messages.value.push({ id: tmp, body: text, pending: true });
  try { const saved = await props.sendToApi(text); const i = messages.value.findIndex((m) => m.id === tmp); if (i !== -1) messages.value[i] = saved; }
  catch { messages.value = messages.value.filter((m) => m.id !== tmp); }
}
</script>
<template>
  <section>
    <header>{{ messages.length }} messages <span v-if="isSyncing">(syncing...)</span></header>
    <ul><li v-for="m in messages" :key="m.id" :style="{ opacity: m.pending ? 0.6 : 1 }">{{ m.body }}</li></ul>
    <input v-model="draft" /><button @click="handleSend">Send</button>
  </section>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/thread-header.component.ts",
              note: "Angular 22 is standalone and OnPush by default, zoneless-ready, with stable Signal Forms (`@angular/forms/signals`) and `linkedSignal`.",
              code: `// Angular 22: standalone & OnPush by default, linkedSignal for resettable state, stable Signal Forms
import { Component, computed, input, linkedSignal, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";
interface Message { id: string; body: string; pending?: boolean }

@Component({
  selector: "app-thread-header", imports: [FormField],
  template: \`<section><header>{{ messages().length }} messages @if (isSyncing()) { <span>(syncing...)</span> }</header>
    <ul>@for (m of messages(); track m.id) { <li [style.opacity]="m.pending ? 0.6 : 1">{{ m.body }}</li> }</ul>
    <form (submit)="$event.preventDefault(); handleSend()"><input [formField]="composer.draft" /><button type="submit">Send</button></form></section>\`,
})
export class ThreadHeaderComponent {
  initialMessages = input<Message[]>([]); sendToApi = input.required<(body: string) => Promise<Message>>();
  messages = linkedSignal<Message[]>(() => [...this.initialMessages()]);
  composerModel = signal({ draft: "" }); composer = form(this.composerModel);
  isSyncing = computed(() => this.messages().some((m) => m.pending));
  async handleSend() {
    const text = this.composerModel().draft.trim(); if (!text) return; this.composerModel.set({ draft: "" });
    const tmp = \`tmp-\${Date.now()}\`; this.messages.update((p) => [...p, { id: tmp, body: text, pending: true }]);
    try { const saved = await this.sendToApi()(text); this.messages.update((p) => p.map((m) => (m.id === tmp ? saved : m))); }
    catch { this.messages.update((p) => p.filter((m) => m.id !== tmp)); }
  }
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/thread_header.rs", note: "GPUI `Entity<T>` / `Render` draws GPU quads directly, running HTTP calls on `cx.background_executor()`.", code: gpuiThreadRaw.trim() },
          },
        },
      ],
      quiz: [quiz("What UX benefit does optimistic UI provide in a messaging app?", ["It permanently skips writing messages to SQLite", "Messages appear instantly while the network request completes, rolling back automatically on error", "It compresses audio attachments by 90%", "It removes the need for HTTPS"], 1, "Optimistic updates make chat feel instantaneous on slow networks while keeping the server as the source of truth.")],
    },
    {
      id: "l-5-2", slug: "profiles-dms-groups-ui", moduleId: "mod-05", number: "5.2",
      title: "Building Profiles, DMs & 3+ Person Group Chats",
      subtitle: "Build Relay's validated profile editor using controlled forms, two-way bindings, and Angular 22 Signal Forms.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 5.1 we built Relay's optimistic message thread component (`ThreadHeader`).",
        buildGoal: "Create `frontend/src/components/ProfileEditor.{uiExt}` with inline validation, saving state, accessible labels, and submission wired to `PATCH /api/profile`.",
        milestoneAfter: "Users edit their display name, status, and bio with instant validation synced across every message bubble.",
        createdFiles: [file("frontend/src/components/ProfileEditor.{uiExt}", "Validated user profile editor form synced to PATCH /api/profile.")],
      },
      sections: [
        prose("profile-sync", "Controlled Forms, Accessible Inputs & Signal Forms", [
          "Every profile form hydrates from `/api/me`, keeps fields bound to reactive state (controlled inputs, `bind:value`, `v-model`, or Angular 22 **`[formField]` Signal Forms**), disables submit while invalid/saving, and still relies on backend Zod 4 validation for security.",
          "For **accessibility**, connect every input to a visible `<label>`, mark invalid fields with `aria-invalid`, and announce saves via `role='status'`. We keep styling strictly to basic form layout here and polish inputs, focus rings, and validation states with Tailwind CSS v4 in Module 7.",
        ]),
        callout("tip", "What Changed in Angular 22 (June 2026 Release)", "**Signal Forms** (`@angular/forms/signals`) and **`httpResource()`** are stable, **`OnPush` is default**, components are standalone without declaring `standalone: true`, `HttpClient` defaults to `fetch`, and `@Service()` replaces verbose `@Injectable({ providedIn: 'root' })`.", { collapsible: true }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Profile Editor Form", dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `// Controlled accessible profile form (styled with Tailwind CSS v4 in Module 7)
import { useState, type FormEvent } from "react";
export interface ProfileFormValues { displayName: string; bio: string; statusText: string; }

export function ProfileEditor({ initial, onSave }: { initial: ProfileFormValues; onSave: (next: ProfileFormValues) => Promise<void> }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const valid = form.displayName.trim().length >= 2; // Derived validity—no extra state

  async function submit(e: FormEvent) {
    e.preventDefault(); if (!valid) return;
    setSaving(true); setSaved(false);
    try { await onSave(form); setSaved(true); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
      <label>Display Name <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} aria-invalid={!valid} /></label>
      {!valid && <p role="alert">Display name must be at least 2 characters.</p>}
      <label>Status <input value={form.statusText} onChange={(e) => setForm({ ...form, statusText: e.target.value })} /></label>
      <label>Bio <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
      <button type="submit" disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
      {saved && <span role="status">Profile saved.</span>}
    </form>
  );
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/components/ProfileEditor.svelte",
              code: `<script lang="ts">
  // Deeply reactive $state object + $derived validation in Svelte 5
  let { initial, onSave } = $props<{ initial: { displayName: string; bio: string; statusText: string }; onSave: (n: typeof initial) => Promise<void> }>();
  let form = $state({ ...initial }), saving = $state(false);
  let valid = $derived(form.displayName.trim().length >= 2);
  async function submit(e: SubmitEvent) { e.preventDefault(); if (!valid) return; saving = true; try { await onSave({ ...form }); } finally { saving = false; } }
</script>
<form onsubmit={submit} style="display: grid; gap: 10px;">
  <label>Display Name <input bind:value={form.displayName} aria-invalid={!valid} /></label>
  <label>Status <input bind:value={form.statusText} /></label>
  <label>Bio <textarea bind:value={form.bio}></textarea></label>
  <button disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
</form>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `import { createSignal } from "solid-js";
import { createStore } from "solid-js/store"; // Fine-grained per-property tracking
export function ProfileEditor(props: { initial: { displayName: string; bio: string; statusText: string }; onSave: (n: typeof props.initial) => Promise<void> }) {
  const [form, setForm] = createStore({ ...props.initial }), [saving, setSaving] = createSignal(false);
  async function submit(e: SubmitEvent) { e.preventDefault(); if (form.displayName.trim().length < 2) return; setSaving(true); try { await props.onSave({ ...form }); } finally { setSaving(false); } }
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "10px" }}>
      <label>Display Name <input value={form.displayName} onInput={(e) => setForm("displayName", e.currentTarget.value)} /></label>
      <label>Status <input value={form.statusText} onInput={(e) => setForm("statusText", e.currentTarget.value)} /></label>
      <label>Bio <textarea value={form.bio} onInput={(e) => setForm("bio", e.currentTarget.value)} /></label>
      <button disabled={saving()}>{saving() ? "Saving..." : "Save Profile"}</button>
    </form>
  );
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/components/ProfileEditor.vue",
              code: `<script setup lang="ts">
import { computed, reactive, ref } from "vue";
const props = defineProps<{ initial: { displayName: string; bio: string; statusText: string }; onSave: (n: { displayName: string; bio: string; statusText: string }) => Promise<void> }>();
// reactive() proxy tracks nested field mutations automatically
const form = reactive({ ...props.initial }), saving = ref(false), valid = computed(() => form.displayName.trim().length >= 2);
async function submit() { if (!valid.value) return; saving.value = true; try { await props.onSave({ ...form }); } finally { saving.value = false; } }
</script>
<template>
  <form @submit.prevent="submit" style="display: grid; gap: 10px;">
    <label>Display Name <input v-model="form.displayName" /></label>
    <label>Status <input v-model="form.statusText" /></label>
    <label>Bio <textarea v-model="form.bio"></textarea></label>
    <button :disabled="saving || !valid">{{ saving ? "Saving..." : "Save Profile" }}</button>
  </form>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/profile-editor.component.ts",
              note: "Uses Angular 22's stable Signal Forms (`@angular/forms/signals`) — zero `FormBuilder` boilerplate.",
              code: `import { Component, input, linkedSignal, signal } from "@angular/core";
import { form, FormField, minLength, required } from "@angular/forms/signals";
export interface ProfileModel { displayName: string; statusText: string; bio: string }

@Component({
  selector: "app-profile-editor", imports: [FormField],
  template: \`<form (submit)="$event.preventDefault(); submit()" style="display: grid; gap: 10px;">
    <label>Display Name <input [formField]="profileForm.displayName" /></label>
    <!-- Double invocation reads FieldState signals: field().touched() / field().errors() -->
    @if (profileForm.displayName().touched() && profileForm.displayName().invalid()) {
      @for (err of profileForm.displayName().errors(); track err.kind) { <p role="alert">{{ err.message }}</p> }
    }
    <label>Status <input [formField]="profileForm.statusText" /></label>
    <label>Bio <textarea [formField]="profileForm.bio"></textarea></label>
    <button type="submit" [disabled]="saving() || !profileForm().valid()">{{ saving() ? "Saving..." : "Save Profile" }}</button>
  </form>\`,
})
export class ProfileEditorComponent {
  initial = input.required<ProfileModel>(); onSave = input.required<(val: ProfileModel) => Promise<void>>();
  saving = signal(false); model = linkedSignal<ProfileModel>(() => ({ ...this.initial() }));
  profileForm = form(this.model, (p) => { required(p.displayName, { message: "Required." }); minLength(p.displayName, 2, { message: "Min 2 chars." }); });
  async submit() { if (!this.profileForm().valid()) return; this.saving.set(true); try { await this.onSave()(this.model()); } finally { this.saving.set(false); } }
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/profile_editor.rs", note: "Validates synchronously in Rust before dispatching `PATCH /api/profile` on `cx.background_executor()`.", code: gpuiProfileRaw.trim() },
          },
        },
      ],
      quiz: [quiz("When should you enforce display-name length checks?", ["Only in the browser UI", "Only inside SQL CHECK constraints", "On both the frontend (instant UX) AND the backend/database (security & integrity)", "Never—accept arbitrary strings"], 2, "Client validation gives instant UX feedback while backend/database validation protects integrity against direct API calls.")],
    },
    {
      id: "l-5-3", slug: "user-stats-dashboard-ui", moduleId: "mod-05", number: "5.3",
      title: "Building the User Statistics & Data Dashboard",
      subtitle: "Visualize Relay's SQL analytics with derived scaling, accessible bar charts, and declarative fetching (`httpResource()` in Angular 22).",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["user-stats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 5.2 we built Relay's validated profile editor (`ProfileEditor`).",
        buildGoal: "Create `frontend/src/components/ActivityBars.{uiExt}` to render activity metrics from Lesson 2.4 with derived scaling and zero charting bloat.",
        milestoneAfter: "Relay's core UI components are built—next, Lesson 5.4 wires them to live API fetching and WebSockets.",
        createdFiles: [file("frontend/src/components/ActivityBars.{uiExt}", "Accessible bar chart visualizing Relay's SQL activity analytics.")],
      },
      sections: [
        prose("stats-ui", "Derived State, Declarative Fetching & Zero-Bloat Charts", [
          "**Never duplicate derived values in mutable state**: compute `max = Math.max(1, ...days.map(d => d.count))` directly from props/signals so empty datasets never divide by zero (`NaN%`).",
          "Normalized percentage bar heights with `role='img'` and `aria-label` beat heavy 200 KB charting packages. On Angular 22, stable **`httpResource()`** fetches declaratively with loading/error signals and automatic request cancellation. Here we use only minimal inline flex/height CSS—Module 7 adds responsive cards, transitions, and animated loading skeletons.",
        ]),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Daily Activity Bar Chart", dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ActivityBars.tsx",
              code: `// Accessible proportional bar chart using only minimal inline layout CSS (polished in Module 7)
export function ActivityBars({ days }: { days: Array<{ label: string; count: number }> }) {
  const max = Math.max(1, ...days.map((d) => d.count)); // Floor at 1 avoids 0/0 NaN%
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 140 }} role="img" aria-label="Daily messages chart">
      {days.map((d) => (
        <div key={d.label} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
          <div style={{ width: "100%", background: "#6366f1", height: \`\${Math.round((d.count / max) * 100)}%\` }} title={\`\${d.count} messages\`} />
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  );
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/components/ActivityBars.svelte",
              code: `<script lang="ts">
  // $derived recalculates max automatically whenever \`days\` updates
  let { days = [] } = $props<{ days: Array<{ label: string; count: number }> }>();
  let max = $derived(Math.max(1, ...days.map((d) => d.count)));
</script>
<div style="display: flex; align-items: flex-end; gap: 8px; height: 140px;" role="img" aria-label="Daily messages chart">
  {#each days as d (d.label)}
    <div style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center;">
      <div style="width: 100%; background: #6366f1;" style:height="{Math.round((d.count / max) * 100)}%"></div><span>{d.label}</span>
    </div>
  {/each}
</div>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ActivityBars.tsx",
              code: `import { For, createMemo } from "solid-js";
// Memoized derived max recomputes only when props.days changes
export function ActivityBars(props: { days: Array<{ label: string; count: number }> }) {
  const max = createMemo(() => Math.max(1, ...props.days.map((d) => d.count)));
  return (
    <div style={{ display: "flex", "align-items": "flex-end", gap: "8px", height: "140px" }} role="img" aria-label="Daily messages chart">
      <For each={props.days}>{(d) => (
        <div style={{ flex: 1, height: "100%", display: "flex", "flex-direction": "column", "justify-content": "flex-end", "align-items": "center" }}>
          <div style={{ width: "100%", background: "#6366f1", height: \`\${Math.round((d.count / max()) * 100)}%\` }} /><span>{d.label}</span>
        </div>
      )}</For>
    </div>
  );
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/components/ActivityBars.vue",
              code: `<script setup lang="ts">
import { computed } from "vue";
// Guard with Math.max(1, ...) so empty datasets never divide by zero
const props = defineProps<{ days: Array<{ label: string; count: number }> }>();
const max = computed(() => Math.max(1, ...props.days.map((d) => d.count)));
</script>
<template>
  <div style="display: flex; align-items: flex-end; gap: 8px; height: 140px;" role="img" aria-label="Daily messages chart">
    <div v-for="d in days" :key="d.label" style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center;">
      <div style="width: 100%; background: #6366f1;" :style="{ height: Math.round((d.count / max) * 100) + '%' }" /><span>{{ d.label }}</span>
    </div>
  </div>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/activity-bars.component.ts",
              note: "Fetches stats declaratively with stable `httpResource()` and computes bar heights with `@let`.",
              code: `// httpResource is Angular 22's stable signal-native HTTP fetching primitive
import { httpResource } from "@angular/common/http";
import { Component, computed, input } from "@angular/core";
interface DayActivity { label: string; count: number }

@Component({
  selector: "app-activity-bars",
  template: \`@if (stats.isLoading()) { <p>Loading activity stats...</p> }
    @else if (stats.error()) { <p role="alert">Failed to load stats.</p> }
    @else { <div style="display: flex; align-items: flex-end; gap: 8px; height: 140px;" role="img" aria-label="Daily messages chart">
      @for (d of days(); track d.label) { @let pct = (d.count / max()) * 100;
        <div style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center;">
          <div style="width: 100%; background: #6366f1;" [style.height.%]="pct"></div><span>{{ d.label }}</span>
        </div>
      }</div> }\`,
})
export class ActivityBarsComponent {
  conversationId = input.required<string>();
  stats = httpResource<DayActivity[]>(() => \`/api/conversations/\${this.conversationId()}/stats/daily\`);
  days = computed(() => this.stats.value() ?? []);
  max = computed(() => Math.max(1, ...this.days().map((d) => d.count)));
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/activity_bars.rs", note: "Draws scaled GPU bar rectangles with `.max(1)` zero-division safety.", code: gpuiBarsRaw.trim() },
          },
        },
      ],
      quiz: [quiz("Why guard `Math.max(1, ...values)` when scaling bar chart heights?", ["To prevent division by zero (`NaN%`) when all counts are 0", "Because CSS does not support percentages under 1%", "To make every bar equal height", "To satisfy TypeScript strict null checks on strings"], 0, "If a new user has zero messages across every day, dividing by 0 yields NaN, breaking inline heights.")],
    },
    {
      id: "l-5-4", slug: "frontend-data-routing-a11y", moduleId: "mod-05", number: "5.4",
      title: "Data Fetching, Client Routing, WebSockets & Accessibility",
      subtitle: "Wire Relay's frontend to the API with `AbortController` race-condition guards, cookie credentials, reconnecting WebSockets, and `aria-live` semantics.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "profiles", "user-stats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lessons 5.1–5.3 we built `ThreadHeader`, `ProfileEditor`, and `ActivityBars`.",
        buildGoal: "Create `frontend/src/lib/api.ts` (typed Fetch + reconnecting WebSocket) and `frontend/src/App.tsx` (room switching, cleanup effects, and a11y landmarks).",
        milestoneAfter: "Relay loads real conversations/stats, cancels stale fetches on rapid room switches, and reconnects dropped WebSockets automatically.",
        createdFiles: [
          file("frontend/src/lib/api.ts", "Typed API client with credentials: 'include', AbortController support, and reconnecting WebSocket."),
          file("frontend/src/App.tsx", "Top-level Relay shell combining conversation routing, search, profile, and stats views."),
        ],
      },
      sections: [
        prose("fetching-lifecycle-a11y", "Async State, `AbortController`, WebSocket Backoff & Accessibility", [
          "Model four explicit UI states (**loading**, **error**, **empty**, **data**) and pass **`credentials: 'include'`** on `fetch()` so browsers send Relay's `HttpOnly` session cookie. Pass **`AbortController.signal`** and abort inside effect cleanup to eliminate out-of-order race conditions when switching rooms quickly.",
          "Reconnect dropped WebSockets with **exponential backoff** (`500ms → 1s → 2s → ...`, capped at `10s`) rather than tight retry loops. Wrap chat feeds in **`aria-live='polite'`** and use semantic `<header>`, `<aside>`, and `<main>` landmarks.",
        ]),
        codeBlock("Step 1: Build Relay's Typed API & Reconnecting WebSocket Client", "frontend/src/lib/api.ts", "typescript", frontendApiRaw.trim()),
        codeBlock("Step 2: Compose Relay's App Shell & Cleanup Effects", "frontend/src/App.tsx", "tsx", `import { useEffect, useState } from "react";
import { apiFetch, connectRoomSocket } from "./lib/api";

export function useConversationMessages(conversationId: string) {
  const [messages, setMessages] = useState<Array<{ id: string; body: string }>>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!conversationId) return;
    const ctrl = new AbortController(); // Cancels stale fetch if room switches mid-flight
    setLoading(true);
    apiFetch<{ messages: Array<{ id: string; body: string }> }>(\`/api/conversations/\${encodeURIComponent(conversationId)}/messages\`, { signal: ctrl.signal })
      .then((d) => setMessages(d.messages)).catch(() => {}).finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    const disconnect = connectRoomSocket(conversationId, (e) => {
      if (e.type === "message") setMessages((p) => [...p, e.payload as { id: string; body: string }]);
    });
    return () => { ctrl.abort(); disconnect(); };
  }, [conversationId]);
  return { messages, loading };
}`),
      ],
      quiz: [quiz("Why pass an `AbortController.signal` into `fetch()` when loading messages for a selected chat room?", ["To encrypt the JSON response body", "To cancel stale requests if the user switches rooms quickly so an older response cannot overwrite the newer room", "Because browsers disallow `fetch()` without a signal", "To disable WebSockets"], 1, "Aborting the previous fetch in cleanup eliminates out-of-order network race conditions and avoids memory leaks.")],
    },
    {
      id: "l-5-5", slug: "frontend-local-dev", moduleId: "mod-05", number: "5.5",
      title: "Running the Frontend Locally with Vite",
      subtitle: "Configure Vite's HMR dev server, proxy `/api` and WebSockets to Wrangler on `:8787`, and handle `VITE_*` env vars safely.",
      durationMinutes: 10, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lesson 5.4 we wired Relay's frontend to the backend API and Durable Object WebSockets.",
        buildGoal: "Configure `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`, and `frontend/src/main.tsx` for local HMR development with zero CORS friction.",
        milestoneAfter: "Relay's frontend and backend run side-by-side locally on `:5173` and `:8787` (production deployment is covered in Module 9).",
        createdFiles: [
          file("frontend/package.json", "Frontend Vite, React 19, and Tailwind CSS v4 dependencies and scripts."),
          file("frontend/tsconfig.json", "Browser + Vite client TypeScript configuration for relay/frontend."),
          file("frontend/vite.config.ts", "Vite config proxying /api and /auth (including WebSockets) to localhost:8787."),
          file("frontend/index.html", "SPA HTML shell mounting the frontend bundle into #root."),
          file("frontend/src/main.tsx", "Frontend JavaScript entrypoint mounting <App /> and importing styles."),
        ],
      },
      sections: [
        prose("vite-dev-proxy", "Running Locally: Vite HMR, Dev Proxying & `VITE_*` Env Vars", [
          "Run Wrangler in Terminal 1 (`:8787`) and **Vite** in Terminal 2 (`:5173`) for instant **HMR**. Configuring `server.proxy` in `frontend/vite.config.ts` forwards `/api` (with `ws: true`) and `/auth` to `:8787` so session cookies stay same-origin locally with zero CORS setup.",
          "**Security rule**: Vite embeds `import.meta.env.VITE_*` directly into public browser JS—use it strictly for public config like `VITE_API_BASE_URL`, **never** secrets.",
        ]),
        codeBlock("Step 1: Configure Vite's Dev Proxy in frontend/vite.config.ts", "frontend/vite.config.ts", "typescript", viteConfigRaw.trim()),
        steps("Run Relay Frontend & Backend Together Locally", [
          { title: "Terminal 1: Start Relay Backend on :8787", detail: "Boot Wrangler Miniflare with your local D1 database.", command: "cd relay/backend && npm install && npm run db:migrate:local && npm run dev" },
          { title: "Terminal 2: Start Vite Frontend Dev Server on :5173", detail: "Launch Vite with instant HMR and `/api` + WebSocket proxying.", command: "cd relay/frontend && npm install && npm run dev" },
          { title: "Verify Type Safety Locally", detail: "Typecheck `frontend/src/` while iterating (production bundling & deploy live in Module 9).", command: "cd relay/frontend && npm run typecheck" },
        ]),
      ],
      quiz: [quiz("Why should you NEVER store `GITHUB_CLIENT_SECRET` inside a `VITE_GITHUB_SECRET` frontend env variable?", ["Vite ignores variables starting with VITE_", "Vite embeds `VITE_*` values verbatim into the public browser JavaScript bundle where anyone can read them", "GitHub rejects uppercase environment variable names", "Cookies stop working when `VITE_` variables exist"], 1, "Anything prefixed with `VITE_` is compiled into client-side JS shipped to every user's browser. Secrets must stay on the backend.")],
    },
    {
      id: "l-5-6", slug: "gpui-rust-client", moduleId: "mod-05", number: "5.6",
      title: "Native Desktop Track: GPUI (Rust) Client for Deployed Relay",
      subtitle: "Build a GPU-accelerated Rust desktop client with GPUI (`gpui.rs`), `reqwest` session cookies, and `wss://` Durable Object WebSockets connected to deployed Relay.",
      durationMinutes: 18, difficulty: "Advanced",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lessons 5.1–5.5 we built Relay's web UI and Vite local dev server—now we add the optional native Rust desktop track using GPUI.",
        buildGoal: "Create the standalone `gpui/` Rust crate (`Cargo.toml`, `.env.example`, `src/api.rs`, `src/app.rs`, `src/theme.rs`, `src/main.rs`) connecting over HTTPS + `wss://` to any local or deployed Relay Workers backend.",
        milestoneAfter: "You have a native 120fps GPUI Rust client that authenticates, loads rooms, sends messages, edits profiles, views stats, and joins Durable Object WebSockets.",
        createdFiles: [
          file("gpui/Cargo.toml", "Rust 2024 crate manifest declaring gpui, reqwest, tokio-tungstenite, serde, and dotenvy."),
          file("gpui/.env.example", "Documents RELAY_API_URL pointing to localhost:8787 or your deployed workers.dev origin."),
          file("gpui/src/api.rs", "Typed HTTPS REST client (with cookie jar) and wss:// WebSocket connector for Relay."),
          file("gpui/src/app.rs", "Root GPUI Render view wiring rooms, optimistic chat, profile, and stats views."),
          file("gpui/src/theme.rs", "Celestial nebula & starlight RGB palette constants for GPUI views."),
          file("gpui/src/main.rs", "Desktop entrypoint launching Application::new().run() and opening the Relay window."),
        ],
      },
      sections: [
        prose("gpui-architecture", "Connecting a Native GPUI (Rust) Client to Deployed Relay", [
          "Because Relay exposes clean JSON REST endpoints (`/api/*`) and standard WebSockets (`/api/ws/:roomId`), the exact same Cloudflare Worker serves a **native 120fps Rust desktop client** built with **GPUI (`https://gpui.rs/`)**—with zero browser engine or Electron overhead.",
          "Three crates power the bridge: **`reqwest`** (`rustls-tls` + `cookie_store`) retains Relay's `HttpOnly` `relay_session` cookie across HTTPS calls; **`tokio-tungstenite`** streams `wss://<worker>.workers.dev/api/ws/:roomId` rooms; and GPUI's **`cx.background_executor()`** keeps all I/O off the UI thread, handing typed `serde` DTOs back via `WeakEntity::update` + `cx.notify()`.",
        ]),
        codeBlock("Step 1: Configure the GPUI Crate in gpui/Cargo.toml", "gpui/Cargo.toml", "toml", gpuiCargoRaw.trim()),
        codeBlock("Step 2: Build the HTTPS & WebSocket Client in gpui/src/api.rs", "gpui/src/api.rs", "rust", gpuiApiRaw.trim()),
        codeBlock("Step 3: Launch the Native GPUI Window in gpui/src/main.rs", "gpui/src/main.rs", "rust", gpuiMainRaw.trim()),
        steps("Run the GPUI Client Against Local or Deployed Relay", [
          { title: "Install Rust Stable Toolchain", detail: "GPUI uses Rust Edition 2024—verify `rustc --version` is up to date.", command: "rustup update stable" },
          { title: "Connect to Local Wrangler (:8787)", detail: "Run the native window against `relay/backend` locally.", command: "cd relay/gpui && RELAY_API_URL=http://localhost:8787 cargo run" },
          { title: "Connect to Deployed Cloudflare Workers", detail: "Set `RELAY_API_URL` in `.env` to your `workers.dev` origin and build release.", command: "cd relay/gpui && cp .env.example .env && cargo run --release" },
        ]),
      ],
      quiz: [quiz("Why does the GPUI Relay client run `reqwest` calls inside `cx.background_executor()` instead of `Render::render()`?", ["Rust forbids HTTP libraries inside traits", "Keeping network I/O off the UI thread preserves smooth 120fps GPU rendering, updating the view safely via `this.update` and `cx.notify()`", "Cloudflare Workers block requests from UI threads", "Cookies only work on background threads"], 1, "`Render::render()` synchronously emits GPU primitives for the current frame; async work runs on the background executor and redraws via `cx.notify()`.")],
    },
  ],
};
