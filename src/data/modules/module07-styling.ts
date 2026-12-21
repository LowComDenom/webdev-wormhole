import type { CurriculumModule } from "../types";

export const module07: CurriculumModule = {
  id: "mod-07",
  number: 7,
  title: "Tailwind CSS & Complex Motion Systems From Scratch",
  shortTitle: "Styling & Motion",
  description:
    "Style Relay with Tailwind CSS v4 semantic design tokens, container queries, spring cubic-beziers, FLIP animations, CSS Houdini @property borders, glassmorphism, and reduced-motion accessibility.",
  accent: "indigo",
  icon: "Sparkles",
  lessons: [
    {
      id: "l-7-1",
      slug: "tailwind-design-tokens",
      moduleId: "mod-07",
      number: "7.1",
      title: "Tailwind CSS v4 Architecture & Responsive Patterns",
      subtitle:
        "Configure Relay's semantic design tokens via `@theme inline`, adapt cards with `@container` queries, and style states with `group`/`peer`/`:has()`.",
      durationMinutes: 12,
      difficulty: "Beginner",
      relayFeatures: ["profiles", "direct-messages", "group-chats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Module 6 we wired up secure image/audio uploads, HTTP 206 streaming, and Web Audio waveforms.",
        buildGoal:
          "Create `frontend/src/index.css` defining Relay's semantic light/dark CSS variables, Tailwind v4 `@theme inline` tokens, and container-query layout rules.",
        milestoneAfter:
          "Relay switches cleanly between dark and light themes with zero hardcoded colors and adapts attachment cards inside any sidebar or split pane.",
        createdFiles: [
          { path: "frontend/src/index.css", note: "Tailwind v4 entry, semantic color tokens, dark variant, and container queries." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "tailwind-v4",
          heading: "Semantic Tokens, `@container` Queries & CSS-Only State Selectors",
          paragraphs: [
            "Scattering raw utility literals like `bg-slate-900 text-slate-100` across 40 components breaks light mode and makes redesigns painful. Instead, define **semantic design tokens** (`--background`, `--card`, `--border`, `--primary`) in `:root` and `.dark`, then register them in Tailwind CSS v4 with **`@theme inline`**. Now `bg-card` and `border-border` automatically flip when `.dark` toggles on `<html>`.",
            "Viewport media queries (`md:flex-row`) check the entire browser window width—which breaks when an attachment card sits inside a narrow drawer on a wide monitor. **CSS `@container` queries** (`@container` on the parent + `@md:flex-row` on the child) respond to the component's *own* parent width instead.",
            "Modern Tailwind also eliminates tons of UI state JavaScript: **`group-hover:`** styles child buttons when a message row is hovered, **`peer-focus:`** styles sibling labels when an input is focused, and **`has-[:checked]:`** styles a parent card when a nested checkbox is checked.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Define Relay's Tailwind v4 Tokens & Container Rules",
          filename: "frontend/src/index.css",
          language: "css",
          code: `/* Tailwind v4 imports the entire engine in one CSS line (no tailwind.config.js needed) */
@import "tailwindcss";

/* Tell Tailwind's dark: variant to activate whenever an ancestor has class="dark" */
@custom-variant dark (&:is(.dark *));

/* Map semantic CSS variables to Tailwind utilities (bg-background, bg-card, border-border, etc.) */
@theme inline {
  --color-background: var(--background);
  --color-card: var(--card);
  --color-primary: var(--primary);
  --color-border: var(--border);
}

/* Light-mode token defaults */
:root {
  --background: #f8fafc;
  --card: #ffffff;
  --primary: #4f46e5;
  --border: #e2e8f0;
}

/* Dark-mode token overrides—one class toggle on <html> restyles the entire app */
.dark {
  --background: #0b1120;
  --card: #111a2e;
  --primary: #6366f1;
  --border: #1e293b;
}

/* Glassmorphism utility: blends translucent card color with a live backdrop blur */
.glass-panel {
  background: color-mix(in oklch, var(--card) 72%, transparent);
  backdrop-filter: blur(14px);
}

/* Example markup using @container + group-hover (zero JS needed for hover actions):
 * <article class="@container group rounded-xl border border-border bg-card p-3">
 *   <div class="flex flex-col @md:flex-row gap-3">
 *     <button class="opacity-0 group-hover:opacity-100 transition-opacity">Reply</button>
 *   </div>
 * </article>
 */`,
        },
      ],
      quiz: [
        {
          question: "When is a CSS `@container` query better than a viewport media query (`md:`)?",
          options: [
            "When changing the browser favicon",
            "When a component can live inside either a narrow sidebar or a wide main pane",
            "When optimizing SQLite indexes",
            "When hashing OAuth tokens",
          ],
          correctIndex: 1,
          explanation:
            "Container queries adapt layout based on the component's own parent width rather than the full browser window.",
        },
      ],
    },
    {
      id: "l-7-2",
      slug: "complex-animations-from-scratch",
      moduleId: "mod-07",
      number: "7.2",
      title: "Complex Animations & Styling From Scratch",
      subtitle:
        "Craft spring cubic-beziers, FLIP transitions, Houdini `@property` conic borders, staggered typing waves, and `prefers-reduced-motion` fallbacks.",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"],
      stackDimensions: [],
      embeddedLab: "animation-studio",
      walkthrough: {
        previousRecap:
          "In Lesson 7.1 we established Relay's semantic design tokens, dark mode, and container queries in `frontend/src/index.css`.",
        buildGoal:
          "Create `frontend/src/styles/motion.css` hand-crafting Relay's tactile message pop-in spring, GPU-accelerated `@property` gradient border, typing indicator wave, and reduced-motion safeguards.",
        milestoneAfter:
          "Relay feels fluid and alive at 60fps while staying accessible for users who prefer reduced motion—next, Module 8 builds our group-wide search algorithms.",
        createdFiles: [
          { path: "frontend/src/styles/motion.css", note: "Spring keyframes, Houdini @property rotating border, typing waves, and reduced-motion rules." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "motion-physics",
          heading: "Spring Cubic-Beziers, FLIP, CSS Houdini `@property` & Accessibility",
          paragraphs: [
            "Standard `ease-in-out` curves feel sluggish for chat bubbles. A **cubic-bezier curve** `cubic-bezier(x1, y1, x2, y2)` controls acceleration over time—pushing **`y1` above `1.0`** (such as `(0.34, 1.56, 0.64, 1)`) creates a crisp **spring overshoot** where new messages pop slightly past their resting position and settle back smoothly.",
            "When reordering or inserting messages smoothly without jarring jumps, the **FLIP technique** (**F**irst measure old position → **L**ast apply DOM change & measure new position → **I**nvert with `transform: translateY(delta)` → **P**lay transition back to `translateY(0)`) keeps layout animations strictly on GPU-composited `transform` and `opacity` properties.",
            "Normally CSS cannot smoothly animate a `conic-gradient` angle because custom variables are untyped strings. Registering a typed variable with **CSS Houdini `@property`** (`syntax: '<angle>'`) teaches the browser to interpolate numeric degrees at 60fps on the compositor thread with zero JavaScript! Always wrap global overrides in **`@media (prefers-reduced-motion: reduce)`** to respect vestibular accessibility settings.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Hand-Craft Relay's Motion System",
          filename: "frontend/src/styles/motion.css",
          language: "css",
          code: `/* 1) CSS Houdini @property registers --wormhole-angle as a numeric <angle> so the GPU can interpolate it */
@property --wormhole-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

/* Rotate the registered angle smoothly from 0deg to 360deg */
@keyframes wormhole-spin {
  to { --wormhole-angle: 360deg; }
}

/* Dual-background trick: solid card fills padding-box, rotating conic gradient paints ONLY the 1.5px border-box */
.wormhole-border {
  background:
    linear-gradient(var(--card), var(--card)) padding-box,
    conic-gradient(from var(--wormhole-angle), #6366f1, #06b6d4, #10b981, #f59e0b, #6366f1) border-box;
  border: 1.5px solid transparent;
  animation: wormhole-spin 5s linear infinite;
}

/* 2) Incoming chat bubble animation: transform + opacity stay 100% GPU-composited (no layout thrashing) */
@keyframes msg-pop-in {
  0%   { opacity: 0; transform: translateY(12px) scale(0.97); }
  60%  { opacity: 1; transform: translateY(-2px) scale(1.01); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.animate-msg-pop {
  /* y1 = 1.56 (> 1) creates tactile spring overshoot */
  animation: msg-pop-in 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

/* 3) Staggered 3-dot typing indicator wave (delay each dot by 140ms inline) */
@keyframes typing-wave {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
  30%           { transform: translateY(-5px); opacity: 1; }
}

.animate-typing-dot {
  animation: typing-wave 1.2s ease-in-out infinite;
}

/* 4) Accessibility guard: freeze animations cleanly when the user enables Reduce Motion in OS settings */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}`,
        },
      ],
      quiz: [
        {
          question: "Why does CSS `@property` allow smooth animation of a `conic-gradient` angle?",
          options: [
            "It tells the browser the custom property's exact type (`<angle>`), so the engine can interpolate numeric degrees per frame",
            "It converts CSS gradients into WebGL shaders",
            "It forces software rendering on the CPU",
            "It disables Tailwind utility classes",
          ],
          correctIndex: 0,
          explanation:
            "Without `@property`, custom properties are untyped strings that snap instantly instead of interpolating smoothly between keyframes.",
        },
      ],
    },
  ],
};
