import type { CurriculumModule } from "../types";
import gpuiThemeRaw from "../../../relay/gpui/src/theme.rs?raw";
import { WEB_FRONTENDS, codeBlock, file, prose, quiz, table } from "./dsl";

export const module07: CurriculumModule = {
  id: "mod-07", number: 7, title: "Tailwind CSS & Complex Motion Systems From Scratch", shortTitle: "Styling & Motion",
  description: "Transform Relay's bare Module 5 components into a polished UI using semantic design tokens, responsive layouts, modern CSS selectors, and hand-crafted GPU animations.",
  accent: "indigo", icon: "Sparkles",
  lessons: [
    {
      id: "l-7-1", slug: "tailwind-design-tokens", moduleId: "mod-07", number: "7.1",
      title: "Design Tokens, Utility Styling & Responsive Layouts",
      subtitle: "Configure semantic design tokens and upgrade Relay's bare Module 5 components with polished spacing, focus states, and responsive layouts.",
      durationMinutes: 14, difficulty: "Beginner",
      relayFeatures: ["profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Modules 5–6 we built Relay's core UI components and wired up media uploads and waveforms—now we bring the interface to life with a unified design system.",
        buildGoal: "Define Relay's semantic design tokens (`frontend/src/index.css`) and upgrade `ProfileEditor` and `ActivityBars` with polished spacing, focus states, and theme consistency.",
        milestoneAfter: "Relay renders a cohesive, theme-token-driven interface with zero scattered hardcoded colors.",
        createdFiles: [file("frontend/src/index.css", "Tailwind v4 entry, semantic color tokens, dark variant, and OKLCH glass surface.", { frontend: WEB_FRONTENDS })],
        modifiedFiles: [
          file("frontend/src/components/ProfileEditor.{uiExt}", "Adds semantic tokens, focus rings, validation states, and contrast.", { frontend: WEB_FRONTENDS }),
          file("frontend/src/components/ActivityBars.{uiExt}", "Adds responsive card framing, rounded bars, smooth height transitions, and pulse skeletons.", { frontend: WEB_FRONTENDS }),
          file("gpui/src/theme.rs", "Centralizes nebula and starlight Rgba palette tokens shared across every GPUI view.", { frontend: ["gpui"] }),
        ],
      },
      sections: [
        prose("what-is-tailwind", "What Is Tailwind CSS?", [
          "**Tailwind CSS** is a utility-first CSS framework. Instead of inventing hundreds of custom class names (`.chat-sidebar-header-v2`) across scattered stylesheets, you compose small, single-purpose utility classes directly in your markup (`flex`, `gap-3`, `rounded-xl`, `px-4`, `text-sm`) that map 1-to-1 to a consistent design scale.",
          "Tailwind runs strictly at **build time** (zero runtime JavaScript overhead) and automatically tree-shakes every unused class so production bundles stay tiny (~10 KB gzipped). In **Tailwind CSS v4**, the old `tailwind.config.js` file is gone: everything lives natively in CSS via `@import \"tailwindcss\";` and `@theme inline`.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("tailwind-v4-tokens", "Semantic Design Tokens, Responsive Grids & Accessible Form States", [
          "**Design tokens** are centralized, named theme variables (like `--background`, `--card`, `--border`, `--primary`, `--muted-foreground`) that encode visual decisions once instead of repeating raw hex codes across dozens of files. Define them in `:root` and `.dark`, then register them inside `@theme inline` so `bg-card` and `border-border` flip automatically when `.dark` toggles on `<html>`.",
          "With Tailwind v4 active, we replace the bare inline styles from Module 5 across Relay: responsive split panes (`grid gap-4 md:grid-cols-[240px_1fr]`), circular avatars (`aspect-square rounded-full object-cover ring-2 ring-border`), keyboard focus outlines (`focus-visible:ring-2`), validation states (`aria-[invalid=true]:border-rose-500`), screen-reader-only labels (`sr-only`), and `animate-pulse` loading skeletons.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("gpui-design-tokens", "Design Tokens & Tailwind-Inspired Flexbox Styling in GPUI (Rust)", [
          "GPUI borrows Tailwind's ergonomic utility-builder philosophy directly in Rust—without CSS files or a browser DOM. Every `div()` chains Taffy Flexbox and GPU draw methods like `.flex()`, `.gap(px(12.0))`, `.px(px(14.0))`, `.rounded(px(10.0))`, `.border_1()`, and `.bg(theme::surface_glass())`.",
          "Instead of scattering raw `rgb(0x...)` hex codes across `ThreadHeader`, `ProfileEditor`, and `ActivityBars`, centralize semantic `Rgba` helper functions inside **`gpui/src/theme.rs`** (`bg_space()`, `surface_glass()`, `border_astral()`, `accent_violet()`) so updating Relay's visual palette changes the entire native desktop app from one module.",
        ], undefined, { frontend: ["gpui"] }),
        codeBlock("Step 1: Define Relay's Tailwind v4 Tokens in frontend/src/index.css", "frontend/src/index.css", "css", `/* Tailwind CSS v4: single-line import + class-based dark variant (no tailwind.config.js) */
@import "tailwindcss";
@import "./styles/motion.css";
@custom-variant dark (&:is(.dark *));

/* Map CSS custom properties to semantic utilities (bg-card, text-foreground, border-border) */
@theme inline {
  --color-background: var(--background); --color-foreground: var(--foreground);
  --color-card: var(--card); --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-muted: var(--muted); --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
}

:root {
  --background: #f8fafc; --foreground: #0f172a; --card: #ffffff;
  --primary: #4f46e5; --primary-foreground: #ffffff;
  --muted: #f1f5f9; --muted-foreground: #475569; --border: #e2e8f0;
}
.dark {
  --background: #0b1120; --foreground: #f8fafc; --card: #111a2e;
  --primary: #6366f1; --primary-foreground: #ffffff;
  --muted: #1e293b; --muted-foreground: #94a3b8; --border: #1e293b;
}`, undefined, { frontend: WEB_FRONTENDS }),
        {
          type: "adaptiveCode", title: "Step 2: Apply Semantic Design Tokens to Relay's Components",
          description: "Upgrades Module 5's bare components with semantic tokens, focus rings, and consistent spacing.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `// React 19: replace Module 5's bare inline styles with Tailwind v4 semantic tokens & focus rings
export function StyledProfileField({ id, label, value, invalid, onChange }: {
  id: string; label: string; value: string; invalid?: boolean; onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      {/* Semantic \`text-foreground\` flips automatically between light & dark themes */}
      <label htmlFor={id} className="text-xs font-semibold text-foreground">{label}</label>
      {/* \`outline-hidden\` + \`focus-visible:ring-2\` keeps keyboard focus accessible; \`aria-[invalid=true]:\` styles errors */}
      <input
        id={id} value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
      />
    </div>
  );
}

// Circular profile avatar with \`aspect-square object-cover\` framing and semantic initials fallback
export function ProfileAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return avatarUrl ? (
    <img src={avatarUrl} alt={\`\${name} avatar\`} className="h-14 w-14 aspect-square shrink-0 rounded-full object-cover ring-2 ring-border" />
  ) : (
    <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary ring-2 ring-border">
      {name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
}

// Upgraded ActivityBars loading skeleton replacing plain <p>Loading...</p> with \`animate-pulse\`
export function ActivityBarSkeleton() {
  return <div className="h-36 rounded-xl border border-border bg-muted animate-pulse" aria-busy="true" />;
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/components/ProfileEditor.svelte",
              code: `<!-- Svelte 5 styled field using Tailwind v4 semantic tokens & aria-[invalid=true] -->
<script lang="ts">
  // $bindable() lets the parent form bind \`value\` two-way with \`bind:value\`
  let { id, label, value = $bindable(""), invalid = false }: { id: string; label: string; value: string; invalid?: boolean } = $props();
</script>
<div class="space-y-1">
  <!-- Semantic tokens adapt automatically when the root .dark class toggles -->
  <label for={id} class="text-xs font-semibold text-foreground">{label}</label>
  <!-- Tailwind v4 \`outline-hidden\` preserves forced-colors accessibility while showing a crisp ring -->
  <input
    {id} bind:value aria-invalid={invalid}
    class="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
  />
</div>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ProfileEditor.tsx",
              code: `// SolidJS 2 uses standard HTML \`class\` and \`for\` attributes directly with Tailwind v4 tokens
export function StyledProfileField(props: {
  id: string; label: string; value: string; invalid?: boolean; onChange: (v: string) => void;
}) {
  return (
    <div class="space-y-1">
      {/* Keep props accessed as \`props.label\` (never destructured) to preserve Solid signal reactivity */}
      <label for={props.id} class="text-xs font-semibold text-foreground">{props.label}</label>
      {/* \`aria-[invalid=true]:border-rose-500\` reflects validation state directly from the ARIA attribute */}
      <input
        id={props.id} value={props.value} aria-invalid={props.invalid} onInput={(e) => props.onChange(e.currentTarget.value)}
        class="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
      />
    </div>
  );
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/components/ProfileEditor.vue",
              code: `<!-- Vue 3.6 styled profile field with Tailwind v4 semantic tokens & defineModel() -->
<script setup lang="ts">
// Declare typed read-only props and a two-way v-model ref in two lines
defineProps<{ id: string; label: string; invalid?: boolean }>();
const model = defineModel<string>({ default: "" });
</script>
<template>
  <div class="space-y-1">
    <!-- Semantic \`text-foreground\` + \`border-border\` track :root / .dark CSS variables -->
    <label :for="id" class="text-xs font-semibold text-foreground">{{ label }}</label>
    <!-- Bind \`aria-invalid\` so Tailwind's \`aria-[invalid=true]:\` highlights invalid input borders -->
    <input
      :id="id" v-model="model" :aria-invalid="invalid"
      class="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
    />
  </div>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/profile-editor.component.ts",
              code: `// Angular 22 styled field using signal inputs/outputs + Tailwind v4 semantic tokens
import { Component, input, output } from "@angular/core";

@Component({
  selector: "app-styled-profile-field",
  // Standalone and OnPush by default in Angular 22; [attr.aria-invalid] drives Tailwind's error border
  template: \`<div class="space-y-1">
    <label [for]="id()" class="text-xs font-semibold text-foreground">{{ label() }}</label>
    <input
      [id]="id()" [value]="value()" [attr.aria-invalid]="invalid()"
      (input)="valueChange.emit($any($event.target).value)"
      class="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
    />
  </div>\`,
})
export class StyledProfileFieldComponent {
  // Signal inputs & typed output emitter replace legacy @Input() / @Output() decorators
  id = input.required<string>(); label = input.required<string>();
  value = input(""); invalid = input(false);
  valueChange = output<string>();
}`,
            },
            gpui: { label: "GPUI (Rust)", language: "rust", filename: "gpui/src/theme.rs", note: "Semantic Rgba palette tokens imported by every GPUI `Render` view.", code: gpuiThemeRaw.trim() },
          },
        },
      ],
      quiz: [
        quiz("Why register `--background` and `--card` inside Tailwind v4's `@theme inline` instead of hardcoding `bg-slate-900` on every component?", [
          "Because Tailwind v4 removed palette colors like slate",
          "Semantic tokens let one `.dark` class toggle restyle the entire app cleanly with zero component edits",
          "Hardcoded colors break database queries",
          "`@theme inline` loads Google Fonts automatically",
        ], 1, "Semantic design tokens decouple components from fixed palettes so light/dark mode and theme updates happen in one CSS file.", { frontend: WEB_FRONTENDS }),
        quiz("Why centralize `Rgba` helper functions inside `gpui/src/theme.rs` instead of writing `rgb(0x0f1228)` inside every `Render::render()` method?", [
          "Rust forbids hex literals in more than one file",
          "Semantic palette helpers let you adjust Relay's colors across every GPUI view from a single module with zero duplication",
          "GPUI refuses to compile without a file named `theme.rs`",
          "It automatically converts Rust structs into CSS stylesheets",
        ], 1, "Centralized semantic tokens keep native GPUI views visually cohesive and trivial to re-theme.", { frontend: ["gpui"] }),
        quiz("What core problem do **design tokens** solve in a growing multi-view app like Relay?", [
          "They replace authentication cookies",
          "They give surfaces, text, borders, and accents a single semantic source of truth so visual hierarchy stays consistent across every screen",
          "They eliminate the need for semantic HTML or layout sizing",
          "They speed up SQL full-text queries",
        ], 1, "Centralizing theme decisions into semantic tokens avoids scattered magic colors and makes visual updates effortless."),
        quiz("When styling editable profile pictures in Relay, why pair equal square dimensions (`aspect-square` / `object-cover`) with an initials fallback?", [
          "Non-square portraits stay centered without stretching or squishing, and accounts without an uploaded image still render a crisp circular avatar badge",
          "Browsers refuse to render rectangular JPEG files",
          "Initials fallbacks disable dark mode",
          "It automatically uploads the avatar to R2",
        ], 0, "Square cropping with `object-cover` prevents distortion on arbitrary user photos while initials guarantee clean fallback framing."),
      ],
    },
    {
      id: "l-7-2", slug: "advanced-css-selectors-surfaces", moduleId: "mod-07", number: "7.2",
      title: "Advanced Modern CSS: @container, :has(), group/peer & OKLCH",
      subtitle: "Master component-scoped `@container` queries, zero-JS `:has()` and `group`/`peer` selectors, perceptual OKLCH color mixing, glassmorphism, and overflow guards.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"], stackDimensions: ["frontend"],
      when: { frontend: WEB_FRONTENDS },
      walkthrough: {
        previousRecap: "In Lesson 7.1 we configured Tailwind CSS v4 semantic tokens and styled Relay's forms and stats.",
        buildGoal: "Apply modern CSS layout and state techniques—`@container` queries, `:has()`, `group-hover:`, `peer-focus:`, `color-mix(in oklch, ...)`, and `min-w-0` overflow guards—to Relay's chat rows, attachment cards, and group pickers.",
        milestoneAfter: "Relay's cards adapt to any container width, reveal hover/checked states with zero JavaScript, and render crisp translucent glass surfaces without layout overflow.",
        createdFiles: [],
        modifiedFiles: [
          file("frontend/src/index.css", "Adds OKLCH color-mix glassmorphism utility and tabular-nums helpers."),
          file("frontend/src/components/ThreadHeader.{uiExt}", "Applies @container attachment layouts, group-hover actions, and min-w-0 overflow protection."),
        ],
      },
      sections: [
        prose("modern-css-selectors", "Container Queries (`@container`), `:has()`, `group`/`peer` & Overflow Guards", [
          "Standard responsive breakpoints (`md:flex-row`) measure the entire browser **viewport** (the whole window)—breaking whenever an attachment card or audio player sits inside a narrow drawer on a wide desktop monitor. **`@container` queries** (`@container` on the parent, `@md:flex-row` on the child) adapt strictly to the component's *own* parent box width.",
          "Modern CSS selectors also replace boilerplate UI state with zero-JS styles: **`group-hover:`** reveals message reply/copy buttons when hovering a row, **`peer-focus:`** highlights a sibling label or icon when its input is focused, and the parent selector **`:has()`** (`has-[:checked]:border-primary has-[:checked]:bg-primary/10`) highlights a member-picker row whenever its nested checkbox is checked.",
          "Two subtle CSS layout rules prevent elements from ever popping out of bordered cards: always put **`min-w-0`** on flex/grid children containing long filenames or `<pre>` code blocks (flex items default to `min-width: auto`, refusing to shrink below content width!), and use **`overflow-x-clip`** on page wrappers so `position: sticky` headers stay working while blocking stray horizontal scrollbars.",
        ]),
        prose("oklch-glass", "Perceptual `oklch` Color Mixing & Glassmorphism", [
          "**OKLCH** (Lightness, Chroma, Hue) is a perceptually uniform CSS color space—unlike legacy RGB, blending two OKLCH colors never turns muddy gray in the middle. Combining **`color-mix(in oklch, var(--card) 78%, transparent)`** with **`backdrop-filter: blur(14px)`** creates crisp frosted-glass headers and drawers across light and dark themes.",
        ]),
        {
          type: "adaptiveCode", title: "Step 1: Add Zero-JS @container, group-hover & :has() Patterns",
          description: "Component-scoped responsiveness, hover reveals, parent checkbox selection, and `min-w-0` overflow protection.",
          dimension: "frontend",
          variants: {
            react: {
              label: "React 19", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              code: `// Modern CSS patterns: @container responsiveness, group-hover actions, :has() selection & min-w-0 safety
export function AttachmentCard({ filename, caption }: { filename: string; caption: string }) {
  return (
    /* \`@container\` scopes child \`@md:\` breakpoints to THIS card's width, not the browser viewport */
    <article className="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div className="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
        {/* \`min-w-0\` overrides flex's default min-width:auto so \`truncate\` ellipsizes long filenames cleanly */}
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs font-semibold">{filename}</p>
          <p className="truncate text-[11px] text-muted-foreground">{caption}</p>
        </div>
        {/* \`group-hover:\` reveals the button on row hover with zero JavaScript state */}
        <button className="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">Open</button>
      </div>
    </article>
  );
}

// Parent-aware :has() highlights the entire row whenever the nested checkbox is checked (zero JS!)
export function MemberPickRow({ handle, checked, onToggle }: { handle: string; checked: boolean; onToggle: () => void }) {
  return (
    <label className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
      <input type="checkbox" checked={checked} onChange={onToggle} className="peer accent-primary" />
      <span className="text-sm peer-checked:font-semibold">@{handle}</span>
    </label>
  );
}`,
            },
            svelte: {
              label: "Svelte 5", language: "svelte", filename: "frontend/src/components/ThreadHeader.svelte",
              code: `<!-- Svelte 5: @container responsiveness, group-hover action reveal & zero-JS :has() selection -->
<script lang="ts">
  // $bindable(false) lets the parent group modal read/write \`checked\` via bind:checked
  let { filename, caption, handle, checked = $bindable(false) }: { filename: string; caption: string; handle: string; checked: boolean } = $props();
</script>
<!-- @container adapts layout to THIS card's width; group unlocks group-hover on children -->
<article class="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
  <div class="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
    <!-- min-w-0 prevents long filenames from overflowing the bordered flex card -->
    <div class="min-w-0 flex-1">
      <p class="truncate font-mono text-xs font-semibold">{filename}</p>
      <p class="truncate text-[11px] text-muted-foreground">{caption}</p>
    </div>
    <button class="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">Open</button>
  </div>
</article>
<!-- :has(:checked) highlights the label border & tint automatically with zero JS class toggling -->
<label class="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
  <input type="checkbox" bind:checked class="peer accent-primary" />
  <span class="text-sm peer-checked:font-semibold">@{handle}</span>
</label>`,
            },
            solid: {
              label: "SolidJS 2", language: "tsx", filename: "frontend/src/components/ThreadHeader.tsx",
              code: `// SolidJS 2: @container card, group-hover reveal, :has() parent highlight & min-w-0 overflow guard
export function AttachmentCard(props: { filename: string; caption: string }) {
  return (
    /* @container measures this card's own width so it fits narrow sidebars cleanly */
    <article class="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div class="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
        {/* min-w-0 enables truncate ellipsis inside flex rows */}
        <div class="min-w-0 flex-1">
          <p class="truncate font-mono text-xs font-semibold">{props.filename}</p>
          <p class="truncate text-[11px] text-muted-foreground">{props.caption}</p>
        </div>
        <button class="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">Open</button>
      </div>
    </article>
  );
}
// CSS :has(:checked) + peer-checked highlight the selected member row without signal boilerplate
export function MemberPickRow(props: { handle: string; checked: boolean; onToggle: () => void }) {
  return (
    <label class="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
      <input type="checkbox" checked={props.checked} onChange={props.onToggle} class="peer accent-primary" />
      <span class="text-sm peer-checked:font-semibold">@{props.handle}</span>
    </label>
  );
}`,
            },
            vue: {
              label: "Vue 3.6", language: "html", filename: "frontend/src/components/ThreadHeader.vue",
              code: `<!-- Vue 3.6: @container card, group-hover actions, :has() checkbox highlight & min-w-0 safety -->
<script setup lang="ts">
// Typed props & custom toggle event for the group-member picker row
defineProps<{ filename: string; caption: string; handle: string; checked: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>
<template>
  <!-- @container switches flex direction based on card width; min-w-0 enables truncate -->
  <article class="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
    <div class="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
      <div class="min-w-0 flex-1">
        <p class="truncate font-mono text-xs font-semibold">{{ filename }}</p>
        <p class="truncate text-[11px] text-muted-foreground">{{ caption }}</p>
      </div>
      <button class="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">Open</button>
    </div>
  </article>
  <!-- :has(:checked) + peer-checked style checked rows purely in CSS -->
  <label class="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
    <input type="checkbox" :checked="checked" @change="emit('toggle')" class="peer accent-primary" />
    <span class="text-sm peer-checked:font-semibold">@{{ handle }}</span>
  </label>
</template>`,
            },
            angular: {
              label: "Angular 22", language: "typescript", filename: "frontend/src/components/thread-header.component.ts",
              code: `// Angular 22: @container attachment card, group-hover reveal & zero-JS :has() row styling
import { Component, input, output } from "@angular/core";

@Component({
  selector: "app-attachment-card",
  // Uses @container + min-w-0 for overflow safety and has-[:checked]: for zero-JS checkbox highlighting
  template: \`<article class="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div class="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <p class="truncate font-mono text-xs font-semibold">{{ filename() }}</p>
          <p class="truncate text-[11px] text-muted-foreground">{{ caption() }}</p>
        </div>
        <button class="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">Open</button>
      </div>
    </article>
    <label class="mt-2 flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
      <input type="checkbox" [checked]="checked()" (change)="toggle.emit()" class="peer accent-primary" />
      <span class="text-sm peer-checked:font-semibold">&#64;{{ handle() }}</span>
    </label>\`,
})
export class AttachmentCardComponent {
  // Signal inputs & output emitter (standalone + OnPush are default in Angular 22)
  filename = input.required<string>(); caption = input.required<string>();
  handle = input.required<string>(); checked = input(false);
  toggle = output<void>();
}`,
            },
            gpui: {
              label: "GPUI (Rust)", language: "rust", filename: "gpui/src/components/thread_header.rs",
              code: `// GPUI uses Taffy Flexbox builders (.flex(), .min_w_0(), .hover()) natively on the GPU
use gpui::{div, prelude::*, px, IntoElement};

// min_w_0() + flex_1() mirrors CSS flexbox overflow guards so long filenames stay inside card bounds
pub fn attachment_card(filename: &str, caption: &str) -> impl IntoElement {
    div().flex().items_center().justify_between().gap(px(8.0)).p(px(12.0)).rounded(px(12.0)).border_1()
        .child(div().min_w_0().flex_1().child(filename.to_string()).child(caption.to_string()))
}`,
            },
          },
        },
        table("Modern CSS Features That Eliminate JavaScript Boilerplate", ["CSS Feature", "Tailwind v4 Syntax", "Relay Use Case"], [
          ["Container Queries", "`@container` + `@md:flex-row`", "Attachment & Motion Lab cards adapting inside narrow panes"],
          ["Parent `:has()`", "`has-[:checked]:border-primary`", "Highlighting selected members in the 3+ group creator"],
          ["Group / Peer State", "`group-hover:opacity-100`, `peer-focus:`", "Revealing message actions & active search icons on hover/focus"],
          ["OKLCH Color Mix", "`color-mix(in oklch, var(--card) 78%, transparent)`", "Vivid frosted-glass headers & cards in light and dark themes"],
          ["Flex Shrink Guard", "`min-w-0` + `truncate`", "Stopping long URLs, OCR strings, and code blocks from overflowing borders"],
        ]),
      ],
      quiz: [
        quiz("Why do flex/grid children containing long filenames or `<pre>` blocks need `min-w-0` to avoid overflowing their bordered container?", [
          "Because browsers disable `border-radius` without `min-w-0`",
          "Flex and grid items default to `min-width: auto`, refusing to shrink narrower than their longest unbreakable content unless overridden",
          "`min-w-0` turns off Tailwind dark mode",
          "It forces GPU compositing on text nodes",
        ], 1, "Setting `min-w-0` lets flex/grid children shrink down to fit the container so `truncate` or `overflow-x-auto` can kick in cleanly."),
        quiz("When is a **`@container` query** (`@md:flex-row`) better than a standard viewport breakpoint (`md:flex-row`)?", [
          "When a reusable card or audio player may be placed inside a narrow sidebar or drawer even on a wide desktop monitor",
          "Only when targeting printers",
          "When you want to disable flexbox entirely",
          "Because viewport breakpoints are removed in Tailwind v4",
        ], 0, "Container queries respond to the component's own parent box width instead of the entire browser window."),
        quiz("How do CSS `:has(:checked)` and `color-mix(in oklch, ...)` improve Relay's styling?", [
          "`:has(:checked)` highlights a member-picker row purely in CSS with zero JS class toggling, and `oklch` mixes translucent surfaces smoothly without muddy RGB grays",
          "They compile TypeScript automatically inside CSS files",
          "They replace `fetch()` requests with CSS rules",
          "They require a heavy third-party JavaScript animation library",
        ], 0, "Modern CSS selectors eliminate UI boilerplate while perceptual OKLCH mixing keeps glass surfaces vivid across themes."),
      ],
    },
    {
      id: "l-7-3", slug: "complex-animations-from-scratch", moduleId: "mod-07", number: "7.3",
      title: "Complex Animations & Motion Systems From Scratch",
      subtitle: "Craft spring cubic-beziers, FLIP transitions, Houdini `@property` conic borders, staggered typing waves, and `prefers-reduced-motion` fallbacks.",
      durationMinutes: 16, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"], stackDimensions: [], embeddedLab: "animation-studio",
      when: { frontend: WEB_FRONTENDS },
      walkthrough: {
        previousRecap: "In Lesson 7.2 we added `@container` queries, `:has()`, `group`/`peer` states, and OKLCH glass surfaces.",
        buildGoal: "Create `frontend/src/styles/motion.css` hand-crafting Relay's spring `msg-pop-in` bubble animation, GPU `@property` border, staggered typing wave, and reduced-motion safeguards.",
        milestoneAfter: "Relay runs silky 60fps animations while respecting reduced-motion preferences—next, Module 8 builds group-wide search.",
        createdFiles: [file("frontend/src/styles/motion.css", "Spring keyframes, Houdini @property rotating border, typing waves, and reduced-motion rules.")],
        modifiedFiles: [file("frontend/src/components/ThreadHeader.{uiExt}", "Applies `.animate-msg-pop` to incoming message bubbles.")],
      },
      sections: [
        prose("motion-physics", "Spring Cubic-Beziers, FLIP, CSS Houdini `@property` & Accessibility", [
          "A **cubic-bezier easing curve** controls how an animation accelerates and decelerates over time; pushing `y1 > 1.0` in `cubic-bezier(0.34, 1.56, 0.64, 1)` creates a tactile **spring overshoot** for incoming `ThreadHeader` bubbles. The **FLIP** technique (**F**irst, **L**ast, **I**nvert, **P**lay) animates layout changes strictly with **GPU-composited** `transform` and `opacity`—moving layers on the graphics chip without forcing the browser to recalculate page layout (`top`, `height`, `margin`).",
          "Registering **`@property --wormhole-angle`** with `syntax: '<angle>'` lets the browser compositor smoothly interpolate rotating `conic-gradient` borders at 60fps with zero JavaScript. Always include **`@media (prefers-reduced-motion: reduce)`** so users with vestibular sensitivity get crisp, instant transitions.",
        ]),
        codeBlock("Step 1: Hand-Craft Relay's Motion System", "frontend/src/styles/motion.css", "css", `/* 1) Typed Houdini @property lets the compositor smoothly interpolate gradient angles */
@property --wormhole-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes wormhole-spin { to { --wormhole-angle: 360deg; } }

.wormhole-border {
  background: linear-gradient(var(--card), var(--card)) padding-box,
    conic-gradient(from var(--wormhole-angle), #6366f1, #06b6d4, #10b981, #f59e0b, #6366f1) border-box;
  border: 1.5px solid transparent; animation: wormhole-spin 5s linear infinite;
}

/* 2) GPU-composited spring message pop-in (y1 = 1.56 overshoot) */
@keyframes msg-pop-in {
  0% { opacity: 0; transform: translateY(12px) scale(0.97); }
  60% { opacity: 1; transform: translateY(-2px) scale(1.01); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
.animate-msg-pop { animation: msg-pop-in 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) both; }

/* 3) Staggered typing wave + OS prefers-reduced-motion accessibility guard */
@keyframes typing-wave { 0%, 60%, 100% { transform: translateY(0); opacity: 0.45; } 30% { transform: translateY(-5px); opacity: 1; } }
.animate-typing-dot { animation: typing-wave 1.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}`),
      ],
      quiz: [
        quiz("Why does CSS `@property` allow smooth animation of a `conic-gradient` angle?", ["It tells the browser the custom property's exact type (`<angle>`), so the engine can interpolate numeric degrees per frame", "It converts CSS gradients into WebGL shaders", "It forces software rendering on the CPU", "It disables Tailwind utility classes"], 0, "Without `@property`, custom properties are untyped strings that snap instantly instead of interpolating smoothly."),
        quiz("Why does the **FLIP** animation technique animate `transform` and `opacity` instead of `top`, `left`, or `height`?", ["`transform` and `opacity` are GPU-composited without forcing expensive browser layout recalculations every frame", "Browsers cannot animate `height` in CSS", "`transform` disables reduced-motion preferences", "Layout properties only work in Safari"], 0, "Staying on GPU-composited properties keeps chat bubble pop-ins and transitions locked at silky 60fps."),
        quiz("Why must production animations include an `@media (prefers-reduced-motion: reduce)` rule?", ["To speed up TypeScript compilation", "To respect users with vestibular sensitivity by replacing continuous or bouncy motion with crisp, minimal transitions", "Because browsers refuse to render keyframes without it", "To disable hover focus rings"], 1, "Respecting the OS reduced-motion preference is an essential accessibility safeguard for animated interfaces."),
      ],
    },
  ],
};
