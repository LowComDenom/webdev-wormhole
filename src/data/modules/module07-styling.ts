import type { CurriculumModule } from "../types";

export const module07: CurriculumModule = {
  id: "mod-07",
  number: 7,
  title: "Tailwind CSS & Complex Motion Systems From Scratch",
  shortTitle: "Styling & Motion",
  description:
    "Architect design tokens in Tailwind CSS v4 and craft spring curves, Houdini @property animated borders, typing waves, glassmorphism, and accessible reduced-motion states.",
  accent: "indigo",
  icon: "Sparkles",
  lessons: [
    {
      id: "l-7-1",
      slug: "tailwind-design-tokens",
      moduleId: "mod-07",
      number: "7.1",
      title: "Tailwind CSS v4 Architecture & Responsive Patterns",
      subtitle: "Build themeable semantic tokens, container queries, and state selectors without fighting CSS.",
      durationMinutes: 11,
      difficulty: "Beginner",
      relayFeatures: ["profiles", "direct-messages", "group-chats"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "tailwind-v4",
          heading: "Semantic Tokens Over Raw Color Literals",
          paragraphs: [
            "Instead of scattering `bg-slate-900 text-slate-100` across 40 components and breaking light mode, define semantic CSS variables (`--background`, `--card`, `--border`, `--primary`) and expose them to Tailwind v4 via `@theme inline`. Switching themes becomes a single class toggle on `<html>`.",
            "For chat panes that sit inside resizable sidebars or split screens, prefer `@container` queries (`@md:flex-row`) over viewport breakpoints so message cards respond to their actual parent width.",
          ],
        },
        {
          type: "code",
          title: "Semantic Tokens + Container Query Message Card",
          filename: "src/index.css",
          language: "css",
          code: `@import "tailwindcss";
@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-card: var(--card);
  --color-primary: var(--primary);
  --color-border: var(--border);
}

/* Container-aware attachment preview: stacks vertically inside narrow drawers */
/* Markup: <article class="@container rounded-xl border border-border bg-card p-3"> */
/*           <div class="flex flex-col @md:flex-row gap-3">...</div> */
/*         </article> */`,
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
      subtitle: "Hand-craft spring cubic-beziers, Houdini @property rotating conic borders, typing waves, and reduced-motion fallbacks.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats", "media-upload"],
      stackDimensions: [],
      embeddedLab: "animation-studio",
      sections: [
        {
          type: "prose",
          id: "motion-physics",
          heading: "Why Spring Curves Beat `ease-in-out`",
          paragraphs: [
            "Standard CSS gradients cannot animate their angle smoothly because the browser treats `conic-gradient(...)` as an opaque string. Registering a typed custom property with CSS Houdini `@property --wormhole-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }` unlocks GPU-accelerated 60fps rotating gradient borders with zero JavaScript.",
            "Always honor user accessibility preferences by wrapping motion overrides inside `@media (prefers-reduced-motion: reduce)`. Experiment with every parameter live in the Animation Studio Lab below!",
          ],
        },
        {
          type: "code",
          title: "CSS Houdini Border + Spring Message Pop-In + Reduced Motion",
          filename: "src/styles/motion.css",
          language: "css",
          code: `@property --wormhole-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes wormhole-spin {
  to { --wormhole-angle: 360deg; }
}

.wormhole-border {
  background:
    linear-gradient(var(--card), var(--card)) padding-box,
    conic-gradient(from var(--wormhole-angle), #6366f1, #06b6d4, #10b981, #f59e0b, #6366f1) border-box;
  border: 1.5px solid transparent;
  animation: wormhole-spin 5s linear infinite;
}

@keyframes msg-pop-in {
  0%   { opacity: 0; transform: translateY(12px) scale(0.97); }
  60%  { opacity: 1; transform: translateY(-2px) scale(1.01); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.animate-msg-pop {
  /* Overshoot bezier gives a crisp tactile spring */
  animation: msg-pop-in 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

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
