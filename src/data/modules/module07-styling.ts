import type { CurriculumModule } from "../types";
import { codeBlock, file, prose, quiz } from "./dsl";

export const module07: CurriculumModule = {
  id: "mod-07", number: 7, title: "Tailwind CSS & Complex Motion Systems From Scratch", shortTitle: "Styling & Motion",
  description: "Style Relay with Tailwind CSS v4 semantic design tokens, container queries, spring cubic-beziers, FLIP animations, CSS Houdini @property borders, and reduced-motion accessibility.",
  accent: "indigo", icon: "Sparkles",
  lessons: [
    {
      id: "l-7-1", slug: "tailwind-design-tokens", moduleId: "mod-07", number: "7.1",
      title: "Tailwind CSS v4 Architecture & Responsive Patterns",
      subtitle: "Configure Relay's semantic design tokens via `@theme inline`, adapt cards with `@container` queries, and style states with `group`/`peer`/`:has()`.",
      durationMinutes: 11, difficulty: "Beginner",
      relayFeatures: ["profiles", "direct-messages", "group-chats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Module 6 we wired up secure media uploads, HTTP 206 streaming, and Web Audio waveforms.",
        buildGoal: "Create `frontend/src/index.css` defining Relay's light/dark CSS variables, Tailwind v4 `@theme inline` tokens, and container-query rules.",
        milestoneAfter: "Relay switches seamlessly between dark and light themes and adapts attachment cards inside any pane width.",
        createdFiles: [file("frontend/src/index.css", "Tailwind v4 entry, semantic color tokens, dark variant, and container queries.")],
      },
      sections: [
        prose("tailwind-v4", "Semantic Tokens, `@container` Queries & CSS-Only State Selectors", [
          "Define **semantic design tokens** (`--background`, `--card`, `--border`, `--primary`) in `:root` and `.dark`, and map them in Tailwind CSS v4 with **`@theme inline`** so toggling `.dark` restyles every component automatically.",
          "**`@container` queries** (`@container` + `@md:flex-row`) adapt cards to their *parent* width instead of the full browser viewport, while **`group-hover:`**, **`peer-focus:`**, and **`has-[:checked]:`** eliminate JS state for hover and selection styles.",
        ]),
        codeBlock("Step 1: Define Relay's Tailwind v4 Tokens & Container Rules", "frontend/src/index.css", "css", `/* Tailwind v4 single-line entry + semantic light/dark design tokens */
@import "tailwindcss";
@import "./styles/motion.css";
@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background); --color-card: var(--card);
  --color-primary: var(--primary); --color-border: var(--border);
}
:root { --background: #f8fafc; --card: #ffffff; --primary: #4f46e5; --border: #e2e8f0; }
.dark { --background: #0b1120; --card: #111a2e; --primary: #6366f1; --border: #1e293b; }
.glass-panel { background: color-mix(in oklch, var(--card) 78%, transparent); backdrop-filter: blur(14px); }`),
      ],
      quiz: [quiz("When is a CSS `@container` query better than a viewport media query (`md:`)?", ["When changing the browser favicon", "When a component can live inside either a narrow sidebar or a wide main pane", "When optimizing SQLite indexes", "When hashing OAuth tokens"], 1, "Container queries adapt layout based on the component's own parent width rather than the full browser window.")],
    },
    {
      id: "l-7-2", slug: "complex-animations-from-scratch", moduleId: "mod-07", number: "7.2",
      title: "Complex Animations & Styling From Scratch",
      subtitle: "Craft spring cubic-beziers, FLIP transitions, Houdini `@property` conic borders, staggered typing waves, and `prefers-reduced-motion` fallbacks.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"], stackDimensions: [], embeddedLab: "animation-studio",
      walkthrough: {
        previousRecap: "In Lesson 7.1 we established Relay's semantic design tokens and container queries in `frontend/src/index.css`.",
        buildGoal: "Create `frontend/src/styles/motion.css` hand-crafting Relay's spring pop-in, GPU `@property` border, typing wave, and reduced-motion safeguards.",
        milestoneAfter: "Relay runs silky 60fps animations while respecting reduced-motion preferences—next, Module 8 builds group-wide search.",
        createdFiles: [file("frontend/src/styles/motion.css", "Spring keyframes, Houdini @property rotating border, typing waves, and reduced-motion rules.")],
      },
      sections: [
        prose("motion-physics", "Spring Cubic-Beziers, FLIP, CSS Houdini `@property` & Accessibility", [
          "Pushing `y1 > 1.0` in `cubic-bezier(0.34, 1.56, 0.64, 1)` creates a tactile **spring overshoot**. The **FLIP** technique (**F**irst, **L**ast, **I**nvert, **P**lay) animates layout changes strictly on GPU-composited `transform` and `opacity`.",
          "Registering **`@property --wormhole-angle`** with `syntax: '<angle>'` lets the GPU smoothly interpolate rotating `conic-gradient` borders with zero JavaScript. Always include **`@media (prefers-reduced-motion: reduce)`** for vestibular accessibility.",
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
