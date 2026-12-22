import type { CurriculumModule } from "../types";
import frontendApiRaw from "../../../relay/frontend/src/lib/api.ts?raw";
import viteConfigRaw from "../../../relay/frontend/vite.config.ts?raw";
import gpuiCargoRaw from "../../../relay/gpui/Cargo.toml?raw";
import gpuiApiRaw from "../../../relay/gpui/src/api.rs?raw";
import gpuiAppRaw from "../../../relay/gpui/src/app.rs?raw";
import gpuiMainRaw from "../../../relay/gpui/src/main.rs?raw";
import gpuiThreadRaw from "../../../relay/gpui/src/components/thread_header.rs?raw";
import gpuiProfileRaw from "../../../relay/gpui/src/components/profile_editor.rs?raw";
import gpuiBarsRaw from "../../../relay/gpui/src/components/activity_bars.rs?raw";
import { WEB_FRONTENDS, callout, codeBlock, file, prose, quiz, steps } from "./dsl";

export const module05: CurriculumModule = {
  id: "mod-05", number: 5, title: "Modern UI: React, Svelte, Solid, Vue, Angular & GPUI (Rust)", shortTitle: "UI & Clients",
  description: "Build Relay's interactive UI—optimistic threads, accessible profile forms, stats charts, typed API/WebSocket state management, and local runner setup.",
  accent: "indigo", icon: "LayoutTemplate",
  lessons: [
    {
      id: "l-5-1", slug: "contemporary-reactivity-patterns", moduleId: "mod-05", number: "5.1",
      title: "Contemporary Component Patterns & Reactivity",
      subtitle: "Build Relay's optimistic message thread with modern unidirectional data flow and reactive state.",
      durationMinutes: 18, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"], stackDimensions: ["frontend"], embeddedLab: "framework-comparator",
      walkthrough: {
        previousRecap: "In Modules 2–4 we built Relay's backend (database, REST API, WebSocket rooms, and OAuth/Passkey auth)—now we build the UI.",
        buildGoal: "Create `frontend/src/components/ThreadHeader.{uiExt}` implementing Relay's chat list and optimistic message send with rollback on error.",
        milestoneAfter: "Sending a message renders immediately at 0ms latency while syncing in the background with `/api/conversations/:id/messages`.",
        createdFiles: [file("frontend/src/components/ThreadHeader.{uiExt}", "Chat message list, syncing indicator, and optimistic message composer.")],
      },
      sections: [
        prose("reactivity-overview", "Components, Reactivity, Unidirectional Data Flow & Optimistic UI", [
          "Modern UIs split screens into reusable **components** (self-contained units combining markup, state, and event handlers) powered by **reactivity**—the framework watches your state and automatically updates the screen whenever values change. With **unidirectional data flow**, state flows *down* from parent to child and user actions flow *up* via callbacks so you always know who owns each piece of data.",
          "**Optimistic UI** renders a sent message bubble immediately at 0ms while the `POST` request runs in the background, swapping in the confirmed database record on success or rolling back cleanly on failure. Always key list items with a stable database `id` rather than array index.",
        ]),
        prose("reactivity-dom-note", "What Is the DOM?", [
          "The **DOM (Document Object Model)** is the live tree of HTML elements inside your browser tab (`<section>`, `<ul>`, `<li>`). Modern web frameworks differ mainly in *how* they keep that DOM in sync with state—either diffing a lightweight **Virtual DOM** (React) or updating exact text/attribute nodes directly with fine-grained **Signals / Runes** (Svelte, Solid, Vue Vapor, Angular).",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("reactivity-react", "Reactivity in React 19: Compiler, Transitions & `useOptimistic`", [
          "**React 19** pairs its Fiber Virtual DOM with the **React Compiler** (automatic memoization without manual `useMemo`/`useCallback` clutter), **`useTransition`** for non-blocking async actions, and **`useOptimistic`** to layer temporary pending messages over confirmed state with automatic rollback.",
          "Notice we intentionally stick to **plain semantic HTML and minimal inline CSS** across Module 5 so you can focus purely on React state and reactivity—in **Module 7** we will style every Relay component with Tailwind CSS v4, dark/light tokens, and custom animations.",
        ], undefined, { frontend: ["react"] }),
        prose("reactivity-svelte", "Reactivity in Svelte 5: Fine-Grained Runes", [
          "**Svelte 5** compiles components into plain JavaScript powered by **Runes**: **`$props()`** declares inputs, **`$state()`** creates deeply reactive values, and **`$derived()`** computes cached values automatically without diffing a Virtual DOM.",
          "Notice we intentionally stick to **plain semantic HTML and minimal inline CSS** across Module 5 so you can focus purely on Svelte reactivity—in **Module 7** we will style every Relay component with Tailwind CSS v4, dark/light tokens, and custom animations.",
        ], undefined, { frontend: ["svelte"] }),
        prose("reactivity-solid", "Reactivity in SolidJS 2: Signals & Zero-VDOM Updates", [
          "**SolidJS 2** runs component functions *once* to create real DOM nodes and subscribes individual text/attribute bindings directly to **`createSignal()`** getters and **`createMemo()`** derivations—updating only the exact DOM node that changed with zero Virtual DOM overhead.",
          "Notice we intentionally stick to **plain semantic HTML and minimal inline CSS** across Module 5 so you can focus purely on Solid signals—in **Module 7** we will style every Relay component with Tailwind CSS v4, dark/light tokens, and custom animations.",
        ], undefined, { frontend: ["solid"] }),
        prose("reactivity-vue", "Reactivity in Vue 3.6: Alien Signals & Vapor Mode", [
          "**Vue 3.6** pairs **`<script setup lang=\"ts\">`**, **`ref()`**, and **`computed()`** with its ultra-fast Alien Signals reactivity core and opt-in **Vapor Mode** (`<script setup vapor lang=\"ts\">`) to compile templates into direct DOM updates.",
          "Notice we intentionally stick to **plain semantic HTML and minimal inline CSS** across Module 5 so you can focus purely on Vue reactivity—in **Module 7** we will style every Relay component with Tailwind CSS v4, dark/light tokens, and custom animations.",
        ], undefined, { frontend: ["vue"] }),
        prose("reactivity-angular", "Reactivity in Angular 22: Zoneless Signals & `linkedSignal`", [
          "**Angular 22** is standalone and `OnPush` by default, zoneless-ready, and built around signals: **`input()`** declares reactive props, **`linkedSignal()`** derives resettable local state from parent inputs, **`computed()`** caches derivations, and stable **Signal Forms** (`@angular/forms/signals`) bind inputs cleanly.",
          "Notice we intentionally stick to **plain semantic HTML and minimal inline CSS** across Module 5 so you can focus purely on Angular signals—in **Module 7** we will style every Relay component with Tailwind CSS v4, dark/light tokens, and custom animations.",
        ], undefined, { frontend: ["angular"] }),
        prose("reactivity-gpui", "Reactivity in GPUI (Rust): Entities, `Render` & Background Executors", [
          "On the **GPUI (Rust)** desktop track (`https://gpui.rs/`), views are Rust **`Entity<T>`** structs implementing the **`Render`** trait that emit batched GPU quads directly at 120fps—with zero browser engine or Electron runtime.",
          "Async HTTP and WebSocket work runs off the UI thread on **`cx.background_executor()`**, updating entity state safely via `this.update(&mut cx, ...)` and triggering a frame redraw with **`cx.notify()`**.",
        ], undefined, { frontend: ["gpui"] }),
        callout("info", "New to Rust & GPUI (gpui.rs)? 60-second primer", "**GPUI** is the hybrid GPU UI framework built for Zed. Views live in an **`Entity<T>`** arena and implement **`Render`** using chained `div()` builders (`.flex()`, `.p(px(16.0))`, `.bg(rgb(0x0f1228))`). Async HTTP/WebSocket work runs off the UI thread on **`cx.background_executor()`**, updating state through `this.update(&mut cx, ...)` + **`cx.notify()`**.", { collapsible: true, when: { frontend: ["gpui"] } }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Optimistic Message Thread & Composer",
          description: "Optimistic message thread and composer tailored to your active UI track.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              note: "React 19 Compiler auto-memoizes renders; pair with `<ViewTransition>` and `<Activity>`. Styled with Tailwind v4 & spring motion in Module 7.",
              code: `// React 19 optimistic message thread using plain semantic HTML + minimal basic inline CSS
import { useOptimistic, useState, useTransition, type SubmitEvent } from "react";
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

  function handleSend(e: SubmitEvent<HTMLFormElement>) {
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
              code: `<!-- Svelte 5 Runes: $props for inputs, $state for deeply reactive state, $derived for cached values -->
<script lang="ts">
  interface Message { id: string; body: string; pending?: boolean }
  let { initialMessages = [], sendToApi }: { initialMessages: Message[]; sendToApi: (b: string) => Promise<Message> } = $props();
  // $state proxies array mutations (push/index assignment) directly into fine-grained DOM updates
  let messages = $state<Message[]>([...initialMessages]), draft = $state("");
  let pendingCount = $derived(messages.filter((m) => m.pending).length);

  async function handleSend() {
    const text = draft.trim(); if (!text) return; draft = "";
    // 1) Optimistic insert at 0ms using a temporary client ID
    const tmp = \`tmp-\${Date.now()}\`; messages.push({ id: tmp, body: text, pending: true });
    // 2) Replace temp row with confirmed DB record on success, or roll back cleanly on error
    try { const saved = await sendToApi(text); const i = messages.findIndex((m) => m.id === tmp); if (i !== -1) messages[i] = saved; }
    catch { messages = messages.filter((m) => m.id !== tmp); }
  }
</script>
<section>
  <header>{messages.length} messages {#if pendingCount > 0}(syncing...){/if}</header>
  <!-- Key each bubble by stable (msg.id) so DOM nodes never scramble on rollback -->
  <ul>{#each messages as msg (msg.id)}<li style:opacity={msg.pending ? 0.6 : 1}>{msg.body}</li>{/each}</ul>
  <input bind:value={draft} /><button onclick={handleSend}>Send</button>
</section>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              note: "SolidJS 2 brings async-aware `createMemo`, draft-first stores, and fine-grained DOM updates with zero VDOM.",
              code: `// Solid components run ONCE; calling signal getters like messages() subscribes exact DOM nodes
import { createSignal, createMemo, For, Show } from "solid-js";
interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader(props: { initialMessages: Message[]; sendToApi: (b: string) => Promise<Message> }) {
  // Fine-grained signals + memoized derived syncing state (zero Virtual DOM diffing)
  const [messages, setMessages] = createSignal<Message[]>(props.initialMessages), [draft, setDraft] = createSignal("");
  const isSyncing = createMemo(() => messages().some((m) => m.pending));

  async function handleSend() {
    const text = draft().trim(); if (!text) return; setDraft("");
    // 1) Append temporary optimistic bubble immediately at 0ms
    const tmp = \`tmp-\${Date.now()}\`; setMessages((p) => [...p, { id: tmp, body: text, pending: true }]);
    // 2) Swap in the saved server message or filter out the failed optimistic row
    try { const saved = await props.sendToApi(text); setMessages((p) => p.map((m) => (m.id === tmp ? saved : m))); }
    catch { setMessages((p) => p.filter((m) => m.id !== tmp)); }
  }

  return (
    <section>
      <header>{messages().length} messages <Show when={isSyncing()}>(syncing...)</Show></header>
      {/* <For> keys list items by reference so unchanged bubbles never re-render */}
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
// ref() wraps reactive values (accessed via .value in JS; auto-unwrapped inside <template>)
const messages = ref<Message[]>([...props.initialMessages]), draft = ref("");
const isSyncing = computed(() => messages.value.some((m) => m.pending));

async function handleSend() {
  const text = draft.value.trim(); if (!text) return; draft.value = "";
  // 1) Push an optimistic pending message immediately at 0ms
  const tmp = \`tmp-\${Date.now()}\`; messages.value.push({ id: tmp, body: text, pending: true });
  // 2) Commit confirmed DB record or remove the temporary bubble if the request throws
  try { const saved = await props.sendToApi(text); const i = messages.value.findIndex((m) => m.id === tmp); if (i !== -1) messages.value[i] = saved; }
  catch { messages.value = messages.value.filter((m) => m.id !== tmp); }
}
</script>
<template>
  <section>
    <header>{{ messages.length }} messages <span v-if="isSyncing">(syncing...)</span></header>
    <!-- Always pair v-for with a stable :key="m.id" -->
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
  // Built-in @if / @for control flow with mandatory \`track m.id\` for efficient DOM reconciliation
  template: \`<section><header>{{ messages().length }} messages @if (isSyncing()) { <span>(syncing...)</span> }</header>
    <ul>@for (m of messages(); track m.id) { <li [style.opacity]="m.pending ? 0.6 : 1">{{ m.body }}</li> }</ul>
    <form (submit)="$event.preventDefault(); handleSend()"><input [formField]="composer.draft" /><button type="submit">Send</button></form></section>\`,
})
export class ThreadHeaderComponent {
  // Signal inputs + linkedSignal() that automatically resets whenever parent \`initialMessages\` changes
  initialMessages = input<Message[]>([]); sendToApi = input.required<(body: string) => Promise<Message>>();
  messages = linkedSignal<Message[]>(() => [...this.initialMessages()]);
  composerModel = signal({ draft: "" }); composer = form(this.composerModel);
  isSyncing = computed(() => this.messages().some((m) => m.pending));

  async handleSend() {
    const text = this.composerModel().draft.trim(); if (!text) return; this.composerModel.set({ draft: "" });
    // 1) Append pending optimistic bubble immediately, then swap or roll back cleanly on error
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
      quiz: [
        quiz("What UX benefit does optimistic UI provide in a messaging app?", ["It permanently skips writing messages to SQLite", "Messages appear instantly while the network request completes, rolling back automatically on error", "It compresses audio attachments by 90%", "It removes the need for HTTPS"], 1, "Optimistic updates make chat feel instantaneous on slow networks while keeping the server as the source of truth."),
        quiz("In **unidirectional data flow**, how do state and user actions travel between parent and child components?", ["State flows down from parent to child, and user interactions flow back up through callbacks or events", "Child components mutate parent databases directly", "Data travels randomly between siblings", "UI updates require reloading the entire application"], 0, "One-way data flow makes it easy to trace which component owns and updates every piece of state."),
        quiz("Why should rendered message lists be keyed by each message's stable database `id` rather than array index?", ["Array indices cause syntax errors in TypeScript", "Stable IDs let the UI match existing message items accurately during optimistic inserts, rollbacks, and prepended history pages", "Database IDs automatically sort alphabetically", "Keys encrypt message bodies in memory"], 1, "Keying by stable ID prevents subtle animation glitches or misapplied state when items are inserted, removed, or rolled back."),
      ],
    },
    {
      id: "l-5-2", slug: "profiles-dms-groups-ui", moduleId: "mod-05", number: "5.2",
      title: "Building Profiles, Editable Avatars, DMs & 3+ Person Groups",
      subtitle: "Build Relay's validated profile and avatar editor with optimistic photo previews, multipart uploads, initials fallback, and backend Zod 4 safety.",
      durationMinutes: 16, difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 5.1 we built Relay's optimistic message thread component (`ThreadHeader`).",
        buildGoal: "Create `frontend/src/components/ProfileEditor.{uiExt}` with editable profile picture upload/preview/removal, inline validation, accessible labels, and submission wired to `PATCH /api/profile` and `POST/DELETE /api/profile/avatar`.",
        milestoneAfter: "Users edit their profile picture, display name, status, and bio with instant previews synced across every message bubble and stats leaderboard.",
        createdFiles: [file("frontend/src/components/ProfileEditor.{uiExt}", "Validated profile & editable avatar editor synced to /api/profile and /api/profile/avatar.")],
      },
      sections: [
        prose("what-is-hydration", "Key Concepts: Hydration, Controlled Forms & Local Previews", [
          "Before writing `ProfileEditor`, three terms come up repeatedly in modern frontend forms:",
        ], [
          "**Hydration** — populating empty client-side UI or form state with live data fetched from the server (here, loading your saved profile from `GET /api/me`). In server-rendered (SSR) frameworks, *hydration* also refers to attaching client JavaScript event listeners and reactive state onto pre-rendered HTML.",
          "**Controlled form** — form inputs whose current value is driven directly by component state rather than living unmanaged in the DOM, keeping validation and resets predictable.",
          "**Client + server validation** — checking `displayName.length >= 2` in the UI gives instant feedback, while backend Zod 4 schemas protect integrity against direct API calls.",
        ]),
        prose("avatar-browser-apis", "Browser APIs for Profile Pictures: `FormData` & Object URLs", [
          "Two built-in browser APIs power smooth avatar uploads without third-party libraries: **`FormData`** packages a picked `File` into an HTTP `multipart/form-data` request body, and **`URL.createObjectURL(file)`** creates a temporary local `blob:` URL pointing to that file in memory so users see an instant circular preview before the upload finishes.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("profile-sync-react", "Controlled Forms, Multipart Avatar Uploads & Preview Cleanup in React 19", [
          "Hydrate the form from `/api/me`, keep text fields controlled (`value` + `onChange`), compute `valid` directly on render, and wire `<input type='file' accept='image/png,image/jpeg,image/webp' />` to **`POST /api/profile/avatar`** via `FormData`—**never** manually set a `Content-Type` header on `FormData` so `fetch()` automatically attaches the multipart boundary.",
          "Calling **`URL.createObjectURL(file)`** gives an instant circular preview while the upload runs; revoke old blob URLs with **`URL.revokeObjectURL()`** in a `useEffect` cleanup so repeated photo picks never leak memory. When `avatarUrl` is `null`, fall back cleanly to uppercase initials.",
        ], undefined, { frontend: ["react"] }),
        prose("profile-sync-svelte", "Two-Way Form Bindings, `$derived` Validation & Avatar Previews in Svelte 5", [
          "Hydrate a deeply reactive `$state` form object from `/api/me`, bind inputs cleanly with **`bind:value`**, derive `valid` with **`$derived()`**, and send picked avatar files via `FormData` to `POST /api/profile/avatar` (omitting manual `Content-Type` so the browser generates the multipart boundary).",
          "Show an instant preview with `URL.createObjectURL(file)` (revoking previous blob URLs on replace/destroy) and provide a **Remove** button calling `DELETE /api/profile/avatar` to revert cleanly to initials.",
        ], undefined, { frontend: ["svelte"] }),
        prose("profile-sync-solid", "Fine-Grained Store Forms & Avatar Uploads in SolidJS 2", [
          "Use **`createStore()`** from `solid-js/store` so typing into `displayName` updates only that single property without re-running sibling fields, while an independent `previewUrl` signal handles optimistic **`URL.createObjectURL(file)`** avatar previews and **`onCleanup()`** revokes stale blob URLs.",
          "Upload selected PNG/JPEG/WebP files via `FormData` to `POST /api/profile/avatar` (without manually setting `Content-Type`) and allow removing the photo via `DELETE /api/profile/avatar`.",
        ], undefined, { frontend: ["solid"] }),
        prose("profile-sync-vue", "Reactive Form State, `v-model` & Avatar Uploads in Vue 3.6", [
          "Wrap the profile fields in **`reactive()`**, bind inputs with **`v-model`**, compute `valid` via **`computed()`**, and intercept form submission with `@submit.prevent` while backend Zod 4 enforces server-side integrity.",
          "Preview chosen avatars instantly with `URL.createObjectURL(file)` (cleaning up in **`onUnmounted`**), upload via multipart `FormData` to `POST /api/profile/avatar`, and render an initials fallback whenever `avatarUrl` is empty.",
        ], undefined, { frontend: ["vue"] }),
        prose("profile-sync-angular", "Signal Forms (`@angular/forms/signals`) & Avatar Previews in Angular 22", [
          "Angular 22's stable **Signal Forms** wrap a `linkedSignal()` model with `form(this.model, ...)`, attach declarative validators (`required`, `minLength`), bind inputs with **`[formField]`**, and pair cleanly with an `avatarPreview` signal for optimistic **`URL.createObjectURL()`** profile photo previews.",
          "Clean up temporary object URLs via `DestroyRef` / `URL.revokeObjectURL()`, upload images with `FormData` to `POST /api/profile/avatar`, and render a circular initials badge whenever no avatar URL is set.",
        ], undefined, { frontend: ["angular"] }),
        prose("profile-sync-gpui", "Synchronous Rust Validation & Multipart Avatar Uploads in GPUI", [
          "In GPUI, `ProfileEditor` stores typed `UpdateProfileBody` fields (including `avatar_url: Option<String>`) in Rust struct state, validates `display_name.trim().len() >= 2` synchronously, and dispatches `PATCH /api/profile`, multipart `POST /api/profile/avatar` (`reqwest::multipart::Form`), and `DELETE /api/profile/avatar` on `cx.background_executor()`.",
        ], undefined, { frontend: ["gpui"] }),
        callout("tip", "What Changed in Angular 22 (June 2026 Release)", "**Signal Forms** (`@angular/forms/signals`) and **`httpResource()`** are stable, **`OnPush` is default**, components are standalone without declaring `standalone: true`, `HttpClient` defaults to `fetch`, and `@Service()` replaces verbose `@Injectable({ providedIn: 'root' })`.", { collapsible: true, when: { frontend: ["angular"] } }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Profile & Editable Avatar Editor", dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `// Controlled accessible profile & avatar editor (styled with Tailwind CSS v4 in Module 7)
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react";
export interface ProfileFormValues { displayName: string; bio: string; statusText: string; avatarUrl?: string | null; }

export function ProfileEditor({ initial, onSave, onUploadAvatar, onRemoveAvatar }: {
  initial: ProfileFormValues; onSave: (next: ProfileFormValues) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<string>; onRemoveAvatar: () => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initial.avatarUrl ?? null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const valid = form.displayName.trim().length >= 2; // Derived validity avoids duplicate state flags

  // Revoke temporary Object URLs on replace/unmount so repeated photo picks never leak memory
  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);

  async function pickAvatar(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file || file.size > 2 * 1024 * 1024) return;
    // 1) Optimistic local preview while POST /api/profile/avatar validates magic bytes & saves to R2
    const nextBlob = URL.createObjectURL(file); setBlobUrl(nextBlob); setPreviewUrl(nextBlob);
    // 2) Replace preview with permanent /api/media/avatars/... URL once uploaded
    const remoteUrl = await onUploadAvatar(file);
    setForm((p) => ({ ...p, avatarUrl: remoteUrl })); setPreviewUrl(remoteUrl);
  }

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); if (!valid) return;
    setSaving(true); try { await onSave(form); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {previewUrl ? <img src={previewUrl} alt="Profile avatar" width={56} height={56} style={{ borderRadius: "50%", objectFit: "cover" }} /> : <span>{form.displayName.slice(0, 2).toUpperCase()}</span>}
        <label>Change Photo <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickAvatar} /></label>
        {previewUrl && <button type="button" onClick={async () => { await onRemoveAvatar(); setPreviewUrl(null); setForm((p) => ({ ...p, avatarUrl: null })); }}>Remove</button>}
      </div>
      <label>Display Name <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} aria-invalid={!valid} /></label>
      <label>Status <input value={form.statusText} onChange={(e) => setForm({ ...form, statusText: e.target.value })} /></label>
      <label>Bio <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
      <button type="submit" disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
    </form>
  );
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/components/ProfileEditor.svelte",
              code: `<script lang="ts">
  // 1) Hydrate deeply reactive $state form + avatar preview and compute validity via $derived
  interface ProfileVals { displayName: string; bio: string; statusText: string; avatarUrl?: string | null }
  let { initial, onSave, onUploadAvatar, onRemoveAvatar } = $props<{
    initial: ProfileVals; onSave: (n: ProfileVals) => Promise<void>;
    onUploadAvatar: (f: File) => Promise<string>; onRemoveAvatar: () => Promise<void>;
  }>();
  let form = $state<ProfileVals>({ ...initial }), saving = $state(false), blobUrl = $state<string | null>(null);
  let valid = $derived(form.displayName.trim().length >= 2);
  // Revoke previous temporary Object URLs cleanly whenever blobUrl changes or component unmounts
  $effect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); });

  async function pickAvatar(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0]; if (!file || file.size > 2 * 1024 * 1024) return;
    // 2) Instant preview via Object URL, then swap in the permanent R2 /api/media/avatars/... URL
    blobUrl = URL.createObjectURL(file); form.avatarUrl = blobUrl;
    form.avatarUrl = await onUploadAvatar(file);
  }
  async function submit(e: SubmitEvent) { e.preventDefault(); if (!valid) return; saving = true; try { await onSave({ ...form }); } finally { saving = false; } }
</script>
<!-- 3) Two-way bind:value inputs + circular avatar preview with initials fallback -->
<form onsubmit={submit} style="display: grid; gap: 10px;">
  <div style="display: flex; align-items: center; gap: 12px;">
    {#if form.avatarUrl}<img src={form.avatarUrl} alt="Avatar" width="56" height="56" style="border-radius: 50%; object-fit: cover;" />{:else}<span>{form.displayName.slice(0, 2).toUpperCase()}</span>{/if}
    <input type="file" accept="image/png,image/jpeg,image/webp" onchange={pickAvatar} />
    {#if form.avatarUrl}<button type="button" onclick={async () => { await onRemoveAvatar(); form.avatarUrl = null; }}>Remove</button>{/if}
  </div>
  <label>Display Name <input bind:value={form.displayName} aria-invalid={!valid} /></label>
  <label>Status <input bind:value={form.statusText} /></label>
  <label>Bio <textarea bind:value={form.bio}></textarea></label>
  <button disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
</form>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `import { Show, createSignal, onCleanup } from "solid-js";
import { createStore } from "solid-js/store"; // Fine-grained per-property reactive tracking
interface ProfileVals { displayName: string; bio: string; statusText: string; avatarUrl?: string | null }

export function ProfileEditor(props: {
  initial: ProfileVals; onSave: (n: ProfileVals) => Promise<void>;
  onUploadAvatar: (f: File) => Promise<string>; onRemoveAvatar: () => Promise<void>;
}) {
  // 1) Store tracks each field independently; track blobUrl so onCleanup revokes memory cleanly
  const [form, setForm] = createStore<ProfileVals>({ ...props.initial }), [saving, setSaving] = createSignal(false);
  let lastBlobUrl: string | null = null;
  onCleanup(() => { if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl); });

  async function pickAvatar(file?: File) {
    if (!file || file.size > 2 * 1024 * 1024) return;
    // 2) Show instant Object URL preview while multipart FormData uploads to /api/profile/avatar
    if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    lastBlobUrl = URL.createObjectURL(file); setForm("avatarUrl", lastBlobUrl);
    setForm("avatarUrl", await props.onUploadAvatar(file));
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault(); if (form.displayName.trim().length < 2) return;
    setSaving(true); try { await props.onSave({ ...form }); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "10px" }}>
      <div style={{ display: "flex", "align-items": "center", gap: "12px" }}>
        <Show when={form.avatarUrl} fallback={<span>{form.displayName.slice(0, 2).toUpperCase()}</span>}>
          {(src) => <img src={src()} alt="Avatar" width="56" height="56" style={{ "border-radius": "50%", "object-fit": "cover" }} />}
        </Show>
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void pickAvatar(e.currentTarget.files?.[0])} />
        <Show when={form.avatarUrl}><button type="button" onClick={async () => { await props.onRemoveAvatar(); setForm("avatarUrl", null); }}>Remove</button></Show>
      </div>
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
import { computed, onUnmounted, reactive, ref } from "vue";
interface ProfileVals { displayName: string; bio: string; statusText: string; avatarUrl?: string | null }
const props = defineProps<{
  initial: ProfileVals; onSave: (n: ProfileVals) => Promise<void>;
  onUploadAvatar: (f: File) => Promise<string>; onRemoveAvatar: () => Promise<void>;
}>();

// 1) reactive() proxy tracks nested field mutations; computed() caches derived validity
const form = reactive<ProfileVals>({ ...props.initial }), saving = ref(false);
const valid = computed(() => form.displayName.trim().length >= 2);
let blobUrl: string | null = null;
onUnmounted(() => { if (blobUrl) URL.revokeObjectURL(blobUrl); });

// 2) Instant Object URL preview, then persist permanent /api/media/avatars/... URL
async function pickAvatar(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]; if (!file || file.size > 2 * 1024 * 1024) return;
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  blobUrl = URL.createObjectURL(file); form.avatarUrl = blobUrl;
  form.avatarUrl = await props.onUploadAvatar(file);
}
async function submit() { if (!valid.value) return; saving.value = true; try { await props.onSave({ ...form }); } finally { saving.value = false; } }
</script>
<template>
  <!-- 3) Avatar preview + file input + v-model controlled profile fields -->
  <form @submit.prevent="submit" style="display: grid; gap: 10px;">
    <div style="display: flex; align-items: center; gap: 12px;">
      <img v-if="form.avatarUrl" :src="form.avatarUrl" alt="Avatar" width="56" height="56" style="border-radius: 50%; object-fit: cover;" />
      <span v-else>{{ form.displayName.slice(0, 2).toUpperCase() }}</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" @change="pickAvatar" />
      <button v-if="form.avatarUrl" type="button" @click="onRemoveAvatar().then(() => { form.avatarUrl = null; })">Remove</button>
    </div>
    <label>Display Name <input v-model="form.displayName" /></label>
    <label>Status <input v-model="form.statusText" /></label>
    <label>Bio <textarea v-model="form.bio"></textarea></label>
    <button :disabled="saving || !valid">{{ saving ? "Saving..." : "Save Profile" }}</button>
  </form>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/profile-editor.component.ts",
              note: "Uses Angular 22's stable Signal Forms (`@angular/forms/signals`) plus `DestroyRef` for automatic `URL.revokeObjectURL()` cleanup.",
              code: `// Angular 22 Signal Forms + reactive avatar preview with automatic DestroyRef cleanup
import { Component, DestroyRef, inject, input, linkedSignal, signal } from "@angular/core";
import { form, FormField, minLength, required } from "@angular/forms/signals";
export interface ProfileModel { displayName: string; statusText: string; bio: string; avatarUrl?: string | null }

@Component({
  selector: "app-profile-editor", imports: [FormField],
  template: \`<form (submit)="$event.preventDefault(); submit()" style="display: grid; gap: 10px;">
    <div style="display: flex; align-items: center; gap: 12px;">
      @if (avatarPreview()) { <img [src]="avatarPreview()" alt="Avatar" width="56" height="56" style="border-radius: 50%; object-fit: cover;" /> }
      @else { <span>{{ model().displayName.slice(0, 2).toUpperCase() }}</span> }
      <input type="file" accept="image/png,image/jpeg,image/webp" (change)="pickAvatar($event)" />
      @if (avatarPreview()) { <button type="button" (click)="clearAvatar()">Remove</button> }
    </div>
    <label>Display Name <input [formField]="profileForm.displayName" /></label>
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
  onUploadAvatar = input.required<(file: File) => Promise<string>>(); onRemoveAvatar = input.required<() => Promise<void>>();
  // linkedSignal re-clones \`initial()\` whenever the upstream profile refreshes
  saving = signal(false); model = linkedSignal<ProfileModel>(() => ({ ...this.initial() }));
  avatarPreview = linkedSignal<string | null>(() => this.initial().avatarUrl ?? null);
  private lastBlobUrl: string | null = null;
  profileForm = form(this.model, (p) => { required(p.displayName, { message: "Required." }); minLength(p.displayName, 2, { message: "Min 2 chars." }); });

  // Revoke any temporary blob preview URL when the component is destroyed
  constructor() { inject(DestroyRef).onDestroy(() => { if (this.lastBlobUrl) URL.revokeObjectURL(this.lastBlobUrl); }); }

  // Show an optimistic local preview immediately, then persist the uploaded R2 /api/media/avatars/... URL
  async pickAvatar(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0]; if (!file || file.size > 2 * 1024 * 1024) return;
    if (this.lastBlobUrl) URL.revokeObjectURL(this.lastBlobUrl);
    this.lastBlobUrl = URL.createObjectURL(file); this.avatarPreview.set(this.lastBlobUrl);
    const remoteUrl = await this.onUploadAvatar()(file);
    this.avatarPreview.set(remoteUrl); this.model.update((m) => ({ ...m, avatarUrl: remoteUrl }));
  }
  // Remove active avatar via DELETE /api/profile/avatar and fall back cleanly to initials
  async clearAvatar() { await this.onRemoveAvatar()(); this.avatarPreview.set(null); this.model.update((m) => ({ ...m, avatarUrl: null })); }
  async submit() { if (!this.profileForm().valid()) return; this.saving.set(true); try { await this.onSave()(this.model()); } finally { this.saving.set(false); } }
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/profile_editor.rs", note: "Displays circular avatar initials/status and dispatches `PATCH /api/profile` + multipart `POST /api/profile/avatar` on `cx.background_executor()`.", code: gpuiProfileRaw.trim() },
          },
        },
      ],
      quiz: [
        quiz("When should you enforce display-name length checks?", ["Only in the client UI", "Only inside SQL CHECK constraints", "On both the client UI (instant UX) AND the backend/database (security & integrity)", "Never—accept arbitrary strings"], 2, "Client validation gives instant UX feedback while backend/database validation protects integrity against direct API calls."),
        quiz("What does **hydrating** `ProfileEditor` from `GET /api/me` mean?", [
          "Compressing PNG avatars into ZIP archives",
          "Populating the form's initial empty state with the signed-in user's saved profile data fetched from the server",
          "Deleting local browser cookies on page load",
          "Converting CSS styles into SQL tables",
        ], 1, "In client apps, hydration populates initial UI/form state with live server data (and in SSR apps, attaches client interactivity onto pre-rendered HTML)."),
        quiz("When uploading a profile picture with `fetch('/api/profile/avatar', { method: 'POST', body: formData })`, why must you NOT manually set `Content-Type: multipart/form-data`?", [
          "Browsers reject POST requests that include headers",
          "The browser automatically generates the required `boundary=...` parameter; setting `Content-Type` manually strips the boundary and breaks server parsing",
          "FormData can only upload plain text",
          "Cloudflare R2 requires `Content-Type: application/json` for binary files",
        ], 1, "Omitting `Content-Type` lets `fetch()` emit `multipart/form-data; boundary=----...` so `request.formData()` on the backend parses the uploaded image cleanly.", { frontend: WEB_FRONTENDS }),
        quiz("In GPUI's `ProfileEditor`, why are `upload_avatar` and `submit` dispatched on `cx.background_executor()` instead of directly inside `Render::render()`?", [
          "Rust forbids `reqwest` inside structs",
          "Running blocking/async HTTP and file reads off the UI thread keeps frame rendering smooth at 120fps, updating state safely back on the view via `this.update` + `cx.notify()`",
          "Background executors skip TLS encryption",
          "GPUI cannot serialize JSON on the main thread",
        ], 1, "Offloading file reads and multipart HTTPS uploads to `cx.background_executor()` guarantees the GPU render loop never stalls.", { frontend: ["gpui"] }),
      ],
    },
    {
      id: "l-5-3", slug: "user-stats-dashboard-ui", moduleId: "mod-05", number: "5.3",
      title: "Building the User Statistics & Data Dashboard",
      subtitle: "Visualize Relay's SQL analytics with derived scaling and zero-bloat accessible bar charts.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["user-stats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 5.2 we built Relay's validated profile editor (`ProfileEditor`).",
        buildGoal: "Create `frontend/src/components/ActivityBars.{uiExt}` to render activity metrics from Lesson 2.4 with derived scaling and zero charting bloat.",
        milestoneAfter: "Relay's core UI components are built—next, Lesson 5.4 wires them to live API fetching and WebSockets.",
        createdFiles: [file("frontend/src/components/ActivityBars.{uiExt}", "Accessible bar chart visualizing Relay's SQL activity analytics.")],
      },
      sections: [
        prose("stats-ui-web", "Derived State, ARIA & Zero-Bloat Accessible Bar Charts", [
          "**Derived state** is any value computed directly from existing props or signals rather than stored in a second variable that can drift out of sync: compute `max = Math.max(1, ...days.map(d => d.count))` on the fly so empty datasets never divide by zero (`NaN%`).",
          "Using **ARIA (Accessible Rich Internet Applications)** attributes like `role='img'` and `aria-label` lets screen readers describe visual bar charts cleanly without installing a 200 KB charting package. Here we use only minimal inline flex/height CSS—Module 7 adds responsive cards, transitions, and animated loading skeletons.",
        ], undefined, { frontend: ["react", "svelte", "solid", "vue"] }),
        prose("stats-ui-angular", "Derived State, `httpResource()`, ARIA & Zero-Bloat Charts in Angular 22", [
          "**Derived state** is any value computed directly from existing signals rather than duplicated in mutable state: compute `max = computed(() => Math.max(1, ...this.days().map(d => d.count)))` so empty datasets never divide by zero (`NaN%`).",
          "Angular 22's stable **`httpResource()`** fetches `/api/conversations/:id/stats/daily` declaratively with built-in `isLoading()` and `error()` signals and automatic cancellation whenever `conversationId()` changes. Pairing normalized bar heights with `@let` and **ARIA (Accessible Rich Internet Applications)** attributes (`role='img'`, `aria-label`) beats heavy 200 KB charting packages—Module 7 polishes the styling with Tailwind CSS v4.",
        ], undefined, { frontend: ["angular"] }),
        prose("stats-ui-gpui", "Derived Scaling & Proportional GPU Bar Rectangles in GPUI", [
          "Compute `max_count = self.days.iter().map(|d| d.count).max().unwrap_or(1).max(1)` directly inside `Render::render()` so empty datasets never divide by zero, then size each bar rectangle proportionally in pixels (`px(pct * 120.0)`) on the GPU with zero third-party charting dependencies.",
        ], undefined, { frontend: ["gpui"] }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Daily Activity Bar Chart", dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ActivityBars.tsx",
              code: `// Accessible proportional bar chart using only minimal inline layout CSS (polished in Module 7)
export function ActivityBars({ days }: { days: Array<{ label: string; count: number }> }) {
  // Derive scaling denominator directly from props; floor at 1 so all-zero datasets never produce NaN%
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    // role="img" + aria-label describes the chart cleanly to screen readers
    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 140 }} role="img" aria-label="Daily messages chart">
      {days.map((d) => (
        <div key={d.label} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
          {/* Normalize each bar height as a 0..100% fraction of \`max\` */}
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
  // 1) $derived recomputes the scaling ceiling automatically whenever \`days\` changes
  let { days = [] } = $props<{ days: Array<{ label: string; count: number }> }>();
  let max = $derived(Math.max(1, ...days.map((d) => d.count))); // Floor at 1 avoids 0/0 NaN%
</script>
<!-- 2) Accessible chart container scaling each bar via Svelte's style:height directive -->
<div style="display: flex; align-items: flex-end; gap: 8px; height: 140px;" role="img" aria-label="Daily messages chart">
  {#each days as d (d.label)}
    <!-- Keyed by day label so bars update in place without rebuilding DOM nodes -->
    <div style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center;">
      <div style="width: 100%; background: #6366f1;" style:height="{Math.round((d.count / max) * 100)}%"></div><span>{d.label}</span>
    </div>
  {/each}
</div>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ActivityBars.tsx",
              code: `import { For, createMemo } from "solid-js";
// 1) Memoized derived max recomputes ONLY when props.days updates (floor at 1 avoids NaN%)
export function ActivityBars(props: { days: Array<{ label: string; count: number }> }) {
  const max = createMemo(() => Math.max(1, ...props.days.map((d) => d.count)));
  return (
    // 2) role="img" + aria-label provides screen-reader context without heavy charting packages
    <div style={{ display: "flex", "align-items": "flex-end", gap: "8px", height: "140px" }} role="img" aria-label="Daily messages chart">
      {/* 3) Call max() inside <For> so each bar's inline height updates directly on signal change */}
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
// 1) Guard scaling denominator with Math.max(1, ...) so empty datasets never divide by zero
const props = defineProps<{ days: Array<{ label: string; count: number }> }>();
const max = computed(() => Math.max(1, ...props.days.map((d) => d.count)));
</script>
<template>
  <!-- 2) Accessible flex bar chart using dynamic :style height binding -->
  <div style="display: flex; align-items: flex-end; gap: 8px; height: 140px;" role="img" aria-label="Daily messages chart">
    <!-- 3) Key each bar by day label so Vue patches heights smoothly -->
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
  // Handles loading/error/data states declaratively and computes per-bar percentage with \`@let\`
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
  // Automatically re-fetches and cancels stale requests whenever conversationId() changes
  stats = httpResource<DayActivity[]>(() => \`/api/conversations/\${this.conversationId()}/stats/daily\`);
  days = computed(() => this.stats.value() ?? []);
  // Floor at 1 so empty rooms never produce NaN% bar heights
  max = computed(() => Math.max(1, ...this.days().map((d) => d.count)));
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/activity_bars.rs", note: "Draws scaled GPU bar rectangles with `.max(1)` zero-division safety.", code: gpuiBarsRaw.trim() },
          },
        },
      ],
      quiz: [
        quiz("Why guard `max(1, ...values)` when scaling bar chart heights?", ["To prevent division by zero (`NaN`) when all counts are 0", "Because layouts reject heights under 1%", "To make every bar equal height", "To satisfy strict null checks on strings"], 0, "If a new user has zero messages across every day, dividing by 0 yields NaN, breaking proportional bar heights."),
        quiz("Why compute `max` as **derived state** directly from `days` rather than storing a separate mutable `maxCount` variable?", ["Mutable variables cannot store numbers", "Derived values stay guaranteed in sync whenever `days` changes, eliminating stale-state bugs", "Computing `max` avoids reading props", "It forces an extra API call on every render"], 1, "Computing derived values directly from source data removes an entire class of out-of-sync state bugs."),
        quiz("How does building `ActivityBars` with proportional bars and clear accessibility labels benefit Relay compared to importing a 200 KB charting suite?", ["It disables responsive layouts", "It keeps Relay's client bundle tiny and fast while still conveying chart meaning cleanly to assistive technologies", "It prevents SQL analytics from running", "It requires WebGL shaders"], 1, "Simple proportional bars keep client bundles lean while accessible labels ensure everyone can interpret the metrics."),
      ],
    },
    {
      id: "l-5-4", slug: "frontend-data-routing-a11y", moduleId: "mod-05", number: "5.4",
      title: "Data Fetching, Client Routing, WebSockets & Accessibility",
      subtitle: "Wire Relay's client to the API and Durable Object WebSockets with stale-request cancellation, session cookies, and reconnection backoff.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "profiles", "user-stats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lessons 5.1–5.3 we built `ThreadHeader`, `ProfileEditor`, and `ActivityBars`.",
        buildGoal: "Create `frontend/src/lib/api.ts` (typed REST & WebSocket client) and `frontend/src/App.tsx` (room switching, subscription cleanup, and top-level shell).",
        milestoneAfter: "Relay loads real conversations and stats, prevents stale-response races on rapid room switches, and streams live WebSocket updates.",
        createdFiles: [
          file("frontend/src/lib/api.ts", "Typed API client with session cookies, cancellation support, and WebSocket room connection."),
          file("frontend/src/App.tsx", "Top-level Relay shell combining conversation switching, chat, profile, and stats views."),
        ],
      },
      sections: [
        prose("fetching-lifecycle-web", "Async State, Race Conditions, `AbortController` & WebSocket Backoff", [
          "Model four explicit UI states (**loading**, **error**, **empty**, **data**) and pass **`credentials: 'include'`** on `fetch()` so browsers send Relay's `HttpOnly` session cookie. Switching rooms quickly can trigger a **race condition**—where a slower request for Room A finishes *after* Room B and overwrites the screen with stale messages. Passing **`AbortController.signal`** and calling `ctrl.abort()` in effect cleanup cancels outdated requests cleanly.",
          "When a WebSocket disconnects, reconnect using **exponential backoff** (doubling the wait delay after each failure: `500ms → 1s → 2s → ...`, capped at `10s`) so a restarting server isn't hammered by tight retry loops. Wrap chat feeds in **`aria-live='polite'`** and use semantic `<header>`, `<aside>`, and `<main>` landmarks.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("fetching-lifecycle-gpui", "Async REST, Cookie Jar & `cx.spawn` Room Switching in GPUI", [
          "In GPUI, **`RelayClient`** wraps **`reqwest`** with `.cookie_store(true)` so Relay's `HttpOnly` `relay_session` cookie persists across HTTPS requests, and pairs with **`tokio-tungstenite`** for `wss://` Durable Object rooms.",
          "Inside `RelayApp`, **`cx.spawn`** hands blocking/async network calls off to **`cx.background_executor()`** so the 120fps render loop never stalls, then reconciles typed DTOs back onto `Entity<ThreadHeader>` and `Entity<ActivityBars>` via **`WeakEntity::update`** + **`cx.notify()`**.",
        ], undefined, { frontend: ["gpui"] }),
        codeBlock("Step 1: Build Relay's Typed API & Reconnecting WebSocket Client", "frontend/src/lib/api.ts", "typescript", frontendApiRaw.trim(), undefined, { frontend: WEB_FRONTENDS }),
        codeBlock("Step 1: Build Relay's HTTPS & WebSocket Client in Rust", "gpui/src/api.rs", "rust", gpuiApiRaw.trim(), undefined, { frontend: ["gpui"] }),
        {
          type: "adaptiveCode", title: "Step 2: Wire Room Fetching, WebSockets & Subscription Cleanup",
          description: "Fetches thread history, subscribes to live Durable Object frames, and cleans up automatically when the active room changes.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/App.tsx",
              code: `// React 19: AbortController + WebSocket disconnect inside useEffect cleanup
import { useEffect, useState } from "react";
import { apiFetch, connectRoomSocket } from "./lib/api";
interface Message { id: string; body: string }

export function useConversationMessages(conversationId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!conversationId) return;
    // 1) Create an AbortController so switching rooms cancels any slower in-flight HTTP response
    const ctrl = new AbortController();
    setLoading(true);
    apiFetch<{ messages: Message[] }>(\`/api/conversations/\${encodeURIComponent(conversationId)}/messages\`, { signal: ctrl.signal })
      .then((d) => setMessages(d.messages))
      .catch(() => {}) // Ignore expected AbortError on room change
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });

    // 2) Subscribe to live Durable Object broadcasts for the active room
    const disconnect = connectRoomSocket(conversationId, (e) => {
      if (e.type === "message") setMessages((p) => [...p, e.payload as Message]);
    });

    // 3) Cleanup runs before the next room's effect or on unmount—preventing leaks & race conditions
    return () => { ctrl.abort(); disconnect(); };
  }, [conversationId]);

  return { messages, loading };
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/App.svelte",
              code: `<!-- Svelte 5: $effect automatically tracks conversationId and runs its returned cleanup -->
<script lang="ts">
  import { apiFetch, connectRoomSocket } from "./lib/api";
  interface Message { id: string; body: string }
  let { conversationId }: { conversationId: string } = $props();
  let messages = $state<Message[]>([]), loading = $state(false);

  $effect(() => {
    if (!conversationId) return;
    // 1) AbortController cancels stale fetches whenever conversationId changes
    const ctrl = new AbortController();
    loading = true;
    apiFetch<{ messages: Message[] }>(\`/api/conversations/\${encodeURIComponent(conversationId)}/messages\`, { signal: ctrl.signal })
      .then((d) => { messages = d.messages; })
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) loading = false; });

    // 2) Open live WebSocket stream and push incoming room frames into reactive $state
    const disconnect = connectRoomSocket(conversationId, (e) => {
      if (e.type === "message") messages.push(e.payload as Message);
    });
    // 3) Teardown aborts in-flight HTTP and closes the old room socket cleanly
    return () => { ctrl.abort(); disconnect(); };
  });
</script>
<main aria-live="polite">{#if loading}<p>Loading thread...</p>{:else}{#each messages as m (m.id)}<p>{m.body}</p>{/each}{/if}</main>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/App.tsx",
              code: `// SolidJS 2: createEffect tracks conversationId() and runs onCleanup on every room switch
import { createEffect, createSignal, onCleanup } from "solid-js";
import { apiFetch, connectRoomSocket } from "./lib/api";
interface Message { id: string; body: string }

export function createConversationMessages(conversationId: () => string) {
  const [messages, setMessages] = createSignal<Message[]>([]);
  const [loading, setLoading] = createSignal(false);

  createEffect(() => {
    const id = conversationId(); // Reading the getter subscribes this effect to room switches
    if (!id) return;
    // 1) Cancel stale fetches with AbortController so older rooms never overwrite newer state
    const ctrl = new AbortController();
    setLoading(true);
    apiFetch<{ messages: Message[] }>(\`/api/conversations/\${encodeURIComponent(id)}/messages\`, { signal: ctrl.signal })
      .then((d) => setMessages(d.messages))
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });

    // 2) Subscribe to Durable Object room events and tear both down in onCleanup()
    const disconnect = connectRoomSocket(id, (e) => {
      if (e.type === "message") setMessages((p) => [...p, e.payload as Message]);
    });
    onCleanup(() => { ctrl.abort(); disconnect(); });
  });

  return { messages, loading };
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/App.vue",
              code: `<!-- Vue 3.6: watch() receives onCleanup to abort stale requests & close old sockets -->
<script setup lang="ts">
import { ref, watch } from "vue";
import { apiFetch, connectRoomSocket } from "./lib/api";
interface Message { id: string; body: string }
const props = defineProps<{ conversationId: string }>();
const messages = ref<Message[]>([]), loading = ref(false);

// Watch conversationId immediately on mount and re-run on every room switch
watch(() => props.conversationId, (id, _prev, onCleanup) => {
  if (!id) return;
  // 1) Abort previous fetch if the user clicks another conversation mid-request
  const ctrl = new AbortController();
  loading.value = true;
  apiFetch<{ messages: Message[] }>(\`/api/conversations/\${encodeURIComponent(id)}/messages\`, { signal: ctrl.signal })
    .then((d) => { messages.value = d.messages; })
    .catch(() => {})
    .finally(() => { if (!ctrl.signal.aborted) loading.value = false; });

  // 2) Open WebSocket room and register cleanup so sockets never leak across switches
  const disconnect = connectRoomSocket(id, (e) => {
    if (e.type === "message") messages.value.push(e.payload as Message);
  });
  onCleanup(() => { ctrl.abort(); disconnect(); });
}, { immediate: true });
</script>
<template><main aria-live="polite"><p v-if="loading">Loading...</p><p v-for="m in messages" :key="m.id">{{ m.body }}</p></main></template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/app.component.ts",
              note: "Uses stable `httpResource()` (auto-cancels stale HTTP calls) plus `effect(onCleanup)` for WebSocket teardown.",
              code: `// Angular 22: httpResource auto-cancels in-flight fetches; effect(onCleanup) manages WebSocket lifecycle
import { httpResource } from "@angular/common/http";
import { Component, effect, input, linkedSignal } from "@angular/core";
import { connectRoomSocket } from "./lib/api";
interface Message { id: string; body: string }

@Component({
  selector: "app-relay-shell",
  // aria-live="polite" announces incoming chat messages to assistive tech without interrupting speech
  template: \`<main aria-live="polite">
    @if (history.isLoading()) { <p>Loading thread...</p> }
    @else { @for (m of messages(); track m.id) { <p>{{ m.body }}</p> } }
  </main>\`,
})
export class RelayShellComponent {
  conversationId = input.required<string>();
  // 1) httpResource fetches thread history and aborts stale requests automatically on room switch
  history = httpResource<{ messages: Message[] }>(() => \`/api/conversations/\${encodeURIComponent(this.conversationId())}/messages\`);
  // 2) linkedSignal initializes from fetched history while allowing live WebSocket appends
  messages = linkedSignal<Message[]>(() => this.history.value()?.messages ?? []);

  constructor() {
    // 3) Reconnect Durable Object WebSocket whenever conversationId() changes; close old socket in onCleanup
    effect((onCleanup) => {
      const disconnect = connectRoomSocket(this.conversationId(), (e) => {
        if (e.type === "message") this.messages.update((p) => [...p, e.payload as Message]);
      });
      onCleanup(() => disconnect());
    });
  }
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/app.rs", note: "Root GPUI `Render` shell coordinating rooms, background `reqwest` fetches, and child entities.", code: gpuiAppRaw.trim() },
          },
        },
      ],
      quiz: [
        quiz("Why pass an `AbortController.signal` into `fetch()` when loading messages for a selected chat room?", ["To encrypt the JSON response body", "To cancel stale requests if the user switches rooms quickly so an older response cannot overwrite the newer room", "Because browsers disallow `fetch()` without a signal", "To disable WebSockets"], 1, "Aborting the previous fetch in cleanup eliminates out-of-order network race conditions and avoids memory leaks.", { frontend: WEB_FRONTENDS }),
        quiz("Why does `RelayApp` pass a `WeakEntity` (`this.update(&mut cx, ...)`) into `cx.spawn` when fetching rooms on a background thread?", ["So the compiler skips type-checking the response", "So if the user closes the window before the HTTP request finishes, updating the entity becomes a safe no-op instead of crashing", "Because `reqwest` cannot parse JSON without weak pointers", "To disable TLS certificate verification"], 1, "`WeakEntity::update` safely checks whether the view entity is still alive on the UI thread before mutating state and calling `cx.notify()`.", { frontend: ["gpui"] }),
        quiz("Why should dropped WebSocket rooms reconnect with **capped exponential backoff** (`500ms → 1s → 2s → ...`, capped at `10s`) instead of an immediate tight retry loop?", ["Tight retry loops hammer a restarting server with thousands of simultaneous reconnect storms from every client", "WebSockets only allow one reconnect per day", "Exponential backoff increases audio bitrate", "Browsers reject delays under 10 seconds"], 0, "Spreading retries out with capped backoff lets servers recover gracefully while reconnecting users automatically."),
        quiz("Why must Relay's API client attach its session cookie (`credentials: 'include'` in browsers or a shared `CookieStore` jar in Rust) on every `/api/*` request?", ["To bypass HTTPS encryption", "Because Relay stores sessions in `HttpOnly` cookies, so authenticated routes like `/api/conversations` return `401` unless the cookie is forwarded", "To disable JSON serialization", "So the server skips Zod validation"], 1, "Forwarding the `HttpOnly` `relay_session` cookie lets `resolveSessionUser()` authenticate each stateless API request."),
      ],
    },
    {
      id: "l-5-5", slug: "frontend-local-dev", moduleId: "mod-05", number: "5.5",
      title: "Running the Frontend Locally with Dev Proxy & HMR",
      subtitle: "Configure your local dev server with HMR, proxy `/api` and WebSockets to Wrangler on `:8787`, and handle public client env vars safely.",
      durationMinutes: 10, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"], stackDimensions: ["frontend"],
      when: { frontend: WEB_FRONTENDS },
      walkthrough: {
        previousRecap: "In Lesson 5.4 we wired Relay's frontend to the backend API and Durable Object WebSockets.",
        buildGoal: "Configure `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`, and `frontend/src/main.tsx` for local HMR development with zero CORS friction.",
        milestoneAfter: "Relay's frontend and backend run side-by-side locally with instant HMR and same-origin cookies (production deployment is covered in Module 9).",
        createdFiles: [
          file("frontend/package.json", "Frontend dependencies, Tailwind CSS v4, and dev/build scripts."),
          file("frontend/tsconfig.json", "Browser client TypeScript configuration for relay/frontend."),
          file("frontend/vite.config.ts", "Dev server config proxying /api and /auth (including WebSockets) to localhost:8787."),
          file("frontend/index.html", "SPA HTML shell mounting the frontend bundle into #root."),
          file("frontend/src/main.tsx", "Frontend JavaScript entrypoint mounting the root component and importing styles."),
        ],
      },
      sections: [
        prose("vite-dev-proxy", "Running Locally: Vite HMR, Dev Proxying & `VITE_*` Env Vars", [
          "Run Wrangler in Terminal 1 (`:8787`) and **Vite** in Terminal 2 (`:5173`) for instant **HMR (Hot Module Replacement)**—swapping edited code straight into your running browser tab without a full reload or losing form state.",
          "Because `:5173` and `:8787` are different browser origins, calling `:8787` directly triggers **CORS (Cross-Origin Resource Sharing)** restrictions. Configuring a **dev proxy** (`server.proxy` in `frontend/vite.config.ts`) forwards `/api` (with `ws: true`) and `/auth` through `:5173` to `:8787` so cookies stay same-origin locally. **Security rule**: Vite embeds `import.meta.env.VITE_*` into public browser JS—use it strictly for public config like `VITE_API_BASE_URL`, **never** secrets.",
        ], undefined, { frontend: ["react", "svelte", "solid", "vue"] }),
        prose("angular-dev-proxy", "Running Locally: Angular CLI Dev Server & `proxy.conf.json`", [
          "Run Wrangler in Terminal 1 (`:8787`) and **`ng serve --proxy-config proxy.conf.json`** in Terminal 2 (`:4200`) for instant **HMR (Hot Module Replacement)**. A **dev proxy** forwards `/api` (with `\"ws\": true`) and `/auth` through `:4200` to `:8787` so Relay's `HttpOnly` session cookies stay same-origin locally with zero **CORS (Cross-Origin Resource Sharing)** friction.",
          "**Security rule**: Anything bundled into Angular environment files ships to every user's browser—keep OAuth client secrets strictly on the backend Worker.",
        ], undefined, { frontend: ["angular"] }),
        {
          type: "adaptiveCode", title: "Step 1: Configure Local Dev Server Proxying to :8787",
          description: "Forwards `/api`, WebSockets, and `/auth` cleanly to Wrangler on `localhost:8787`.",
          dimension: "frontend",
          variants: {
            react: { label: "React 19", language: "typescript", filename: "frontend/vite.config.ts", code: viteConfigRaw.trim() },
            svelte: {
              label: "Svelte 5", language: "typescript", filename: "frontend/vite.config.ts",
              code: `// Vite + Svelte 5 + Tailwind v4 dev proxy keeping /api and WebSockets same-origin locally
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [svelte(), tailwindcss()], // Enables Svelte 5 HMR + native Tailwind CSS v4
  server: {
    port: 5173,
    // Proxy /api (with ws: true for Durable Objects) and /auth to Wrangler on :8787
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true, ws: true },
      "/auth": { target: "http://localhost:8787", changeOrigin: true },
    },
  },
});`,
            },
            solid: {
              label: "SolidJS 2", language: "typescript", filename: "frontend/vite.config.ts",
              code: `// Vite + SolidJS 2 + Tailwind v4 dev proxy keeping /api and WebSockets same-origin locally
import { defineConfig } from "vite";
import solidPlugin from "vite-plugin-solid";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [solidPlugin(), tailwindcss()], // Compiles Solid JSX signals + native Tailwind CSS v4
  server: {
    port: 5173,
    // Proxy /api (including WebSocket upgrades) and /auth to Wrangler on :8787
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true, ws: true },
      "/auth": { target: "http://localhost:8787", changeOrigin: true },
    },
  },
});`,
            },
            vue: {
              label: "Vue 3.6", language: "typescript", filename: "frontend/vite.config.ts",
              code: `// Vite + Vue 3.6 + Tailwind v4 dev proxy keeping /api and WebSockets same-origin locally
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [vue(), tailwindcss()], // Compiles Vue SFCs (including Vapor Mode) + Tailwind CSS v4
  server: {
    port: 5173,
    // Keep HttpOnly session cookies same-origin locally by proxying /api & /auth to :8787
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true, ws: true },
      "/auth": { target: "http://localhost:8787", changeOrigin: true },
    },
  },
});`,
            },
            angular: {
              label: "Angular 22", language: "json", filename: "frontend/proxy.conf.json",
              note: "Start Angular 22 locally with `ng serve --proxy-config proxy.conf.json`.",
              code: `{
  // Forward /api (with ws: true for Durable Object WebSockets) to local Wrangler on :8787
  "/api": { "target": "http://localhost:8787", "secure": false, "changeOrigin": true, "ws": true },
  // Forward OAuth/passkey auth routes on the same origin so HttpOnly cookies work without CORS
  "/auth": { "target": "http://localhost:8787", "secure": false, "changeOrigin": true }
}`,
            },
            gpui: {
              label: "GPUI (Rust)", language: "bash", filename: "gpui/.env.example",
              code: `# Native GPUI connects directly to your local Wrangler server without a browser dev proxy
RELAY_API_URL=http://localhost:8787`,
            },
          },
        },
        steps("Run Relay Frontend & Backend Together Locally", [
          { title: "Terminal 1: Start Relay Backend on :8787", detail: "Boot Wrangler Miniflare with your local D1 database.", command: "cd relay/backend && npm install && npm run db:migrate:local && npm run dev" },
          { title: "Terminal 2: Start Frontend Dev Server", detail: "Launch the local HMR dev server with `/api` + WebSocket proxying.", command: "cd relay/frontend && npm install && npm run dev" },
          { title: "Verify Type Safety Locally", detail: "Typecheck `frontend/src/` while iterating (production bundling & deploy live in Module 9).", command: "cd relay/frontend && npm run typecheck" },
        ], { shell: ["bash"] }),
        steps("Run Relay Frontend & Backend Together Locally (PowerShell)", [
          { title: "Terminal 1: Start Relay Backend on :8787", detail: "Boot Wrangler Miniflare with your local D1 database.", command: "Set-Location relay/backend; npm install; npm run db:migrate:local; npm run dev" },
          { title: "Terminal 2: Start Frontend Dev Server", detail: "Launch the local HMR dev server with `/api` + WebSocket proxying.", command: "Set-Location relay/frontend; npm install; npm run dev" },
          { title: "Verify Type Safety Locally", detail: "Typecheck `frontend/src/` while iterating (production bundling & deploy live in Module 9).", command: "Set-Location relay/frontend; npm run typecheck" },
        ], { shell: ["powershell"] }),
      ],
      quiz: [
        quiz("Why should you NEVER place `GITHUB_CLIENT_SECRET` inside a client-side environment variable?", ["Build tools refuse to compile uppercase names", "Frontend build tools embed public client env values verbatim into browser JavaScript where anyone can read them", "GitHub rejects browser HTTP headers", "Cookies stop working when client env variables exist"], 1, "Any value embedded in the frontend bundle ships to every user's browser. Secrets must remain strictly on the backend."),
        quiz("What developer-experience improvement does **HMR (Hot Module Replacement)** provide during local frontend development?", ["It automatically deploys changes to Cloudflare on every keystroke", "It swaps edited modules into your running browser tab instantly without a full page reload or losing in-memory UI state", "It compiles Rust crates inside the browser", "It disables TypeScript typechecking"], 1, "HMR keeps your current room, form inputs, and scroll position intact while applying code and CSS updates in milliseconds."),
        quiz("Why does Relay configure a local dev proxy forwarding `/api` (with `ws: true`) and `/auth` to `http://localhost:8787`?", ["Because local browsers forbid `localhost`", "It keeps frontend and API requests on the same local origin so `HttpOnly` session cookies and WebSockets work cleanly with zero CORS setup", "It replaces SQLite with IndexedDB", "It disables HTTPS in production"], 1, "Proxying through the dev server mirrors Relay's single-origin production setup locally without cross-origin cookie friction."),
      ],
    },
    {
      id: "l-5-6", slug: "gpui-rust-client", moduleId: "mod-05", number: "5.6",
      title: "Native Desktop Runner: GPUI (Rust) Crate & Window Setup",
      subtitle: "Configure `gpui/Cargo.toml`, launch the native GPUI `Application` window, and connect over HTTPS + `wss://` to local or deployed Relay.",
      durationMinutes: 18, difficulty: "Advanced",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["frontend"],
      when: { frontend: ["gpui"] },
      walkthrough: {
        previousRecap: "In Lessons 5.1–5.4 we built Relay's GPUI components, HTTPS/WebSocket client (`gpui/src/api.rs`), and root app view (`gpui/src/app.rs`).",
        buildGoal: "Configure the standalone `gpui/` Rust crate (`Cargo.toml`, `.env.example`, `src/theme.rs`, `src/main.rs`) and launch the native 120fps desktop window against local or deployed Relay.",
        milestoneAfter: "You have a runnable native 120fps GPUI Rust desktop client that authenticates, loads rooms, sends messages, edits profiles, views stats, and joins Durable Object WebSockets.",
        createdFiles: [
          file("gpui/Cargo.toml", "Rust 2024 crate manifest declaring gpui, reqwest, tokio-tungstenite, serde, and dotenvy."),
          file("gpui/.env.example", "Documents RELAY_API_URL pointing to localhost:8787 or your deployed workers.dev origin."),
          file("gpui/src/theme.rs", "Celestial nebula & starlight RGB palette constants for GPUI views."),
          file("gpui/src/main.rs", "Desktop entrypoint launching Application::new().run() and opening the Relay window."),
        ],
        modifiedFiles: [
          file("gpui/src/api.rs", "Connects reqwest cookie jar & tokio-tungstenite to RELAY_API_URL."),
          file("gpui/src/app.rs", "Mounts RelayApp inside the root GPUI Window."),
        ],
      },
      sections: [
        prose("gpui-architecture", "Packaging & Launching the Native GPUI (Rust) Desktop Client", [
          "Because Relay exposes clean JSON REST endpoints (`/api/*`) and standard WebSockets (`/api/ws/:roomId`), the exact same Cloudflare Worker serves our **native 120fps Rust desktop client** built with **GPUI (`https://gpui.rs/`)**—with zero browser engine or Electron overhead.",
          "In Rust, libraries and apps are packaged as **crates** declared in `Cargo.toml`. Three crates power the network bridge over encrypted **TLS (`https://` / `wss://`)**: **`reqwest`** (`rustls` + `cookie_store`) retains Relay's `HttpOnly` `relay_session` cookie across HTTPS calls; **`tokio-tungstenite`** streams `wss://<worker>.workers.dev/api/ws/:roomId` rooms; and **`dotenvy`** reads `RELAY_API_URL` from `gpui/.env` at startup.",
        ]),
        codeBlock("Step 1: Configure the GPUI Crate in gpui/Cargo.toml", "gpui/Cargo.toml", "toml", gpuiCargoRaw.trim()),
        codeBlock("Step 2: Launch the Native GPUI Window in gpui/src/main.rs", "gpui/src/main.rs", "rust", gpuiMainRaw.trim()),
        steps("Run the GPUI Client Against Local or Deployed Relay", [
          { title: "Install Rust Stable Toolchain", detail: "GPUI uses Rust Edition 2024—verify `rustc --version` is up to date.", command: "rustup update stable" },
          { title: "Connect to Local Wrangler (:8787)", detail: "Run the native window against `relay/backend` locally.", command: "cd relay/gpui && RELAY_API_URL=http://localhost:8787 cargo run" },
          { title: "Connect to Deployed Cloudflare Workers", detail: "Set `RELAY_API_URL` in `.env` to your `workers.dev` origin and build release.", command: "cd relay/gpui && cp .env.example .env && cargo run --release" },
        ], { shell: ["bash"] }),
        steps("Run the GPUI Client Against Local or Deployed Relay (PowerShell)", [
          { title: "Install Rust Stable Toolchain", detail: "GPUI uses Rust Edition 2024—verify `rustc --version` is up to date.", command: "rustup update stable" },
          { title: "Connect to Local Wrangler (:8787)", detail: "Set `$env:RELAY_API_URL` and launch the native window against local `relay/backend`.", command: "Set-Location relay/gpui; $env:RELAY_API_URL = \"http://localhost:8787\"; cargo run" },
          { title: "Connect to Deployed Cloudflare Workers", detail: "Copy `.env.example` to `.env`, set `RELAY_API_URL` to your `workers.dev` origin, and build release.", command: "Set-Location relay/gpui; Copy-Item .env.example .env; cargo run --release" },
        ], { shell: ["powershell"] }),
      ],
      quiz: [
        quiz("Why does the GPUI Relay client run `reqwest` calls inside `cx.background_executor()` instead of `Render::render()`?", ["Rust forbids HTTP libraries inside traits", "Keeping network I/O off the UI thread preserves smooth 120fps GPU rendering, updating the view safely via `this.update` and `cx.notify()`", "Cloudflare Workers block requests from UI threads", "Cookies only work on background threads"], 1, "`Render::render()` synchronously emits GPU primitives for the current frame; async work runs on the background executor and redraws via `cx.notify()`."),
        quiz("Which pair of Rust crates in `gpui/Cargo.toml` handles Relay's cookie-authenticated REST calls and live `wss://` Durable Object rooms?", ["`serde` and `dotenvy`", "`reqwest` (with `cookies` + `rustls`) and `tokio-tungstenite`", "`gpui` and `std::fs`", "`vitest` and `wrangler`"], 1, "`reqwest` persists the `HttpOnly` `relay_session` cookie across REST requests while `tokio-tungstenite` streams real-time WebSocket room frames."),
        quiz("How does reading `RELAY_API_URL` from `gpui/.env` via `dotenvy` streamline switching between local Wrangler and deployed Cloudflare Workers?", ["It lets the exact same compiled binary target `http://localhost:8787` or `https://<worker>.workers.dev` without editing source code or recompiling", "It embeds your SQLite database file inside the binary", "It converts Rust into JavaScript", "It disables TLS verification"], 0, "Externalizing the API origin into environment config keeps dev and production workflows clean and reproducible."),
      ],
    },
  ],
};
