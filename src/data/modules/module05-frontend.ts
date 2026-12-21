import type { CurriculumModule } from "../types";

export const module05: CurriculumModule = {
  id: "mod-05",
  number: 5,
  title: "Modern Frontend: React, Svelte, Solid, Vue & Angular",
  shortTitle: "Frontend UI",
  description:
    "Master contemporary reactive UI patterns across React 19, Svelte 5, SolidJS 2, Vue 3.6, and Angular 22 by building Relay's composer, group threads, Signal Forms profile editor, and stats dashboard.",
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
        "Compare React 19 hooks, Actions & <ViewTransition> side-by-side with Svelte 5 Runes, SolidJS 2 async signals, Vue 3.6 (Alien Signals & Vapor Mode), and Angular 22 zoneless signals.",
      durationMinutes: 18,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: ["frontend"],
      embeddedLab: "framework-comparator",
      sections: [
        {
          type: "prose",
          id: "reactivity-models",
          heading: "Five Frameworks, One Mental Model",
          paragraphs: [
            "Contemporary frontend frameworks converged on the same core idea: UI is a deterministic projection of reactive state. Where they differ is *how* updates propagate—React 19 pairs the React Compiler with Actions, `useOptimistic`, `<Activity>`, and `<ViewTransition>`, while Svelte 5 (Runes & plain function components), SolidJS 2 (async-aware signal graphs & draft-first optimistic stores), Vue 3.6 (Alien Signals-inspired reactivity & opt-in Vapor Mode), and Angular 22 (zoneless default `OnPush`, stable Signal Forms, `linkedSignal`, and `httpResource()`) propagate fine-grained signal updates straight to the exact DOM nodes that changed.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Optimistic Unread Counter & Typing Banner",
          description:
            "Toggle between all 5 contemporary 2026 frameworks to inspect idiomatic state, forms, and optimistic updates.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "src/components/ThreadHeader.tsx",
              note: "React 19 Compiler auto-memoizes renders; pair with `<ViewTransition>` and `<Activity>` for animated thread switches and preserved scroll state.",
              code: `import { useOptimistic, useState, useTransition } from "react";

interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader({ initialMessages, sendToApi }: {
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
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
    setDraft("");
    startTransition(async () => {
      addOptimistic(text);
      const saved = await sendToApi(text);
      setMessages((prev) => [...prev, saved]);
    });
  }

  return (
    <section>
      <header>{optimisticMsgs.length} messages {isPending && "(syncing...)"}</header>
      <ul>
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
              filename: "src/components/ThreadHeader.svelte",
              note: "Svelte 5 compiles components into plain JS functions powered by explicit Runes (`$props`, `$state`, `$derived`).",
              code: `<script lang="ts">
  interface Message { id: string; body: string; pending?: boolean }
  let { initialMessages = [], sendToApi }: {
    initialMessages: Message[];
    sendToApi: (body: string) => Promise<Message>;
  } = $props();

  let messages = $state<Message[]>(initialMessages);
  let draft = $state("");
  let pendingCount = $derived(messages.filter((m) => m.pending).length);

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    draft = "";
    const tempId = \`tmp-\${Date.now()}\`;
    messages.push({ id: tempId, body: text, pending: true });

    const saved = await sendToApi(text);
    const idx = messages.findIndex((m) => m.id === tempId);
    if (idx !== -1) messages[idx] = saved;
  }
</script>

<section>
  <header>{messages.length} messages {#if pendingCount > 0}(syncing...){/if}</header>
  <ul>
    {#each messages as msg (msg.id)}
      <li class:opacity-60={msg.pending}>{msg.body}</li>
    {/each}
  </ul>
  <input bind:value={draft} />
  <button onclick={handleSend}>Send</button>
</section>`,
            },
            solid: {
              label: "SolidJS 2",
              language: "tsx",
              filename: "src/components/ThreadHeader.tsx",
              note: "SolidJS 2 brings async-aware reactivity to `createMemo`, draft-first stores, and optimistic actions with built-in rollback.",
              code: `import { createSignal, createMemo, For, Show } from "solid-js";

interface Message { id: string; body: string; pending?: boolean }

export function ThreadHeader(props: {
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}) {
  const [messages, setMessages] = createSignal<Message[]>(props.initialMessages);
  const [draft, setDraft] = createSignal("");
  const isSyncing = createMemo(() => messages().some((m) => m.pending));

  async function handleSend() {
    const text = draft().trim();
    if (!text) return;
    setDraft("");
    const tempId = \`tmp-\${Date.now()}\`;
    setMessages((prev) => [...prev, { id: tempId, body: text, pending: true }]);

    try {
      const saved = await props.sendToApi(text);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
      // Roll back optimistic bubble on network failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
  }

  return (
    <section>
      <header>
        {messages().length} messages
        <Show when={isSyncing()}> (syncing...)</Show>
      </header>
      <ul>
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
              filename: "src/components/ThreadHeader.vue",
              note: "Vue 3.6 introduces an Alien Signals-inspired reactivity core and opt-in Vapor Mode (`<script setup vapor lang=\"ts\">`) that skips the Virtual DOM.",
              code: `<script setup lang="ts">
// Add \`vapor\` attribute (<script setup vapor lang="ts">) to opt into non-VDOM compilation
import { computed, ref } from "vue";

interface Message { id: string; body: string; pending?: boolean }
const props = defineProps<{
  initialMessages: Message[];
  sendToApi: (body: string) => Promise<Message>;
}>();

const messages = ref<Message[]>([...props.initialMessages]);
const draft = ref("");
const isSyncing = computed(() => messages.value.some((m) => m.pending));

async function handleSend() {
  const text = draft.value.trim();
  if (!text) return;
  draft.value = "";
  const tempId = \`tmp-\${Date.now()}\`;
  messages.value.push({ id: tempId, body: text, pending: true });

  const saved = await props.sendToApi(text);
  const idx = messages.value.findIndex((m) => m.id === tempId);
  if (idx !== -1) messages.value[idx] = saved;
}
</script>

<template>
  <section>
    <header>{{ messages.length }} messages <span v-if="isSyncing">(syncing...)</span></header>
    <ul>
      <li v-for="m in messages" :key="m.id" :class="{ 'opacity-60': m.pending }">
        {{ m.body }}
      </li>
    </ul>
    <input v-model="draft" />
    <button @click="handleSend">Send</button>
  </section>
</template>`,
            },
            angular: {
              label: "Angular 22",
              language: "typescript",
              filename: "src/components/thread-header.component.ts",
              note: "Angular 22 is standalone and OnPush by default, zoneless-ready, and ships stable Signal Forms (`@angular/forms/signals`) and `linkedSignal`.",
              code: `import { Component, computed, input, linkedSignal, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";

interface Message { id: string; body: string; pending?: boolean }

@Component({
  selector: "app-thread-header",
  // Standalone + OnPush change detection are defaults in Angular 22
  imports: [FormField],
  template: \`
    <section>
      <header>
        {{ messages().length }} messages
        @if (isSyncing()) { <span>(syncing...)</span> }
      </header>
      <ul>
        @for (m of messages(); track m.id) {
          <li [class.opacity-60]="m.pending">{{ m.body }}</li>
        }
      </ul>
      <form (submit)="$event.preventDefault(); handleSend()">
        <input [formField]="composer.draft" placeholder="Write a message..." />
        <button type="submit">Send</button>
      </form>
    </section>
  \`,
})
export class ThreadHeaderComponent {
  initialMessages = input<Message[]>([]);
  sendToApi = input.required<(body: string) => Promise<Message>>();

  // linkedSignal stays synced when initialMessages() changes yet stays writable locally
  messages = linkedSignal<Message[]>(() => [...this.initialMessages()]);
  composerModel = signal({ draft: "" });
  composer = form(this.composerModel);
  isSyncing = computed(() => this.messages().some((m) => m.pending));

  async handleSend() {
    const text = this.composerModel().draft.trim();
    if (!text) return;
    this.composerModel.set({ draft: "" });
    const tempId = \`tmp-\${Date.now()}\`;
    this.messages.update((prev) => [...prev, { id: tempId, body: text, pending: true }]);

    try {
      const saved = await this.sendToApi()(text);
      this.messages.update((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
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
        "Build a validated profile editor using modern forms—including stable Angular 22 Signal Forms—that syncs live across every message bubble.",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats"],
      stackDimensions: ["frontend"],
      sections: [
        {
          type: "prose",
          id: "profile-sync",
          heading: "Controlled Forms & Live Validation Across 5 Stacks",
          paragraphs: [
            "Profile updates are a classic fullstack form flow: hydrate initial state from `/api/me`, enforce inline validation before hitting the network, disable submit while saving, and surface clean error feedback if the server returns `400` or `409`.",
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
          title: "Profile Editor Form Component",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "ProfileEditor.tsx",
              code: `import { useState, type FormEvent } from "react";

export function ProfileEditor({ initial, onSave }: {
  initial: { displayName: string; bio: string; statusText: string };
  onSave: (next: typeof initial) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.displayName.trim().length < 2) return;
    setSaving(true);
    try { await onSave(form); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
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
      <button disabled={saving}>{saving ? "Saving..." : "Save Profile"}</button>
    </form>
  );
}`,
            },
            svelte: {
              label: "Svelte 5",
              language: "svelte",
              filename: "ProfileEditor.svelte",
              code: `<script lang="ts">
  let { initial, onSave } = $props<{
    initial: { displayName: string; bio: string; statusText: string };
    onSave: (next: typeof initial) => Promise<void>;
  }>();
  let form = $state({ ...initial });
  let saving = $state(false);
  let valid = $derived(form.displayName.trim().length >= 2);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!valid) return;
    saving = true;
    try { await onSave({ ...form }); } finally { saving = false; }
  }
</script>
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
              filename: "ProfileEditor.tsx",
              code: `import { createSignal } from "solid-js";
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
    try { await props.onSave({ ...form }); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} class="space-y-3">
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
              filename: "ProfileEditor.vue",
              code: `<script setup lang="ts">
import { computed, reactive, ref } from "vue";
const props = defineProps<{
  initial: { displayName: string; bio: string; statusText: string };
  onSave: (next: { displayName: string; bio: string; statusText: string }) => Promise<void>;
}>();
const form = reactive({ ...props.initial });
const saving = ref(false);
const valid = computed(() => form.displayName.trim().length >= 2);

async function submit() {
  if (!valid.value) return;
  saving.value = true;
  try { await props.onSave({ ...form }); } finally { saving.value = false; }
}
</script>
<template>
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
              filename: "profile-editor.component.ts",
              note: "Uses Angular 22's stable Signal Forms (`@angular/forms/signals`) — zero `FormBuilder` boilerplate or manual RxJS subscriptions.",
              code: `import { Component, input, linkedSignal, signal } from "@angular/core";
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
      <input [formField]="profileForm.displayName" placeholder="Display name" />
      @if (profileForm.displayName.touched() && profileForm.displayName.errors().length > 0) {
        <p class="text-xs text-rose-500">Display name must be at least 2 characters.</p>
      }
      <input [formField]="profileForm.statusText" placeholder="Status" />
      <textarea [formField]="profileForm.bio" placeholder="Short bio"></textarea>
      <button type="submit" [disabled]="saving() || !profileForm.valid()">
        {{ saving() ? "Saving..." : "Save Profile" }}
      </button>
    </form>
  \`,
})
export class ProfileEditorComponent {
  initial = input.required<ProfileModel>();
  onSave = input.required<(val: ProfileModel) => Promise<void>>();

  saving = signal(false);
  model = linkedSignal<ProfileModel>(() => ({ ...this.initial() }));

  // Stable Angular 22 Signal Form backed directly by the model signal
  profileForm = form(this.model, (schema) => ({
    displayName: [schema.displayName, [required(), minLength(2)]],
    statusText: [schema.statusText, []],
    bio: [schema.bio, []],
  }));

  async submit() {
    if (!this.profileForm.valid()) return;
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
        "Turn SQL CTEs and window functions into crisp, responsive metric cards and charts—including Angular 22's stable `httpResource()`.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["user-stats"],
      stackDimensions: ["frontend"],
      sections: [
        {
          type: "prose",
          id: "stats-ui",
          heading: "Derived Metrics & Declarative Bar Charts",
          paragraphs: [
            "You rarely need a heavy 200KB charting library for clean activity bars and sparklines. Computing normalized percentage heights directly from the SQL result (`(value / max) * 100%`) keeps your bundle tiny, accessible, and smoothly animated with CSS transitions.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Daily Message Activity Chart",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "ActivityBars.tsx",
              code: `export function ActivityBars({ days }: { days: Array<{ label: string; count: number }> }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
      {days.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
          <div className="w-full rounded-t bg-indigo-500 transition-all duration-300"
               style={{ height: \`\${Math.round((d.count / max) * 100)}%\` }}
               title={\`\${d.count} messages\`} />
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
              filename: "ActivityBars.svelte",
              code: `<script lang="ts">
  let { days = [] } = $props<{ days: Array<{ label: string; count: number }> }>();
  let max = $derived(Math.max(1, ...days.map((d) => d.count)));
</script>
<div class="flex h-36 items-end gap-2">
  {#each days as d (d.label)}
    <div class="flex flex-1 flex-col items-center gap-1">
      <div class="w-full rounded-t bg-indigo-500 transition-all"
           style:height="{Math.round((d.count / max) * 100)}%"></div>
      <span class="text-[11px] opacity-70">{d.label}</span>
    </div>
  {/each}
</div>`,
            },
            solid: {
              label: "SolidJS 2",
              language: "tsx",
              filename: "ActivityBars.tsx",
              code: `import { For, createMemo } from "solid-js";
export function ActivityBars(props: { days: Array<{ label: string; count: number }> }) {
  const max = createMemo(() => Math.max(1, ...props.days.map((d) => d.count)));
  return (
    <div class="flex h-36 items-end gap-2">
      <For each={props.days}>
        {(d) => (
          <div class="flex flex-1 flex-col items-center gap-1">
            <div class="w-full rounded-t bg-indigo-500 transition-all"
                 style={{ height: \`\${Math.round((d.count / max()) * 100)}%\` }} />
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
              filename: "ActivityBars.vue",
              code: `<script setup lang="ts">
import { computed } from "vue";
const props = defineProps<{ days: Array<{ label: string; count: number }> }>();
const max = computed(() => Math.max(1, ...props.days.map((d) => d.count)));
</script>
<template>
  <div class="flex h-36 items-end gap-2">
    <div v-for="d in days" :key="d.label" class="flex flex-1 flex-col items-center gap-1">
      <div class="w-full rounded-t bg-indigo-500 transition-all"
           :style="{ height: Math.round((d.count / max) * 100) + '%' }" />
      <span class="text-[11px] opacity-70">{{ d.label }}</span>
    </div>
  </div>
</template>`,
            },
            angular: {
              label: "Angular 22",
              language: "typescript",
              filename: "activity-bars.component.ts",
              note: "Fetches stats declaratively with stable `httpResource()` (fetch-backed by default in Angular 22) and computes bar heights with `@let`.",
              code: `import { httpResource } from "@angular/common/http";
import { Component, computed, input } from "@angular/core";

interface DayActivity { label: string; count: number }

@Component({
  selector: "app-activity-bars",
  template: \`
    @if (stats.isLoading()) {
      <div class="h-36 rounded-lg bg-muted animate-pulse"></div>
    } @else if (stats.error()) {
      <p class="text-xs text-rose-500">Failed to load activity stats.</p>
    } @else {
      <div class="flex h-36 items-end gap-2" role="img" aria-label="Daily messages chart">
        @for (d of days(); track d.label) {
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
  conversationId = input.required<string>();

  // Stable Angular 22 async signal primitive with automatic request cancellation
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
