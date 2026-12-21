import type { CurriculumModule } from "../types";

export const module05: CurriculumModule = {
  id: "mod-05",
  number: 5,
  title: "Modern Frontend: React, Svelte, Solid, Vue & Angular",
  shortTitle: "Frontend UI",
  description:
    "Master contemporary reactive UI patterns across React 19, Svelte 5, SolidJS, Vue 3, and Angular 19 by building Relay's composer, group threads, profiles, and stats dashboard.",
  accent: "indigo",
  icon: "LayoutTemplate",
  lessons: [
    {
      id: "l-5-1",
      slug: "contemporary-reactivity-patterns",
      moduleId: "mod-05",
      number: "5.1",
      title: "Contemporary Component Patterns & Reactivity",
      subtitle: "Compare React hooks & optimistic UI side-by-side with Svelte 5 Runes, SolidJS signals, Vue 3 Composition API, and Angular 19 signals.",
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
            "Modern frontend frameworks converged on the same core idea: UI is a deterministic projection of reactive state. Where they differ is *how* updates propagate—React re-runs component functions and reconciles a virtual DOM (plus `useOptimistic` for instant chat feedback), while Svelte 5, SolidJS, Vue 3, and Angular 19 track fine-grained signals directly to the exact DOM text nodes that changed.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Optimistic Unread Counter & Typing Banner",
          description: "Toggle between all 5 frameworks to inspect idiomatic modern state management.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19",
              language: "tsx",
              filename: "src/components/ThreadHeader.tsx",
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
              label: "SolidJS",
              language: "tsx",
              filename: "src/components/ThreadHeader.tsx",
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

    const saved = await props.sendToApi(text);
    setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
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
              label: "Vue 3",
              language: "html",
              filename: "src/components/ThreadHeader.vue",
              code: `<script setup lang="ts">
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
              label: "Angular 19",
              language: "typescript",
              filename: "src/components/thread-header.component.ts",
              code: `import { Component, computed, input, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";

interface Message { id: string; body: string; pending?: boolean }

@Component({
  selector: "app-thread-header",
  standalone: true,
  imports: [FormsModule],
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
      <input [(ngModel)]="draft" />
      <button (click)="handleSend()">Send</button>
    </section>
  \`,
})
export class ThreadHeaderComponent {
  initialMessages = input<Message[]>([]);
  sendToApi = input.required<(body: string) => Promise<Message>>();

  messages = signal<Message[]>([]);
  draft = "";
  isSyncing = computed(() => this.messages().some((m) => m.pending));

  async handleSend() {
    const text = this.draft.trim();
    if (!text) return;
    this.draft = "";
    const tempId = \`tmp-\${Date.now()}\`;
    this.messages.update((prev) => [...prev, { id: tempId, body: text, pending: true }]);
    const saved = await this.sendToApi()(text);
    this.messages.update((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
  }
}`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "What UX benefit does React's `useOptimistic` (or optimistic signal updates in other frameworks) provide in a messaging app?",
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
      subtitle: "Build a clean profile editor that syncs live across every message bubble.",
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
              label: "SolidJS",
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
              label: "Vue 3",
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
              label: "Angular 19",
              language: "typescript",
              filename: "profile-editor.component.ts",
              code: `import { Component, input, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";

@Component({
  selector: "app-profile-editor",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-3">
      <input formControlName="displayName" placeholder="Display name" />
      <input formControlName="statusText" placeholder="Status" />
      <textarea formControlName="bio" placeholder="Short bio"></textarea>
      <button [disabled]="saving() || form.invalid">
        {{ saving() ? "Saving..." : "Save Profile" }}
      </button>
    </form>
  \`,
})
export class ProfileEditorComponent {
  onSave = input.required<(val: unknown) => Promise<void>>();
  saving = signal(false);
  form = new FormBuilder().group({
    displayName: ["", [Validators.required, Validators.minLength(2)]],
    statusText: ["Online"],
    bio: [""],
  });

  async submit() {
    if (this.form.invalid) return;
    this.saving.set(true);
    try { await this.onSave()(this.form.getRawValue()); } finally { this.saving.set(false); }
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
      subtitle: "Turn SQL CTEs and window functions into crisp, responsive metric cards and charts.",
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
              label: "SolidJS",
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
              label: "Vue 3",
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
              label: "Angular 19",
              language: "typescript",
              filename: "activity-bars.component.ts",
              code: `import { Component, computed, input } from "@angular/core";
@Component({
  selector: "app-activity-bars",
  standalone: true,
  template: \`
    <div class="flex h-36 items-end gap-2">
      @for (d of days(); track d.label) {
        <div class="flex flex-1 flex-col items-center gap-1">
          <div class="w-full rounded-t bg-indigo-500 transition-all"
               [style.height.%]="(d.count / max()) * 100"></div>
          <span class="text-[11px] opacity-70">{{ d.label }}</span>
        </div>
      }
    </div>
  \`,
})
export class ActivityBarsComponent {
  days = input<Array<{ label: string; count: number }>>([]);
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
