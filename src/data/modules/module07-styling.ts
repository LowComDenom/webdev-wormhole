import type { CurriculumModule } from "../types";
import { codeBlock, file, prose, quiz, table } from "./dsl";

export const module07: CurriculumModule = {
  id: "mod-07", number: 7, title: "Tailwind CSS & Complex Motion Systems From Scratch", shortTitle: "Styling & Motion",
  description: "Transform Relay's bare Module 5 components into a polished dark/light UI using Tailwind CSS v4 semantic tokens, responsive layouts, @container queries, :has()/group/peer selectors, OKLCH glass surfaces, and hand-crafted GPU animations.",
  accent: "indigo", icon: "Sparkles",
  lessons: [
    {
      id: "l-7-1", slug: "tailwind-design-tokens", moduleId: "mod-07", number: "7.1",
      title: "Tailwind CSS v4 Fundamentals, Tokens & Responsive Styling",
      subtitle: "Learn what Tailwind CSS is, configure semantic light/dark design tokens via `@theme inline`, and style Relay's bare Module 5 components.",
      durationMinutes: 14, difficulty: "Beginner",
      relayFeatures: ["profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Modules 5–6 we built Relay's UI components with plain HTML/minimal CSS and wired up media uploads and waveforms—now we bring the interface to life with Tailwind CSS v4.",
        buildGoal: "Create `frontend/src/index.css` with Tailwind v4 semantic light/dark tokens and upgrade Relay's bare `ProfileEditor`, `ActivityBars`, and `App` shell with responsive layout, accessible focus rings, and loading skeletons.",
        milestoneAfter: "Relay switches seamlessly between dark and light themes with zero hardcoded colors and responsive multi-pane layouts.",
        createdFiles: [file("frontend/src/index.css", "Tailwind v4 entry, semantic color tokens, dark variant, and OKLCH glass surface.")],
        modifiedFiles: [
          file("frontend/src/components/ProfileEditor.{uiExt}", "Adds Tailwind spacing, focus rings, aria-invalid states, and dark-mode contrast."),
          file("frontend/src/components/ActivityBars.{uiExt}", "Adds responsive card framing, rounded bars, smooth height transitions, and pulse skeletons."),
        ],
      },
      sections: [
        prose("what-is-tailwind", "What Is Tailwind CSS?", [
          "**Tailwind CSS** is a utility-first CSS framework. Instead of inventing hundreds of custom class names (`.chat-sidebar-header-v2`) across scattered stylesheets, you compose small, single-purpose utility classes directly in your markup (`flex`, `gap-3`, `rounded-xl`, `px-4`, `text-sm`) that map 1-to-1 to a consistent design scale.",
          "Tailwind runs strictly at **build time** (zero runtime JavaScript overhead) and automatically tree-shakes every unused class so production bundles stay tiny (~10 KB gzipped). In **Tailwind CSS v4**, the old `tailwind.config.js` file is gone: everything lives natively in CSS via `@import \"tailwindcss\";` and `@theme inline`.",
        ]),
        prose("tailwind-v4-tokens", "Semantic Design Tokens, Responsive Grids & Accessible Form States", [
          "Define **semantic CSS variables** (`--background`, `--card`, `--border`, `--primary`, `--muted-foreground`) in `:root` and `.dark`, then register them inside `@theme inline`. Now `bg-card` and `border-border` flip automatically when `.dark` toggles on `<html>`.",
          "With Tailwind v4 active, we replace the bare inline styles from Module 5 across Relay: responsive split panes (`grid gap-4 md:grid-cols-[240px_1fr]`), keyboard focus outlines (`focus-visible:ring-2`), validation states (`aria-[invalid=true]:border-rose-500`), screen-reader-only labels (`sr-only`), and `animate-pulse` loading skeletons.",
        ]),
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
}`),
        codeBlock("Step 2: Upgrade Module 5's Bare ProfileEditor & ActivityBars with Tailwind v4", "frontend/src/components/ProfileEditor.tsx", "tsx", `// Replacing Module 5's bare inline styles with semantic tokens, focus rings & aria-invalid states
export function StyledProfileField({ id, label, value, invalid, onChange }: {
  id: string; label: string; value: string; invalid?: boolean; onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-semibold text-foreground">{label}</label>
      <input
        id={id}
        value={value}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:border-rose-500"
      />
    </div>
  );
}

// Upgraded ActivityBars skeleton + responsive bar transitions (replacing plain <p>Loading...</p>)
export function ActivityBarSkeleton() {
  return <div className="h-36 rounded-xl border border-border bg-muted animate-pulse" aria-busy="true" />;
}`),
      ],
      quiz: [quiz("Why register `--background` and `--card` inside Tailwind v4's `@theme inline` instead of hardcoding `bg-slate-900` on every component?", [
        "Because Tailwind v4 removed palette colors like slate",
        "Semantic tokens let one `.dark` class toggle restyle the entire app cleanly with zero component edits",
        "Hardcoded colors break SQLite queries",
        "`@theme inline` loads Google Fonts automatically",
      ], 1, "Semantic design tokens decouple components from fixed palettes so light/dark mode and theme updates happen in one CSS file.")],
    },
    {
      id: "l-7-2", slug: "advanced-css-selectors-surfaces", moduleId: "mod-07", number: "7.2",
      title: "Advanced Modern CSS: @container, :has(), group/peer & OKLCH",
      subtitle: "Master component-scoped `@container` queries, zero-JS `:has()` and `group`/`peer` selectors, perceptual OKLCH color mixing, glassmorphism, and overflow guards.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"], stackDimensions: [],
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
          "Viewport breakpoints (`md:flex-row`) measure the entire browser window—breaking whenever an attachment card or audio player sits inside a narrow drawer on a wide desktop monitor. **`@container` queries** (`@container` on the parent, `@md:flex-row` on the child) adapt strictly to the component's *own* parent width.",
          "Modern CSS selectors also replace boilerplate React/Vue UI state with zero-JS styles: **`group-hover:`** reveals message reply/copy buttons when hovering a row, **`peer-focus:`** highlights a sibling label or icon when its input is focused, and the parent selector **`:has()`** (`has-[:checked]:border-primary has-[:checked]:bg-primary/10`) highlights a member-picker row whenever its nested checkbox is checked.",
          "Two subtle CSS layout rules prevent elements from ever popping out of bordered cards: always put **`min-w-0`** on flex/grid children containing long filenames or `<pre>` code blocks (flex items default to `min-width: auto`, refusing to shrink below content width!), and use **`overflow-x-clip`** on page wrappers so `position: sticky` headers stay working while blocking stray horizontal scrollbars.",
        ]),
        prose("oklch-glass", "Perceptual `oklch` Color Mixing & Glassmorphism", [
          "Blending colors in legacy RGB produces muddy grays in the middle. Modern CSS **`color-mix(in oklch, var(--card) 78%, transparent)`** mixes in perceptual OKLCH space so translucent surfaces stay vivid in both light and dark modes. Pairing it with **`backdrop-filter: blur(14px)`** creates crisp frosted-glass headers and drawers.",
        ]),
        codeBlock("Step 1: Add OKLCH Glass Surfaces & Zero-JS Modern CSS Patterns", "frontend/src/components/ThreadHeader.tsx", "tsx", `// Modern CSS patterns: @container responsiveness, group-hover actions, :has() selection & min-w-0 safety
export function AttachmentCard({ filename, caption }: { filename: string; caption: string }) {
  return (
    /* @container lets children respond to THIS card's width, not the browser viewport */
    <article className="@container group rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/60">
      <div className="flex flex-col @md:flex-row @md:items-center justify-between gap-2">
        {/* min-w-0 allows truncate to ellipsis long filenames inside flex rows without overflowing */}
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs font-semibold">{filename}</p>
          <p className="truncate text-[11px] text-muted-foreground">{caption}</p>
        </div>
        {/* group-hover reveals action button with zero React hover state */}
        <button className="shrink-0 rounded-md border border-border px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
          Open
        </button>
      </div>
    </article>
  );
}

// Parent-aware :has() highlights the entire row when the nested checkbox is checked (zero JS!)
export function MemberPickRow({ handle, checked, onToggle }: { handle: string; checked: boolean; onToggle: () => void }) {
  return (
    <label className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10">
      <input type="checkbox" checked={checked} onChange={onToggle} className="peer accent-primary" />
      <span className="text-sm peer-checked:font-semibold">@{handle}</span>
    </label>
  );
}`),
        table("Modern CSS Features That Eliminate JavaScript Boilerplate", ["CSS Feature", "Tailwind v4 Syntax", "Relay Use Case"], [
          ["Container Queries", "`@container` + `@md:flex-row`", "Attachment & Motion Lab cards adapting inside narrow panes"],
          ["Parent `:has()`", "`has-[:checked]:border-primary`", "Highlighting selected members in the 3+ group creator"],
          ["Group / Peer State", "`group-hover:opacity-100`, `peer-focus:`", "Revealing message actions & active search icons on hover/focus"],
          ["OKLCH Color Mix", "`color-mix(in oklch, var(--card) 78%, transparent)`", "Vivid frosted-glass headers & cards in light and dark themes"],
          ["Flex Shrink Guard", "`min-w-0` + `truncate`", "Stopping long URLs, OCR strings, and code blocks from overflowing borders"],
        ]),
      ],
      quiz: [quiz("Why do flex/grid children containing long filenames or `<pre>` blocks need `min-w-0` to avoid overflowing their bordered container?", [
        "Because browsers disable `border-radius` without `min-w-0`",
        "Flex and grid items default to `min-width: auto`, refusing to shrink narrower than their longest unbreakable content unless overridden",
        "`min-w-0` turns off Tailwind dark mode",
        "It forces GPU compositing on text nodes",
      ], 1, "Setting `min-w-0` lets flex/grid children shrink down to fit the container so `truncate` or `overflow-x-auto` can kick in cleanly.")],
    },
    {
      id: "l-7-3", slug: "complex-animations-from-scratch", moduleId: "mod-07", number: "7.3",
      title: "Complex Animations & Motion Systems From Scratch",
      subtitle: "Craft spring cubic-beziers, FLIP transitions, Houdini `@property` conic borders, staggered typing waves, and `prefers-reduced-motion` fallbacks.",
      durationMinutes: 16, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"], stackDimensions: [], embeddedLab: "animation-studio",
      walkthrough: {
        previousRecap: "In Lesson 7.2 we added `@container` queries, `:has()`, `group`/`peer` states, and OKLCH glass surfaces.",
        buildGoal: "Create `frontend/src/styles/motion.css` hand-crafting Relay's spring `msg-pop-in` bubble animation, GPU `@property` border, staggered typing wave, and reduced-motion safeguards.",
        milestoneAfter: "Relay runs silky 60fps animations while respecting reduced-motion preferences—next, Module 8 builds group-wide search.",
        createdFiles: [file("frontend/src/styles/motion.css", "Spring keyframes, Houdini @property rotating border, typing waves, and reduced-motion rules.")],
        modifiedFiles: [file("frontend/src/components/ThreadHeader.{uiExt}", "Applies `.animate-msg-pop` to incoming message bubbles.")],
      },
      sections: [
        prose("motion-physics", "Spring Cubic-Beziers, FLIP, CSS Houdini `@property` & Accessibility", [
          "Pushing `y1 > 1.0` in `cubic-bezier(0.34, 1.56, 0.64, 1)` creates a tactile **spring overshoot** for incoming `ThreadHeader` message bubbles. The **FLIP** technique (**F**irst, **L**ast, **I**nvert, **P**lay) animates layout changes strictly on GPU-composited `transform` and `opacity`—avoiding expensive layout thrashing (`top`, `height`, `margin`).",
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
      quiz: [quiz("Why does CSS `@property` allow smooth animation of a `conic-gradient` angle?", ["It tells the browser the custom property's exact type (`<angle>`), so the engine can interpolate numeric degrees per frame", "It converts CSS gradients into WebGL shaders", "It forces software rendering on the CPU", "It disables Tailwind utility classes"], 0, "Without `@property`, custom properties are untyped strings that snap instantly instead of interpolating smoothly.")],
    },
  ],
};
