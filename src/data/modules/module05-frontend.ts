import type { CurriculumModule } from "../types";

export const module05: CurriculumModule = {
  id: "mod-05",
  number: 5,
  title: "Modern Frontend: React, Svelte, Solid, Vue & Angular",
  shortTitle: "Frontend UI",
  description:
    "Build Relay's interactive UI—optimistic threads, accessible profile forms, stats charts, typed API/WebSocket state management, Vite local dev proxying, and frontend deployment—across React 19, Svelte 5, SolidJS 2, Vue 3.6, and Angular 22.",
  accent: "indigo",
  icon: "LayoutTemplate",
  lessons: [
    {
      id: "l-5-1",
      slug: "contemporary-reactivity-patterns",
      moduleId: "mod-05",
      number: "5.1",
      title: "Contemporary Component Patterns & Reactivity",
      subtitle:
        "Build Relay's optimistic message thread while comparing VDOM reconciliation (React 19) against fine-grained signals (Svelte 5, SolidJS 2, Vue 3.6, Angular 22).",
      durationMinutes: 18,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: ["frontend"],
      embeddedLab: "framework-comparator",
      walkthrough: {
        previousRecap:
          "In Modules 2–4 we built Relay's backend in `backend/` (database, REST API, WebSocket rooms, and OAuth/Passkey auth)—now we start building the frontend in `frontend/`.",
        buildGoal:
          "Create `frontend/src/components/ThreadHeader.{uiExt}` implementing Relay's chat thread list and optimistic message send with automatic rollback on network failure.",
        milestoneAfter:
          "Sending a message in Relay renders immediately at 0ms latency while syncing in the background with `/api/conversations/:id/messages`.",
        createdFiles: [
          { path: "frontend/src/components/ThreadHeader.{uiExt}", note: "Chat message list, syncing indicator, and optimistic message composer." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "reactivity-models",
          heading: "Components, Unidirectional Data Flow, VDOM vs. Signals & Optimistic UI",
          paragraphs: [
            "Modern frontend apps break the UI into reusable **components** arranged in a tree. Data flows *downward* via **props** (`initialMessages`, `sendToApi`) while user events flow *upward* through callbacks—called **unidirectional data flow**. Keeping state owned by the lowest common ancestor avoids duplicated, out-of-sync copies of the same chat thread.",
            "Every contemporary frontend framework models UI as a deterministic function of reactive state, yet they update the browser DOM in two distinct ways. **React 19** re-executes your component function, builds a lightweight **Virtual DOM (Fiber)** tree, and lets the React Compiler skip unchanged subtrees before patching the real DOM—pairing with Actions, `useOptimistic`, `<Activity>`, and `<ViewTransition>`.",
            "By contrast, **fine-grained signal frameworks**—**Svelte 5** (Runes `$state`/`$derived`), **SolidJS 2** (async-aware `createSignal`/`createMemo`), **Vue 3.6** (Alien Signals core + opt-in **Vapor Mode**), and **Angular 22** (zoneless default `OnPush`, `signal()`, `linkedSignal()`, and stable Signal Forms)—wire each signal straight to the specific DOM text node or attribute that reads it, updating the DOM without diffing whole trees.",
            "**Optimistic UI** means appending the user's message to the thread *before* the HTTP `POST` finishes (styled slightly translucent while pending), then swapping in the server's saved record—or rolling back cleanly if the network fails. Always key list items with a stable database `id` (never the array index) so animations and input focus survive insertions.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Build Relay's Optimistic Message Thread & Composer",
          description:
            "Every framework example below is commented line-by-line so you can follow along even if you've never written that framework before.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "frontend/src/components/ThreadHeader.tsx",
              note: "React 19 Compiler auto-memoizes renders; pair with `<ViewTransition>` and `<Activity>` for animated thread switches and preserved scroll state.",
              code: `// React 19 hooks: useState stores confirmed messages, useOptimistic layers pending ones on top
import { useOptimistic, useState, useTransition } from "react";

interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader({ initialMessages, sendToApi }: {
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}) {
  // Confirmed messages returned by the Relay backend
  const [messages, setMessages] = useState(initialMessages);
  // Controlled text box state for the draft message
  const [draft, setDraft] = useState("");
  // useTransition tracks whether an async UI update is currently in flight
  const [isPending, startTransition] = useTransition();

  // useOptimistic returns a temporary list that auto-reverts to \`messages\` when the transition ends
  const [optimisticMsgs, addOptimistic] = useOptimistic(
    messages,
    (current, newBody: string) => [
      ...current,
      { id: \`tmp-\${Date.now()}\`, body: newBody, pending: true },
    ]
  );

  function handleSend() {
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft(""); // Clear input immediately for snappy UX

    // Wrapping async work in startTransition activates isPending + optimistic rollback on error
    startTransition(async () => {
      addOptimistic(text);                    // 1) Show pending bubble immediately (0ms)
      const saved = await sendToApi(text);    // 2) POST to /api/conversations/:id/messages
      setMessages((prev) => [...prev, saved]); // 3) Commit confirmed DB record
    });
  }

  return (
    <section>
      <header>{optimisticMsgs.length} messages {isPending && "(syncing...)"}</header>
      <ul>
        {/* Always pass a stable \`key\` so React reconciles list items without flickering */}
        {optimisticMsgs.map((m) => (
          <li key={m.id} className={m.pending ? "opacity-60" : ""}>{m.body}</li>
        ))}
      </ul>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} />
      <button onClick={handleSend}>Send</button>
    </section>
  );
}`,
            },
            svelte: {
              label: "Svelte 5 (Runes)",
              language: "svelte",
              filename: "frontend/src/components/ThreadHeader.svelte",
              note: "Svelte 5 compiles components into plain JS functions powered by explicit Runes (`$props`, `$state`, `$derived`).",
              code: `<!-- Svelte Single-File Component: <script> holds TS logic, markup below renders DOM -->
<script lang="ts">
  interface Message { id: string; body: string; pending?: boolean }

  // $props() rune declares component inputs passed from the parent
  let { initialMessages = [], sendToApi }: {
    initialMessages: Message[];
    sendToApi: (body: string) => Promise<Message>;
  } = $props();

  // $state() rune creates fine-grained reactive state (even array.push() triggers updates!)
  let messages = $state<Message[]>(initialMessages);
  let draft = $state("");

  // $derived() rune recomputes automatically whenever \`messages\` changes
  let pendingCount = $derived(messages.filter((m) => m.pending).length);

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    draft = "";
    const tempId = \`tmp-\${Date.now()}\`;

    // 1) Optimistically push a pending bubble straight into the reactive array
    messages.push({ id: tempId, body: text, pending: true });

    try {
      // 2) Replace the temporary bubble with the saved row from SQLite
      const saved = await sendToApi(text);
      const idx = messages.findIndex((m) => m.id === tempId);
      if (idx !== -1) messages[idx] = saved;
    } catch {
      // 3) Roll back if the request fails
      messages = messages.filter((m) => m.id !== tempId);
    }
  }
</script>

<section>
  <header>{messages.length} messages {#if pendingCount > 0}(syncing...){/if}</header>
  <ul>
    <!-- (msg.id) keys each item so Svelte moves/updates only changed DOM nodes -->
    {#each messages as msg (msg.id)}
      <li class:opacity-60={msg.pending}>{msg.body}</li>
    {/each}
  </ul>
  <!-- bind:value wires two-way input binding directly to the \`draft\` rune -->
  <input bind:value={draft} />
  <button onclick={handleSend}>Send</button>
</section>`,
            },
            solid: {
              label: "SolidJS 2",
              language: "tsx",
              filename: "frontend/src/components/ThreadHeader.tsx",
              note: "SolidJS 2 brings async-aware reactivity to `createMemo`, draft-first stores, and optimistic actions with built-in rollback.",
              code: `// SolidJS components run ONCE; reactive values are getter functions like messages()
import { createSignal, createMemo, For, Show } from "solid-js";

interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader(props: {
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}) {
  // createSignal returns a [getter, setter] tuple—call messages() to read reactively
  const [messages, setMessages] = createSignal<Message[]>(props.initialMessages);
  const [draft, setDraft] = createSignal("");

  // createMemo caches derived state and only notifies subscribers when the boolean flips
  const isSyncing = createMemo(() => messages().some((m) => m.pending));

  async function handleSend() {
    const text = draft().trim();
    if (!text) return;
    setDraft("");
    const tempId = \`tmp-\${Date.now()}\`;

    // 1) Optimistically append a pending message using an immutable array update
    setMessages((prev) => [...prev, { id: tempId, body: text, pending: true }]);

    try {
      // 2) Swap temporary bubble with confirmed server record
      const saved = await props.sendToApi(text);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
      // 3) Roll back optimistic bubble on network failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
  }

  return (
    <section>
      <header>
        {/* Reading messages().length inside JSX wires a direct text-node subscription */}
        {messages().length} messages
        <Show when={isSyncing()}> (syncing...)</Show>
      </header>
      <ul>
        {/* <For> maps each item once by reference—no Virtual DOM diffing */}
        <For each={messages()}>
          {(m) => <li class={m.pending ? "opacity-60" : ""}>{m.body}</li>}
        </For>
      </ul>
      <input value={draft()} onInput={(e) => setDraft(e.currentTarget.value)} />
      <button onClick={handleSend}>Send</button>
    </section>
  );
}`,
            },
            vue: {
              label: "Vue 3.6",
              language: "html",
              filename: "frontend/src/components/ThreadHeader.vue",
              note: "Vue 3.6 introduces an Alien Signals-inspired reactivity core and opt-in Vapor Mode (`<script setup vapor lang=\"ts\">`) that skips the Virtual DOM.",
              code: `<!-- Vue Single-File Component: add \`vapor\` attribute to opt into non-VDOM compilation -->
<script setup lang="ts">
import { computed, ref } from "vue";

interface Message { id: string; body: string; pending?: boolean }
// defineProps declares strongly typed component inputs at compile time
const props = defineProps<{
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}>();

// ref() wraps state in a reactive box (access via .value in TS; auto-unwrapped in <template>)
const messages = ref<Message[]>([...props.initialMessages]);
const draft = ref("");

// computed() derives cached reactive values powered by Vue 3.6's Alien Signals engine
const isSyncing = computed(() => messages.value.some((m) => m.pending));

async function handleSend() {
  const text = draft.value.trim();
  if (!text) return;
  draft.value = "";
  const tempId = \`tmp-\${Date.now()}\`;

  // 1) Push pending item (Vue's Proxy intercepts .push() automatically)
  messages.value.push({ id: tempId, body: text, pending: true });

  try {
    // 2) Replace pending entry once the backend confirms the insert
    const saved = await props.sendToApi(text);
    const idx = messages.value.findIndex((m) => m.id === tempId);
    if (idx !== -1) messages.value[idx] = saved;
  } catch {
    // 3) Remove pending item on failure
    messages.value = messages.value.filter((m) => m.id !== tempId);
  }
}
</script>

<template>
  <section>
    <!-- Inside <template>, Vue unwraps refs automatically (no .value needed) -->
    <header>{{ messages.length }} messages <span v-if="isSyncing">(syncing...)</span></header>
    <ul>
      <li v-for="m in messages" :key="m.id" :class="{ 'opacity-60': m.pending }">
        {{ m.body }}
      </li>
    </ul>
    <!-- v-model handles two-way text input sync; @click binds the click handler -->
    <input v-model="draft" />
    <button @click="handleSend">Send</button>
  </section>
</template>`,
            },
            angular: {
              label: "Angular 22",
              language: "typescript",
              filename: "frontend/src/components/thread-header.component.ts",
              note: "Angular 22 is standalone and OnPush by default, zoneless-ready, and ships stable Signal Forms (`@angular/forms/signals`) and `linkedSignal`.",
              code: `// Angular 22 primitives: input() for props, linkedSignal() for resettable local state, computed() for derived values
import { Component, computed, input, linkedSignal, signal } from "@angular/core";
// Stable Angular 22 Signal Forms replace legacy NgModule form wrappers
import { form, FormField } from "@angular/forms/signals";

interface Message { id: string; body: string; pending?: boolean }

@Component({
  selector: "app-thread-header",
  // Standalone components + OnPush change detection are the defaults in Angular 22
  imports: [FormField],
  template: \`
    <section>
      <header>
        <!-- Call signals like functions () in templates to subscribe this view directly -->
        {{ messages().length }} messages
        @if (isSyncing()) { <span>(syncing...)</span> }
      </header>
      <ul>
        <!-- Built-in @for control flow requires \`track\` for optimal DOM reuse -->
        @for (m of messages(); track m.id) {
          <li [class.opacity-60]="m.pending">{{ m.body }}</li>
        }
      </ul>
      <form (submit)="$event.preventDefault(); handleSend()">
        <!-- [formField] binds the native <input> directly to the signal form field -->
        <input [formField]="composer.draft" placeholder="Write a message..." />
        <button type="submit">Send</button>
      </form>
    </section>
  \`,
})
export class ThreadHeaderComponent {
  // Signal inputs passed from the parent component
  initialMessages = input<Message[]>([]);
  sendToApi = input.required<(body: string) => Promise<Message>>();

  // linkedSignal stays synced when initialMessages() switches rooms, while still allowing local .update()
  messages = linkedSignal<Message[]>(() => [...this.initialMessages()]);
  composerModel = signal({ draft: "" });
  composer = form(this.composerModel);
  isSyncing = computed(() => this.messages().some((m) => m.pending));

  async handleSend() {
    const text = this.composerModel().draft.trim();
    if (!text) return;
    this.composerModel.set({ draft: "" });
    const tempId = \`tmp-\${Date.now()}\`;

    // 1) Optimistically append a pending bubble
    this.messages.update((prev) => [...prev, { id: tempId, body: text, pending: true }]);

    try {
      // 2) Commit confirmed server message (calling input.required() returns the callback fn)
      const saved = await this.sendToApi()(text);
      this.messages.update((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
      // 3) Roll back if the API call fails
      this.messages.update((prev) => prev.filter((m) => m.id !== tempId));
    }
  }
}`,
            },
          },
        },
      ],
      quiz: [
        {
          question:
            "What UX benefit does React's `useOptimistic` (or optimistic signal updates in Svelte 5, SolidJS 2, Vue 3.6, and Angular 22) provide in a messaging app?",
          options: [
            "It permanently skips writing messages to SQLite",
            "Messages appear instantly while the network request completes, rolling back automatically on error",
            "It compresses audio attachments by 90%",
            "It removes the need for HTTPS",
          ],
          correctIndex: 1,
          explanation:
            "Optimistic updates make chat feel instantaneous even on slow cellular connections while keeping the server as the final source of truth.",
        },
      ],
    },
    {
      id: "l-5-2",
      slug: "profiles-dms-groups-ui",
      moduleId: "mod-05",
      number: "5.2",
      title: "Building Profiles, DMs & 3+ Person Group Chats",
      subtitle:
        "Build Relay's validated profile editor using controlled forms, two-way bindings, and Angular 22 Signal Forms.",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats"],
      stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap:
          "In Lesson 5.1 we built Relay's optimistic message thread component (`ThreadHeader`).",
        buildGoal:
          "Create `frontend/src/components/ProfileEditor.{uiExt}` with inline validation, saving state, accessible labels, and submission wired to Relay's `PATCH /api/profile` upsert endpoint.",
        milestoneAfter:
          "Users can edit their display name, status, and bio with instant validation feedback that updates every message bubble.",
        createdFiles: [
          { path: "frontend/src/components/ProfileEditor.{uiExt}", note: "Validated user profile editor form synced to PATCH /api/profile." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "profile-sync",
          heading: "Controlled Forms, Accessible Inputs, Lifting State & Signal Forms",
          paragraphs: [
            "Every profile form solves four problems: (1) hydrate initial values from `/api/me`, (2) keep input fields synchronized with component state (**controlled inputs** in React/Solid, `bind:value` in Svelte, `v-model` in Vue, or **`[formField]` Signal Forms** in Angular 22), (3) disable submit and show inline hints while invalid or saving, and (4) still rely on backend Zod 4 validation as the final security barrier.",
            "For **accessibility (a11y)**, always connect every input to a visible `<label htmlFor='...'>` (never rely solely on `placeholder` text, which vanishes as soon as the user starts typing), mark invalid fields with `aria-invalid`, and announce save confirmations using `role='status'` so screen readers know the update succeeded. When the parent `App` component owns the shared user/conversation list, saving a profile updates every DM sidebar item and group message header automatically.",
          ],
        },
        {
          type: "callout",
          variant: "tip",
          title: "What Changed in Angular 22 (June 2026 Release)",
          collapsible: true,
          body: "Angular 22 marks a major architectural milestone: **Signal Forms** (`@angular/forms/signals`) and async primitives (`resource()` / `httpResource()`) are now stable, **`OnPush` is the default** change detection strategy (the legacy check-always mode is renamed `ChangeDetectionStrategy.Eager`), components are standalone without declaring `standalone: true`, `HttpClient` defaults to native `fetch`, and `@Service()` replaces verbose `@Injectable({ providedIn: 'root' })` decorators.",
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Build Relay's Profile Editor Form",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "frontend/src/components/ProfileEditor.tsx",
              code: `import { useState, type FormEvent } from "react";

export function ProfileEditor({ initial, onSave }: {
  initial: { displayName: string; bio: string; statusText: string };
  onSave: (next: typeof initial) => Promise<void>;
}) {
  // Controlled form state: React owns the current value of every input
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  // Derived boolean recomputed on each render—no extra \`isValid\` state needed
  const valid = form.displayName.trim().length >= 2;

  async function submit(e: FormEvent) {
    e.preventDefault(); // Prevent the browser from performing a full-page reload
    if (!valid) return;
    setSaving(true);
    try {
      await onSave(form); // Calls PATCH /api/profile -> upsertProfile() from Lesson 2.2
    } finally {
      setSaving(false);   // Always re-enable the button even if the network errors
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {/* Spread {...form} creates a new object so React detects the state change */}
      <input
        value={form.displayName}
        onChange={(e) => setForm({ ...form, displayName: e.target.value })}
        placeholder="Display name"
      />
      <input
        value={form.statusText}
        onChange={(e) => setForm({ ...form, statusText: e.target.value })}
        placeholder="Status"
      />
      <textarea
        value={form.bio}
        onChange={(e) => setForm({ ...form, bio: e.target.value })}
        placeholder="Short bio"
      />
      <button disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
    </form>
  );
}`,
            },
            svelte: {
              label: "Svelte 5",
              language: "svelte",
              filename: "frontend/src/components/ProfileEditor.svelte",
              code: `<script lang="ts">
  // Receive initial profile values and async save callback via $props() rune
  let { initial, onSave } = $props<{
    initial: { displayName: string; bio: string; statusText: string };
    onSave: (next: typeof initial) => Promise<void>;
  }>();

  // Deeply reactive object rune: mutating form.displayName updates only bound DOM nodes
  let form = $state({ ...initial });
  let saving = $state(false);
  let valid = $derived(form.displayName.trim().length >= 2);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!valid) return;
    saving = true;
    try {
      // Pass a plain snapshot copy to the API layer
      await onSave({ ...form });
    } finally {
      saving = false;
    }
  }
</script>

<!-- Svelte 5 uses standard DOM event names (onsubmit) instead of on:submit -->
<form onsubmit={submit} class="space-y-3">
  <input bind:value={form.displayName} placeholder="Display name" />
  <input bind:value={form.statusText} placeholder="Status" />
  <textarea bind:value={form.bio} placeholder="Short bio"></textarea>
  <button disabled={saving || !valid}>{saving ? "Saving..." : "Save Profile"}</button>
</form>`,
            },
            solid: {
              label: "SolidJS 2",
              language: "tsx",
              filename: "frontend/src/components/ProfileEditor.tsx",
              code: `import { createSignal } from "solid-js";
// createStore tracks reactivity per object property (editing bio won't touch displayName)
import { createStore } from "solid-js/store";

export function ProfileEditor(props: {
  initial: { displayName: string; bio: string; statusText: string };
  onSave: (next: typeof props.initial) => Promise<void>;
}) {
  const [form, setForm] = createStore({ ...props.initial });
  const [saving, setSaving] = createSignal(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (form.displayName.trim().length < 2) return;
    setSaving(true);
    try {
      await props.onSave({ ...form });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} class="space-y-3">
      {/* Path-based store setter updates only the single changed key */}
      <input value={form.displayName} onInput={(e) => setForm("displayName", e.currentTarget.value)} />
      <input value={form.statusText} onInput={(e) => setForm("statusText", e.currentTarget.value)} />
      <textarea value={form.bio} onInput={(e) => setForm("bio", e.currentTarget.value)} />
      <button disabled={saving()}>{saving() ? "Saving..." : "Save Profile"}</button>
    </form>
  );
}`,
            },
            vue: {
              label: "Vue 3.6",
              language: "html",
              filename: "frontend/src/components/ProfileEditor.vue",
              code: `<script setup lang="ts">
import { computed, reactive, ref } from "vue";

const props = defineProps<{
  initial: { displayName: string; bio: string; statusText: string };
  onSave: (next: { displayName: string; bio: string; statusText: string }) => Promise<void>;
}>();

// reactive() makes an entire object proxy-tracked (no .value needed on its properties)
const form = reactive({ ...props.initial });
const saving = ref(false);
const valid = computed(() => form.displayName.trim().length >= 2);

async function submit() {
  if (!valid.value) return;
  saving.value = true;
  try {
    await props.onSave({ ...form });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <!-- .prevent modifier automatically calls event.preventDefault() -->
  <form @submit.prevent="submit" class="space-y-3">
    <input v-model="form.displayName" placeholder="Display name" />
    <input v-model="form.statusText" placeholder="Status" />
    <textarea v-model="form.bio" placeholder="Short bio"></textarea>
    <button :disabled="saving || !valid">{{ saving ? "Saving..." : "Save Profile" }}</button>
  </form>
</template>`,
            },
            angular: {
              label: "Angular 22",
              language: "typescript",
              filename: "frontend/src/components/profile-editor.component.ts",
              note: "Uses Angular 22's stable Signal Forms (`@angular/forms/signals`) — zero `FormBuilder` boilerplate or manual RxJS subscriptions.",
              code: `import { Component, input, linkedSignal, signal } from "@angular/core";
// Stable Angular 22 Signal Forms: schema rules attach straight to a plain signal model
import { form, FormField, minLength, required } from "@angular/forms/signals";

export interface ProfileModel {
  displayName: string;
  statusText: string;
  bio: string;
}

@Component({
  selector: "app-profile-editor",
  imports: [FormField],
  template: \`
    <form (submit)="$event.preventDefault(); submit()" class="space-y-3">
      <!-- [formField] binds the native input to a FieldTree node automatically -->
      <input [formField]="profileForm.displayName" placeholder="Display name" />

      <!-- Field state uses double invocation: field() returns FieldState, then .touched()/.errors() -->
      @if (profileForm.displayName().touched() && profileForm.displayName().invalid()) {
        @for (err of profileForm.displayName().errors(); track err.kind) {
          <p class="text-xs text-rose-500">{{ err.message }}</p>
        }
      }

      <input [formField]="profileForm.statusText" placeholder="Status" />
      <textarea [formField]="profileForm.bio" placeholder="Short bio"></textarea>

      <!-- Call profileForm().valid() to check overall validity across every field -->
      <button type="submit" [disabled]="saving() || !profileForm().valid()">
        {{ saving() ? "Saving..." : "Save Profile" }}
      </button>
    </form>
  \`,
})
export class ProfileEditorComponent {
  initial = input.required<ProfileModel>();
  onSave = input.required<(val: ProfileModel) => Promise<void>>();

  saving = signal(false);
  // linkedSignal resets cleanly whenever a different user profile is loaded
  model = linkedSignal<ProfileModel>(() => ({ ...this.initial() }));

  // Angular 22 schema callback invokes rule functions directly on schemaPath properties
  profileForm = form(this.model, (schemaPath) => {
    required(schemaPath.displayName, { message: "Display name is required." });
    minLength(schemaPath.displayName, 2, { message: "Display name must be at least 2 characters." });
  });

  async submit() {
    if (!this.profileForm().valid()) return;
    this.saving.set(true);
    try {
      await this.onSave()(this.model());
    } finally {
      this.saving.set(false);
    }
  }
}`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "When should you enforce display-name length checks?",
          options: [
            "Only in the browser UI",
            "Only inside SQL CHECK constraints",
            "On both the frontend (instant UX) AND the backend/database (security & integrity)",
            "Never—accept arbitrary strings",
          ],
          correctIndex: 2,
          explanation:
            "Client-side validation gives instant feedback, while server-side and database validation protect integrity against direct API calls.",
        },
      ],
    },
    {
      id: "l-5-3",
      slug: "user-stats-dashboard-ui",
      moduleId: "mod-05",
      number: "5.3",
      title: "Building the User Statistics & Data Dashboard",
      subtitle:
        "Visualize Relay's SQL analytics with derived scaling, accessible bar charts, and declarative fetching (`httpResource()` in Angular 22).",
      durationMinutes: 13,
      difficulty: "Intermediate",
      relayFeatures: ["user-stats"],
      stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap:
          "In Lesson 5.2 we built Relay's validated profile editor (`ProfileEditor`).",
        buildGoal:
          "Create `frontend/src/components/ActivityBars.{uiExt}` to render daily message activity from our Module 2.4 SQL analytics query using derived percentages, graceful empty/loading states, and zero heavy charting libraries.",
        milestoneAfter:
          "Relay's core UI components (threads, profiles, and stats) are built—next, Lesson 5.4 wires them to live API fetching, client routing, and WebSockets.",
        createdFiles: [
          { path: "frontend/src/components/ActivityBars.{uiExt}", note: "Responsive accessible bar chart visualizing Relay's SQL activity analytics." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "stats-ui",
          heading: "Derived State, Declarative Fetching & Zero-Bloat Charts",
          paragraphs: [
            "A golden rule of reactive UI is **never duplicate derived values in mutable state**: instead of storing `maxCount` alongside `days` (and risking them getting out of sync), compute `max = Math.max(1, ...days.map(d => d.count))` directly inside render or a `computed`/`$derived`/`createMemo` primitive. Guarding with `Math.max(1, ...)` prevents division-by-zero (`NaN%`) when a brand-new group has zero messages.",
            "You also rarely need a 200 KB charting package for crisp activity bars—normalized CSS percentage heights paired with `role='img'` and `aria-label` are lightweight, screen-reader friendly, and GPU-animated. On the Angular 22 path, notice how stable **`httpResource()`** declaratively fetches the stats endpoint and exposes `.isLoading()`, `.error()`, and `.value()` as signals with automatic request cancellation whenever `conversationId()` changes.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Build Relay's Daily Activity Bar Chart",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "frontend/src/components/ActivityBars.tsx",
              code: `// Pure presentational component: computes scaled bar heights directly from \`days\`
export function ActivityBars({ days }: { days: Array<{ label: string; count: number }> }) {
  // Floor at 1 so empty datasets (all 0s) never divide by zero
  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    // role="img" + aria-label lets screen readers announce the chart cleanly
    <div className="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
      {days.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
          {/* Height scales proportionally to the busiest day */}
          <div
            className="w-full rounded-t bg-indigo-500 transition-all duration-300"
            style={{ height: \`\${Math.round((d.count / max) * 100)}%\` }}
            title={\`\${d.count} messages\`}
          />
          <span className="text-[11px] text-muted-foreground">{d.label}</span>
        </div>
      ))}
    </div>
  );
}`,
            },
            svelte: {
              label: "Svelte 5",
              language: "svelte",
              filename: "frontend/src/components/ActivityBars.svelte",
              code: `<script lang="ts">
  let { days = [] } = $props<{ days: Array<{ label: string; count: number }> }>();
  // $derived recalculates max automatically whenever \`days\` updates
  let max = $derived(Math.max(1, ...days.map((d) => d.count)));
</script>

<div class="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
  {#each days as d (d.label)}
    <div class="flex flex-1 flex-col items-center gap-1">
      <!-- Svelte's style:height directive updates the inline CSS height cleanly -->
      <div
        class="w-full rounded-t bg-indigo-500 transition-all"
        style:height="{Math.round((d.count / max) * 100)}%"
      ></div>
      <span class="text-[11px] opacity-70">{d.label}</span>
    </div>
  {/each}
</div>`,
            },
            solid: {
              label: "SolidJS 2",
              language: "tsx",
              filename: "frontend/src/components/ActivityBars.tsx",
              code: `import { For, createMemo } from "solid-js";

export function ActivityBars(props: { days: Array<{ label: string; count: number }> }) {
  // Memoized derived max—recomputes only when props.days changes
  const max = createMemo(() => Math.max(1, ...props.days.map((d) => d.count)));

  return (
    <div class="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
      <For each={props.days}>
        {(d) => (
          <div class="flex flex-1 flex-col items-center gap-1">
            {/* Call max() inside JSX so Solid updates bar heights reactively */}
            <div
              class="w-full rounded-t bg-indigo-500 transition-all"
              style={{ height: \`\${Math.round((d.count / max()) * 100)}%\` }}
            />
            <span class="text-[11px] opacity-70">{d.label}</span>
          </div>
        )}
      </For>
    </div>
  );
}`,
            },
            vue: {
              label: "Vue 3.6",
              language: "html",
              filename: "frontend/src/components/ActivityBars.vue",
              code: `<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ days: Array<{ label: string; count: number }> }>();
// Cached computed value; guarded with Math.max(1, ...) against all-zero days
const max = computed(() => Math.max(1, ...props.days.map((d) => d.count)));
</script>

<template>
  <div class="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
    <div v-for="d in days" :key="d.label" class="flex flex-1 flex-col items-center gap-1">
      <!-- :style binds a reactive style object directly to the bar element -->
      <div
        class="w-full rounded-t bg-indigo-500 transition-all"
        :style="{ height: Math.round((d.count / max) * 100) + '%' }"
      />
      <span class="text-[11px] opacity-70">{{ d.label }}</span>
    </div>
  </div>
</template>`,
            },
            angular: {
              label: "Angular 22",
              language: "typescript",
              filename: "frontend/src/components/activity-bars.component.ts",
              note: "Fetches stats declaratively with stable `httpResource()` (fetch-backed by default in Angular 22) and computes bar heights with `@let`.",
              code: `// httpResource is Angular 22's stable signal-native HTTP fetching primitive
import { httpResource } from "@angular/common/http";
import { Component, computed, input } from "@angular/core";

interface DayActivity { label: string; count: number }

@Component({
  selector: "app-activity-bars",
  template: \`
    <!-- Built-in loading & error signals eliminate manual RxJS subscribe() cleanup -->
    @if (stats.isLoading()) {
      <div class="h-36 rounded-lg bg-muted animate-pulse"></div>
    } @else if (stats.error()) {
      <p class="text-xs text-rose-500">Failed to load activity stats.</p>
    } @else {
      <div class="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
        @for (d of days(); track d.label) {
          <!-- @let declares a clean local template variable for readability -->
          @let pct = (d.count / max()) * 100;
          <div class="flex flex-1 flex-col items-center gap-1">
            <div class="w-full rounded-t bg-indigo-500 transition-all"
                 [style.height.%]="pct"></div>
            <span class="text-[11px] opacity-70">{{ d.label }}</span>
          </div>
        }
      </div>
    }
  \`,
})
export class ActivityBarsComponent {
  // Whenever the parent switches conversations, httpResource automatically re-fetches
  conversationId = input.required<string>();

  stats = httpResource<DayActivity[]>(() => \`/api/conversations/\${this.conversationId()}/stats/daily\`);
  days = computed(() => this.stats.value() ?? []);
  max = computed(() => Math.max(1, ...this.days().map((d) => d.count)));
}`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "Why guard `Math.max(1, ...values)` when scaling bar chart heights?",
          options: [
            "To prevent division by zero (`NaN%`) when all counts are 0",
            "Because CSS does not support percentages under 1%",
            "To make every bar equal height",
            "To satisfy TypeScript strict null checks on strings",
          ],
          correctIndex: 0,
          explanation:
            "If a new user has zero messages across every day, dividing by 0 yields NaN, breaking inline heights.",
        },
      ],
    },
    {
      id: "l-5-4",
      slug: "frontend-data-routing-a11y",
      moduleId: "mod-05",
      number: "5.4",
      title: "Data Fetching, Client Routing, WebSockets & Accessibility",
      subtitle:
        "Wire Relay's frontend to the backend API with `AbortController` race-condition guards, cookie credentials, reconnecting WebSockets, and `aria-live` semantics.",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "profiles", "user-stats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lessons 5.1–5.3 we built Relay's `ThreadHeader`, `ProfileEditor`, and `ActivityBars` UI components.",
        buildGoal:
          "Create `frontend/src/lib/api.ts` (typed Fetch wrapper + reconnecting WebSocket client) and `frontend/src/App.tsx` (top-level view switcher, conversation sidebar, loading/error states, and accessibility landmarks).",
        milestoneAfter:
          "Relay's frontend loads real conversations and stats from the backend, prevents stale responses when switching rooms quickly, and reconnects dropped WebSockets automatically.",
        createdFiles: [
          { path: "frontend/src/lib/api.ts", note: "Typed API client with credentials: 'include', AbortController support, and reconnecting WebSocket." },
          { path: "frontend/src/App.tsx", note: "Top-level Relay shell combining conversation routing, search, profile, and stats views." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "fetching-lifecycle-a11y",
          heading: "Async State, Race Conditions (`AbortController`), WebSocket Reconnects & a11y",
          paragraphs: [
            "Real-world UIs spend most of their time coordinating asynchronous network state. Always model four explicit UI states for every fetch—**loading**, **error**, **empty**, and **data**—so users never stare at a blank screen or silent crash. When calling Relay's authenticated REST endpoints, pass **`credentials: 'include'`** on `fetch()` so the browser attaches Relay's `HttpOnly` session cookie automatically.",
            "Switching quickly from Room A to Room B creates a classic **race condition**: if Room A's slower HTTP response finishes *after* Room B's response, Room A's messages overwrite Room B on screen! Passing an **`AbortController.signal`** into `fetch()` and calling `controller.abort()` inside your component cleanup (`useEffect` return, Svelte `$effect` cleanup, or Angular `httpResource`) cancels stale in-flight requests cleanly.",
            "For **real-time WebSockets**, mobile browsers and Wi-Fi drops routinely close sockets. Reconnect with **exponential backoff** (`500ms → 1s → 2s → 4s`, capped at `10s`) rather than hammering your Worker in a tight loop. Finally, wrap chat message lists in **`aria-live='polite'`** so assistive technologies announce new incoming messages without interrupting what the user is typing, and use semantic `<header>`, `<nav>`, `<aside>`, and `<main>` landmarks.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Build Relay's Typed API & Reconnecting WebSocket Client",
          filename: "frontend/src/lib/api.ts",
          language: "typescript",
          code: `// Reads VITE_API_BASE_URL when hosted separately; stays empty for same-origin proxy/Workers Assets
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\\/$/, "");

// Generic typed Fetch wrapper enforcing cookie auth and clear HTTP error messages
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(\`\${API_BASE}\${path}\`, {
    ...options,
    // Required so browsers attach Relay's HttpOnly session cookie on every API call
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new Error(\`HTTP \${res.status}: \${detail}\`);
  }
  return (await res.json()) as T;
}

// Reconnecting WebSocket helper for Relay's Durable Object ChatRoom (Lesson 3.3)
export function connectRoomSocket(
  conversationId: string,
  onEvent: (event: { type: "message" | "typing"; payload: unknown }) => void
): () => void {
  let closed = false;
  let attempt = 0;
  let ws: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const open = () => {
    if (closed) return;
    const base = API_BASE
      ? API_BASE.replace(/^http/, "ws")
      : \`\${location.protocol === "https:" ? "wss:" : "ws:"}//\${location.host}\`;
    ws = new WebSocket(\`\${base}/api/ws/\${encodeURIComponent(conversationId)}\`);

    ws.onopen = () => { attempt = 0; }; // Reset backoff after a healthy connection
    ws.onmessage = (msg) => {
      try {
        onEvent(JSON.parse(String(msg.data)));
      } catch { /* ignore malformed frames */ }
    };
    ws.onclose = () => {
      if (closed) return;
      // Exponential backoff prevents thundering-herd reconnect storms
      const delay = Math.min(10_000, 500 * 2 ** attempt++);
      timer = setTimeout(open, delay);
    };
  };

  open();
  // Return cleanup function called when the user switches rooms or unmounts
  return () => {
    closed = true;
    clearTimeout(timer);
    ws?.close(1000, "Component unmounted");
  };
}`,
        },
        {
          type: "code",
          title: "Step 2: Compose Relay's Top-Level App Shell & Cleanup Effects",
          filename: "frontend/src/App.tsx",
          language: "tsx",
          code: `import { useEffect, useState } from "react";
import { apiFetch, connectRoomSocket } from "./lib/api";

export function useConversationMessages(conversationId: string) {
  const [messages, setMessages] = useState<Array<{ id: string; body: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!conversationId) return;
    // AbortController cancels this fetch if the user clicks a different room mid-request
    const ctrl = new AbortController();
    setLoading(true);

    apiFetch<{ messages: Array<{ id: string; body: string }> }>(
      \`/api/conversations/\${encodeURIComponent(conversationId)}/messages\`,
      { signal: ctrl.signal }
    )
      .then((data) => setMessages(data.messages))
      .catch(() => { /* ignore aborted requests */ })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    // Subscribe to live Durable Object room broadcasts for this conversation
    const disconnect = connectRoomSocket(conversationId, (event) => {
      if (event.type === "message") {
        setMessages((prev) => [...prev, event.payload as { id: string; body: string }]);
      }
    });

    // Cleanup runs automatically before switching rooms or unmounting the component
    return () => {
      ctrl.abort();
      disconnect();
    };
  }, [conversationId]);

  return { messages, loading };
}`,
        },
      ],
      quiz: [
        {
          question: "Why pass an `AbortController.signal` into `fetch()` when loading messages for a selected chat room?",
          options: [
            "To encrypt the JSON response body",
            "To cancel stale requests if the user switches rooms quickly so an older response cannot overwrite the newer room",
            "Because browsers disallow `fetch()` without a signal",
            "To disable WebSockets",
          ],
          correctIndex: 1,
          explanation:
            "Aborting the previous fetch inside component cleanup eliminates out-of-order network race conditions and avoids memory leaks.",
        },
      ],
    },
    {
      id: "l-5-5",
      slug: "frontend-dev-and-deploy",
      moduleId: "mod-05",
      number: "5.5",
      title: "Running Locally & Deploying the Frontend",
      subtitle:
        "Configure Vite's HMR dev server and `/api` proxy, understand build-time `VITE_*` variables, and deploy `frontend/dist/` via Workers Static Assets or Cloudflare Pages.",
      durationMinutes: 14,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lesson 5.4 we wired Relay's frontend components to the backend API and Durable Object WebSockets.",
        buildGoal:
          "Configure `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`, and `frontend/src/main.tsx` so you can run Relay's frontend locally with zero CORS friction and build an optimized production bundle.",
        milestoneAfter:
          "You have a runnable, buildable, deployment-ready `frontend/` app paired with `backend/`—next, Module 6 adds image/audio upload security and interactive waveforms!",
        createdFiles: [
          { path: "frontend/package.json", note: "Frontend Vite, React 19, and Tailwind CSS v4 dependencies and scripts." },
          { path: "frontend/tsconfig.json", note: "Browser + Vite client TypeScript configuration for relay/frontend." },
          { path: "frontend/vite.config.ts", note: "Vite config proxying /api and /auth (including WebSockets) to localhost:8787." },
          { path: "frontend/index.html", note: "SPA HTML shell mounting the frontend bundle into #root." },
          { path: "frontend/src/main.tsx", note: "Frontend JavaScript entrypoint mounting <App /> and importing styles." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "vite-dev-proxy",
          heading: "Running Locally: Vite HMR, Dev Proxying & `VITE_*` Env Vars",
          paragraphs: [
            "During local development, your **backend** runs in one terminal via Wrangler on `http://localhost:8787` while your **frontend** runs in a second terminal via **Vite** (`npm run dev`) on `http://localhost:5173` with instant **Hot Module Replacement (HMR)**—updating edited components in milliseconds without wiping your app state.",
            "If the browser on `:5173` calls `http://localhost:8787/api/...` directly, it triggers cross-origin **CORS** preflights and stricter cookie rules. Configuring `server.proxy` in **`frontend/vite.config.ts`** solves this cleanly: the browser calls relative `/api/...` and `/auth/...` paths on `:5173`, and Vite transparently forwards them (including `ws: true` WebSocket upgrades) to `:8787`!",
            "**Crucial security rule for `VITE_*` environment variables**: Vite statically replaces `import.meta.env.VITE_*` values directly into your public JavaScript bundle at build time. Use `VITE_API_BASE_URL` only for public configuration—**never** put database URLs, OAuth client secrets, or API private keys in `frontend/.env`.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Configure Vite's Dev Proxy in frontend/vite.config.ts",
          filename: "frontend/vite.config.ts",
          language: "typescript",
          code: `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vite compiles TypeScript/JSX + Tailwind v4 and proxies backend routes in dev
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Forward REST API calls AND WebSocket upgrades (/api/ws/:id) to local Wrangler
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
        ws: true,
      },
      // Forward OAuth login redirects so SameSite cookies stay same-origin locally
      "/auth": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});`,
        },
        {
          type: "prose",
          id: "frontend-deploy-paths",
          heading: "Deploying the Frontend: Single-Domain Workers Assets vs. Standalone Static Hosting",
          paragraphs: [
            "Running `npm run build` inside `frontend/` tree-shakes unused code, compiles Tailwind v4 CSS, fingerprints filenames with content hashes (for aggressive CDN caching), and emits plain static files into `frontend/dist/`. You have two clean ways to deploy that `dist/` bundle:",
          ],
          bullets: [
            "**Option A — Cloudflare Workers Static Assets (Recommended Single-Domain)**: Point `backend/wrangler.jsonc` at `\"assets\": { \"directory\": \"../frontend/dist\", \"binding\": \"ASSETS\" }`. Running `cd frontend && npm run build` followed by `cd ../backend && npm run deploy` ships both frontend and API on one domain—keeping `SameSite=Lax` cookies effortless with zero CORS config.",
            "**Option B — Standalone Static Host (Cloudflare Pages, Vercel, Netlify, or GitHub Pages)**: Set `VITE_API_BASE_URL=https://relay-messaging.<account>.workers.dev` at build time, publish `frontend/dist/`, and configure your Worker's `APP_ORIGIN` and CORS headers (`Access-Control-Allow-Origin` + `Access-Control-Allow-Credentials: true`) to trust that frontend domain.",
          ],
        },
        {
          type: "steps",
          title: "Run Relay Frontend Locally or Build for Production",
          items: [
            {
              title: "Terminal 1: Start Relay Backend on :8787",
              detail: "Boot Wrangler Miniflare with your local D1 database so `/api` and `/auth` routes respond.",
              command: "cd relay/backend && npm install && npm run db:migrate:local && npm run dev",
            },
            {
              title: "Terminal 2: Start Vite Frontend Dev Server on :5173",
              detail: "Launch Vite with instant HMR and automatic `/api` + WebSocket proxying to port 8787.",
              command: "cd relay/frontend && npm install && npm run dev",
            },
            {
              title: "Build Production Static Bundle",
              detail: "Emit minified, content-hashed assets into `relay/frontend/dist/` ready for Workers Static Assets or Cloudflare Pages.",
              command: "cd relay/frontend && npm run typecheck && npm run build",
            },
          ],
        },
      ],
      quiz: [
        {
          question: "Why should you NEVER store `GITHUB_CLIENT_SECRET` inside a `VITE_GITHUB_SECRET` frontend environment variable?",
          options: [
            "Vite ignores variables starting with VITE_",
            "Vite embeds `VITE_*` values verbatim into the public browser JavaScript bundle where anyone can read them",
            "GitHub rejects uppercase environment variable names",
            "Cookies stop working when `VITE_` variables exist",
          ],
          correctIndex: 1,
          explanation:
            "Anything prefixed with `VITE_` is compiled into client-side JS shipped to every user's browser. Secrets must stay strictly on the backend (e.g., `wrangler secret put`).",
        },
      ],
    },
  ],
};
