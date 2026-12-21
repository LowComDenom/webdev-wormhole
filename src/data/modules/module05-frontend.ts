import type { CurriculumModule } from "../types";

export const module05: CurriculumModule = {
  id: "mod-05",
  number: 5,
  title: "Modern Frontend: React, Svelte, Solid, Vue & Angular",
  shortTitle: "Frontend UI",
  description:
    "Build Relay's interactive UI components—message thread with optimistic updates, validated profile editor, and live statistics dashboard—across React 19, Svelte 5, SolidJS 2, Vue 3.6, and Angular 22.",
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
          "In Modules 2–4 we built Relay's database, REST API, WebSocket rooms, and OAuth/Passkey auth—now we start building the frontend in `src/client/`.",
        buildGoal:
          "Create `src/client/components/ThreadHeader.{uiExt}` implementing Relay's chat thread list and optimistic message send with automatic rollback on network failure.",
        milestoneAfter:
          "Sending a message in Relay renders immediately at 0ms latency while syncing in the background with `/api/conversations/:id/messages`.",
        createdFiles: [
          { path: "src/client/components/ThreadHeader.{uiExt}", note: "Chat message list, syncing indicator, and optimistic message composer." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "reactivity-models",
          heading: "VDOM Reconciliation vs. Fine-Grained Signals & Optimistic UI",
          paragraphs: [
            "Every contemporary frontend framework models UI as a deterministic function of reactive state, yet they update the browser DOM in two distinct ways. **React 19** re-executes your component function, builds a lightweight **Virtual DOM (Fiber)** tree, and lets the React Compiler skip unchanged subtrees before patching the real DOM—pairing with Actions, `useOptimistic`, `<Activity>`, and `<ViewTransition>`.",
            "By contrast, **fine-grained signal frameworks**—**Svelte 5** (Runes `$state`/`$derived`), **SolidJS 2** (async-aware `createSignal`/`createMemo`), **Vue 3.6** (Alien Signals core + opt-in **Vapor Mode**), and **Angular 22** (zoneless default `OnPush`, `signal()`, `linkedSignal()`, and stable Signal Forms)—wire each signal straight to the specific DOM text node or attribute that reads it, updating the DOM without diffing whole trees.",
            "**Optimistic UI** means appending the user's message to the thread *before* the HTTP `POST` finishes (styled slightly translucent while pending), then swapping in the server's saved record—or rolling back cleanly if the network fails.",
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
              filename: "src/client/components/ThreadHeader.tsx",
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
              filename: "src/client/components/ThreadHeader.svelte",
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
              filename: "src/client/components/ThreadHeader.tsx",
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
              filename: "src/client/components/ThreadHeader.vue",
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
              filename: "src/client/components/thread-header.component.ts",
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
          "Create `src/client/components/ProfileEditor.{uiExt}` with inline validation, saving state, and submission wired to Relay's `PATCH /api/profile` upsert endpoint.",
        milestoneAfter:
          "Users can edit their display name, status, and bio with instant validation feedback that updates every message bubble.",
        createdFiles: [
          { path: "src/client/components/ProfileEditor.{uiExt}", note: "Validated user profile editor form synced to PATCH /api/profile." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "profile-sync",
          heading: "Controlled Forms, Two-Way Bindings & Signal Forms",
          paragraphs: [
            "Every profile form solves four problems: (1) hydrate initial values from `/api/me`, (2) keep input fields synchronized with component state (**controlled inputs** in React/Solid, `bind:value` in Svelte, `v-model` in Vue, or **`[formField]` Signal Forms** in Angular 22), (3) disable submit and show inline hints while invalid or saving, and (4) still rely on backend Zod 4 validation as the final security barrier.",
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
              filename: "src/client/components/ProfileEditor.tsx",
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
              filename: "src/client/components/ProfileEditor.svelte",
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
              filename: "src/client/components/ProfileEditor.tsx",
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
              filename: "src/client/components/ProfileEditor.vue",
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
              filename: "src/client/components/profile-editor.component.ts",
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
          "Create `src/client/components/ActivityBars.{uiExt}` to render daily message activity from our Module 2.4 SQL analytics query using derived percentages and zero heavy charting libraries.",
        milestoneAfter:
          "Relay's core frontend UI (threads, profiles, and stats dashboard) is wired up—next, Module 6 adds image and audio upload/playback!",
        createdFiles: [
          { path: "src/client/components/ActivityBars.{uiExt}", note: "Responsive accessible bar chart visualizing Relay's SQL activity analytics." },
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
              filename: "src/client/components/ActivityBars.tsx",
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
              filename: "src/client/components/ActivityBars.svelte",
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
              filename: "src/client/components/ActivityBars.tsx",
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
              filename: "src/client/components/ActivityBars.vue",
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
              filename: "src/client/components/activity-bars.component.ts",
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
  ],
};
