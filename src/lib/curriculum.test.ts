import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALL_LESSONS,
  MODULES,
  TOTAL_CURRICULUM_MINUTES,
  formatDuration,
  getLessonBySlug,
  getNextPrevLesson,
  getVisibleLessons,
  getVisibleModuleLessons,
  matchesStack,
} from "@/data/curriculum";
import { buildRelayTreeForLesson, type TreeNode } from "@/data/projectTree";
import {
  DEFAULT_STACK,
  type BackendPath,
  type DatabasePath,
  type FrontendPath,
  type PackageManagerPath,
  type ShellPath,
  type StackSelection,
} from "@/context/StackContext";

const collectPaths = (node: TreeNode, out: string[] = []): string[] => {
  if (node.kind === "file") out.push(node.path);
  else for (const child of node.children) collectPaths(child, out);
  return out;
};

const renderVisibleLessonText = (slug: string, stack: StackSelection): string => {
  const lesson = getLessonBySlug(slug);
  if (!lesson) throw new Error(`Missing lesson ${slug}`);
  const sections = lesson.sections
    .filter((s) => matchesStack(s.when, stack))
    .map((s) => {
      if (s.type === "adaptiveCode") {
        const variant = s.dimension === "frontend"
          ? s.variants[stack.frontend]
          : s.dimension === "backend"
            ? s.variants[stack.backend]
            : s.dimension === "shell"
              ? s.variants[stack.shell]
              : s.dimension === "packageManager"
                ? s.variants[stack.packageManager]
                : s.variants[stack.database];
        return { title: s.title, description: s.description, variant };
      }
      return s;
    });
  const quiz = lesson.quiz.filter((q) => matchesStack(q.when, stack));
  return JSON.stringify({ sections, quiz });
};

describe("curriculum integrity", () => {
  it("contains 10 modules, unique lessons, and accurate total duration estimates", () => {
    expect(MODULES).toHaveLength(10);
    expect(ALL_LESSONS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ALL_LESSONS.map((l) => l.slug)).size).toBe(ALL_LESSONS.length);
    expect(TOTAL_CURRICULUM_MINUTES).toBeGreaterThan(360);
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(135)).toBe("2h 15m");
  });

  it("provides all required stack variants on every adaptiveCode block", () => {
    const expected = {
      frontend: ["angular", "gpui", "react", "solid", "svelte", "vue"],
      backend: ["express", "none"],
      database: ["drizzle", "postgres", "sqlite"],
      shell: ["bash", "powershell"],
      packageManager: ["bun", "npm", "pnpm"],
    };
    for (const lesson of ALL_LESSONS) {
      for (const s of lesson.sections) {
        if (s.type === "adaptiveCode") expect(Object.keys(s.variants).sort()).toEqual(expected[s.dimension]);
      }
    }
  });

  it("has at least 3 valid 4-option quiz questions on every lesson", () => {
    for (const l of ALL_LESSONS) {
      expect(l.quiz.length, `${l.slug} raw quiz length`).toBeGreaterThanOrEqual(3);
      for (const q of l.quiz) {
        expect(q.options.length, `${l.slug} -> "${q.question}" options`).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.trim().length, `${l.slug} explanation`).toBeGreaterThan(10);
      }
    }
  });

  it("stays up to date with Angular 22 and Prisma 7 contemporary standards", () => {
    const serialized = JSON.stringify(ALL_LESSONS);
    for (const forbidden of ["Angular 19", "ReactiveFormsModule", "prisma-client-js", "parsed.error.flatten()", "await db.transaction(", "FormEvent", "bg-gradient-to-", "react-router-dom"]) {
      expect(serialized).not.toContain(forbidden);
    }
    for (const required of ["@angular/forms/signals", "profileForm().valid()", "z.flattenError(", "await db.batch([", "prisma.config.ts", 'provider = \\"prisma-client\\"']) {
      expect(serialized).toContain(required);
    }
    const angularSnippets = ALL_LESSONS
      .flatMap((l) => l.sections.filter((s) => s.type === "adaptiveCode" && s.dimension === "frontend").map((s) => (s.type === "adaptiveCode" && s.dimension === "frontend" ? s.variants.angular : null)))
      .filter(Boolean);
    expect(angularSnippets.length).toBeGreaterThanOrEqual(7);
    for (const s of angularSnippets) {
      expect(s?.label).toBe("Angular 22");
      expect(s?.code).not.toContain("standalone: true");
    }
  });

  it("includes explicit Relay walkthrough progression and 1-to-1 disk alignment", () => {
    let prev = 0;
    for (const l of getVisibleLessons(DEFAULT_STACK)) {
      expect(l.walkthrough.buildGoal.length).toBeGreaterThan(20);
      expect(l.walkthrough.milestoneAfter.length).toBeGreaterThan(20);
      expect(l.walkthrough.createdFiles.length + (l.walkthrough.modifiedFiles?.length ?? 0)).toBeGreaterThan(0);
      const snap = buildRelayTreeForLesson(l.slug, DEFAULT_STACK);
      expect(snap.filesSoFar).toBeGreaterThanOrEqual(prev);
      prev = snap.filesSoFar;
    }

    const angularTree = buildRelayTreeForLesson("contemporary-reactivity-patterns", { ...DEFAULT_STACK, frontend: "angular", backend: "express", database: "drizzle" });
    expect(angularTree.activeFiles.map((f) => f.path)).toContain("frontend/src/components/thread-header.component.ts");

    const relayRoot = path.resolve(process.cwd(), "relay");
    const lastSlug = ALL_LESSONS[ALL_LESSONS.length - 1].slug;
    for (const stack of [
      DEFAULT_STACK,
      { ...DEFAULT_STACK, frontend: "gpui" as const },
      { ...DEFAULT_STACK, shell: "powershell" as const },
    ]) {
      const files = collectPaths(buildRelayTreeForLesson(lastSlug, stack).root);
      if (stack.frontend === "gpui") {
        expect(files.some((p) => p.startsWith("gpui/"))).toBe(true);
        expect(files.some((p) => p.startsWith("frontend/"))).toBe(false);
      } else {
        expect(files.some((p) => p.startsWith("frontend/"))).toBe(true);
        expect(files.some((p) => p.startsWith("gpui/"))).toBe(false);
      }
      if (stack.shell === "powershell") {
        expect(files).toContain("backend/scripts/test-auth-profile.ps1");
        expect(files).toContain("backend/scripts/test-messaging-idor.ps1");
        expect(files.some((p) => p.endsWith(".sh"))).toBe(false);
      } else {
        expect(files).toContain("backend/scripts/test-auth-profile.sh");
        expect(files).toContain("backend/scripts/test-messaging-idor.sh");
        expect(files.some((p) => p.endsWith(".ps1"))).toBe(false);
      }
      for (const rel of files) expect(fs.existsSync(path.join(relayRoot, rel)), `Expected relay/${rel}`).toBe(true);
    }
  });

  it("thoroughly defines TypeScript generics and robustly comments every code block across the course", () => {
    const tsLesson = ALL_LESSONS.find((l) => l.slug === "typescript-essentials");
    expect(tsLesson?.sections.find((s) => s.type === "prose" && s.id === "ts-generics")).toBeDefined();

    const isCommentLine = (line: string) => /^\s*(\/\/|\/\*|\*|--|<!--|#|\{\/\*)/.test(line) || /\s(\/\/|--|<!--|#)\s/.test(line);
    const checkComments = (code: string, label: string) => {
      const nonEmpty = code.split("\n").filter((x) => x.trim().length > 0);
      const commentCount = nonEmpty.filter(isCommentLine).length;
      const minRequired = nonEmpty.length >= 8 ? 3 : 1;
      expect(commentCount, `${label} has ${commentCount}/${nonEmpty.length} comment lines (expected >= ${minRequired})`).toBeGreaterThanOrEqual(minRequired);
    };

    for (const l of ALL_LESSONS) {
      for (const s of l.sections) {
        if (s.type === "code") {
          // Strict package.json files cannot contain comments; all other code blocks must meet comment-density thresholds
          if (!s.filename.endsWith("package.json")) checkComments(s.code, `${l.slug} -> ${s.filename}`);
        } else if (s.type === "adaptiveCode") for (const [k, v] of Object.entries(s.variants)) checkComments(v.code, `${l.slug} -> ${s.title} [${k}]`);
        else if (s.type === "callout" && s.codeExample) checkComments(s.codeExample.code, `${l.slug} -> callout`);
      }
    }

    // Verify Lesson 3.4 (curl API testing scripts) adapts across backend (:8787 vs :3000) and shell (.sh vs .ps1)
    const curlLesson = getLessonBySlug("curl-api-testing-scripts");
    expect(curlLesson?.moduleId).toBe("mod-03");
    expect(curlLesson?.walkthrough.createdFiles.map((f) => f.path)).toEqual([
      "backend/scripts/test-auth-profile.{shellExt}",
      "backend/scripts/test-messaging-idor.{shellExt}",
    ]);
    const curlBashNone = renderVisibleLessonText("curl-api-testing-scripts", DEFAULT_STACK);
    expect(curlBashNone).toContain("http://localhost:8787");
    expect(curlBashNone).toContain("set -euo pipefail");
    expect(curlBashNone).toContain("chmod +x");
    expect(curlBashNone).not.toContain("curl.exe");
    expect(curlBashNone).not.toContain("ConvertFrom-Json");

    const curlBashExpress = renderVisibleLessonText("curl-api-testing-scripts", { ...DEFAULT_STACK, backend: "express" });
    expect(curlBashExpress).toContain("http://localhost:3000");

    const curlPwshNone = renderVisibleLessonText("curl-api-testing-scripts", { ...DEFAULT_STACK, shell: "powershell" });
    expect(curlPwshNone).toContain("curl.exe");
    expect(curlPwshNone).toContain("ConvertFrom-Json");
    expect(curlPwshNone).toContain("test-auth-profile.ps1");
    expect(curlPwshNone).toContain("Invoke-RestMethod");
    expect(curlPwshNone).not.toContain("chmod +x");
    expect(curlPwshNone).not.toContain("#!/usr/bin/env bash");
    expect(curlPwshNone).not.toContain("set -euo pipefail");

    const curlPwshExpress = renderVisibleLessonText("curl-api-testing-scripts", { ...DEFAULT_STACK, backend: "express", shell: "powershell" });
    expect(curlPwshExpress).toContain("-BaseUrl http://localhost:3000");
    expect(curlPwshExpress).toContain("curl.exe");
  });

  it("keeps displayed prose, code, callouts, quizzes, and visible lessons strictly consistent across all 216 stack combinations", () => {
    const frontends: FrontendPath[] = ["react", "svelte", "solid", "vue", "angular", "gpui"];
    const backends: BackendPath[] = ["none", "express"];
    const databases: DatabasePath[] = ["sqlite", "drizzle", "postgres"];
    const shells: ShellPath[] = ["bash", "powershell"];
    const packageManagers: PackageManagerPath[] = ["npm", "pnpm", "bun"];

    // Verify exact Module 1 order & file ownership (.gitignore + package.json in 1.2, tsconfig.json in 1.3)
    expect(MODULES[0].lessons.map((l) => `${l.number} ${l.title}`)).toEqual([
      "1.1 The Relay Fullstack Architecture",
      "1.2 Getting Started with Relay",
      "1.3 TypeScript Essentials for Fullstack Apps",
      "1.4 Node.js Fundamentals & the Edge Bridge",
    ]);
    expect(getLessonBySlug("getting-started-with-relay")?.walkthrough.createdFiles.map((f) => f.path)).toEqual([
      ".gitignore",
      "backend/package.json",
    ]);
    expect(getLessonBySlug("typescript-essentials")?.walkthrough.createdFiles.map((f) => f.path)).toContain("backend/tsconfig.json");

    for (const frontend of frontends) {
      for (const backend of backends) {
        for (const database of databases) {
          for (const shell of shells) {
            for (const packageManager of packageManagers) {
              const stack: StackSelection = { ...DEFAULT_STACK, frontend, backend, database, shell, packageManager };
              const visible = getVisibleLessons(stack);
              expect(visible.length).toBeGreaterThanOrEqual(28);
              for (const mod of MODULES) {
                expect(getVisibleModuleLessons(mod, stack).length, `${mod.id} on ${frontend}/${backend}/${database}/${shell}/${packageManager}`).toBeGreaterThan(0);
              }
              for (const l of visible) {
                const visibleProse = l.sections.filter((s) => s.type === "prose" && matchesStack(s.when, stack));
                const visibleQuiz = l.quiz.filter((q) => matchesStack(q.when, stack));
                expect(visibleProse.length, `${l.slug} prose on ${frontend}/${backend}/${database}/${shell}/${packageManager}`).toBeGreaterThan(0);
                expect(visibleQuiz.length, `${l.slug} quiz on ${frontend}/${backend}/${database}/${shell}/${packageManager}`).toBeGreaterThanOrEqual(3);
                const { prev, next } = getNextPrevLesson(l.slug, stack);
                if (prev) expect(matchesStack(prev.when, stack)).toBe(true);
                if (next) expect(matchesStack(next.when, stack)).toBe(true);
              }
            }
          }
        }
      }
    }

    // React + No Framework + SQLite (default)
    const reactStack: StackSelection = DEFAULT_STACK;
    const reactVisibleSlugs = getVisibleLessons(reactStack).map((l) => l.slug);
    expect(reactVisibleSlugs).toContain("frontend-local-dev");
    expect(reactVisibleSlugs).not.toContain("gpui-rust-client");
    expect(reactVisibleSlugs).not.toContain("deploy-prisma-postgres-guide");

    const l51React = renderVisibleLessonText("contemporary-reactivity-patterns", reactStack);
    expect(l51React).toContain("React 19");
    expect(l51React).not.toContain("New to Rust & GPUI");
    expect(l51React).not.toContain("Svelte 5");

    const l52React = renderVisibleLessonText("profiles-dms-groups-ui", reactStack);
    expect(l52React).not.toContain("What Changed in Angular 22");

    const l31None = renderVisibleLessonText("routing-middleware-pipelines", reactStack);
    expect(l31None).toContain("Why Zero-Framework Web Standards?");
    expect(l31None).not.toContain("What Is Express?");

    // Svelte + Express + Drizzle
    const svelteExpressDrizzle: StackSelection = { ...DEFAULT_STACK, frontend: "svelte", backend: "express", database: "drizzle" };
    const l31Express = renderVisibleLessonText("routing-middleware-pipelines", svelteExpressDrizzle);
    expect(l31Express).toContain("What Is Express?");
    expect(l31Express).not.toContain("Why Zero-Framework Web Standards?");

    const l54Svelte = renderVisibleLessonText("frontend-data-routing-a11y", svelteExpressDrizzle);
    expect(l54Svelte).toContain("$effect(");
    expect(l54Svelte).not.toContain("useEffect(");

    const l71Svelte = renderVisibleLessonText("tailwind-design-tokens", svelteExpressDrizzle);
    expect(l71Svelte).toContain("ProfileEditor.svelte");
    expect(l71Svelte).not.toContain("className=");

    const l72Svelte = renderVisibleLessonText("advanced-css-selectors-surfaces", svelteExpressDrizzle);
    expect(l72Svelte).toContain("ThreadHeader.svelte");
    expect(l72Svelte).not.toContain("className=");

    // Angular + No Framework + PostgreSQL
    const angularPg: StackSelection = { ...DEFAULT_STACK, frontend: "angular", backend: "none", database: "postgres" };
    expect(getVisibleLessons(angularPg).map((l) => l.slug)).toContain("deploy-prisma-postgres-guide");
    expect(renderVisibleLessonText("profiles-dms-groups-ui", angularPg)).toContain("What Changed in Angular 22");
    const l54Angular = renderVisibleLessonText("frontend-data-routing-a11y", angularPg);
    expect(l54Angular).toContain("httpResource");
    expect(l54Angular).not.toContain("useEffect(");
    const l55Angular = renderVisibleLessonText("frontend-local-dev", angularPg);
    expect(l55Angular).toContain("proxy.conf.json");
    expect(l55Angular).not.toContain("@vitejs/plugin-react");
    const l21Pg = renderVisibleLessonText("relational-modeling-ddl", angularPg);
    expect(l21Pg).toContain("CREATE TYPE");
    expect(l21Pg).not.toContain("PRAGMA foreign_keys = ON");
    const l25Pg = renderVisibleLessonText("database-full-text-search", angularPg);
    expect(l25Pg).toContain("ts_rank_cd");
    expect(l25Pg).not.toContain("bm25(");

    // GPUI (Rust) + No Framework + SQLite
    const gpuiStack: StackSelection = { ...DEFAULT_STACK, frontend: "gpui" };
    const gpuiVisibleSlugs = getVisibleLessons(gpuiStack).map((l) => l.slug);
    expect(gpuiVisibleSlugs).toContain("gpui-rust-client");
    expect(gpuiVisibleSlugs).not.toContain("frontend-local-dev");
    expect(gpuiVisibleSlugs).not.toContain("advanced-css-selectors-surfaces");
    expect(gpuiVisibleSlugs).not.toContain("complex-animations-from-scratch");
    expect(renderVisibleLessonText("contemporary-reactivity-patterns", gpuiStack)).toContain("New to Rust & GPUI");
    const l54Gpui = renderVisibleLessonText("frontend-data-routing-a11y", gpuiStack);
    expect(l54Gpui).toContain("gpui/src/api.rs");
    expect(l54Gpui).toContain("gpui/src/app.rs");
    expect(l54Gpui).not.toContain("useEffect(");
    expect(renderVisibleLessonText("waveform-player-voice-notes", gpuiStack)).toContain("gpui/src/waveform.rs");
    const l71Gpui = renderVisibleLessonText("tailwind-design-tokens", gpuiStack);
    expect(l71Gpui).toContain("gpui/src/theme.rs");
    expect(l71Gpui).not.toContain("What Is Tailwind CSS?");
    expect(renderVisibleLessonText("group-search-bar-ux", gpuiStack)).toContain("gpui/src/search.rs");
    const l93Gpui = renderVisibleLessonText("deploy-frontend-edge", gpuiStack);
    expect(l93Gpui).toContain("cargo build --release");
    expect(l93Gpui).not.toContain("vite build");

    // PowerShell terminal steps in Modules 5, 9, and 10
    const pwshStack: StackSelection = { ...DEFAULT_STACK, shell: "powershell" };
    expect(renderVisibleLessonText("frontend-local-dev", pwshStack)).toContain("Set-Location relay/frontend");
    expect(renderVisibleLessonText("gpui-rust-client", { ...pwshStack, frontend: "gpui" })).toContain("$env:RELAY_API_URL");
    expect(renderVisibleLessonText("deploy-cloudflare-d1-guide", pwshStack)).toContain("npx wrangler d1 create relay-db; npx wrangler r2 bucket create relay-media");
    expect(renderVisibleLessonText("deploy-frontend-edge", pwshStack)).toContain("Set-Location relay/frontend; npm run typecheck; npm run build");
    expect(renderVisibleLessonText("deploy-frontend-edge", { ...pwshStack, frontend: "gpui" })).toContain("Copy-Item .env.example .env");
    expect(renderVisibleLessonText("testing-launch-checklist", pwshStack)).toContain("npm run typecheck; if ($LASTEXITCODE -eq 0) { npm test }");

    // Editable profile picture coverage across DB, API/curl, and all 6 UI tracks
    expect(renderVisibleLessonText("relational-modeling-ddl", DEFAULT_STACK)).toContain("avatar_url");
    expect(renderVisibleLessonText("relational-modeling-ddl", angularPg)).toContain("avatar_url");
    expect(renderVisibleLessonText("relational-modeling-ddl", svelteExpressDrizzle)).toContain("avatarUrl");
    expect(renderVisibleLessonText("curl-api-testing-scripts", DEFAULT_STACK)).toContain("/api/profile/avatar");
    expect(renderVisibleLessonText("curl-api-testing-scripts", pwshStack)).toContain("/api/profile/avatar");
    for (const fe of ["react", "svelte", "solid", "vue", "angular"] as const) {
      const txt = renderVisibleLessonText("profiles-dms-groups-ui", { ...DEFAULT_STACK, frontend: fe });
      expect(txt, `Lesson 5.2 avatar support on ${fe}`).toContain("URL.createObjectURL");
      expect(txt, `Lesson 5.2 avatar upload on ${fe}`).toContain("/api/profile/avatar");
    }
    expect(renderVisibleLessonText("profiles-dms-groups-ui", gpuiStack)).toContain("upload_avatar");

    // Newcomer introductory prose & stack-gated concept definitions
    const l21Sqlite = renderVisibleLessonText("relational-modeling-ddl", DEFAULT_STACK);
    expect(l21Sqlite).toContain("Structured Query Language");
    expect(l21Sqlite).not.toContain("What Is Drizzle ORM?");

    const l21Drizzle = renderVisibleLessonText("relational-modeling-ddl", svelteExpressDrizzle);
    expect(l21Drizzle).toContain("What Is Drizzle ORM?");
    expect(l21Drizzle).toContain("Object-Relational Mapper");
    expect(l21Drizzle).not.toContain("What Is SQL & SQLite?");

    expect(l21Pg).toContain("Structured Query Language");
    expect(l21Pg).not.toContain("What Is Drizzle ORM?");

    const l22Text = renderVisibleLessonText("crud-upserts-transactions", DEFAULT_STACK);
    expect(l22Text).toContain("Atomicity");
    expect(l22Text).toContain("Durability");

    expect(renderVisibleLessonText("analytics-ctes-window-functions", DEFAULT_STACK)).toContain("Common Table Expression");

    const l34Bash = renderVisibleLessonText("curl-api-testing-scripts", DEFAULT_STACK);
    expect(l34Bash).toContain("Smoke test");
    expect(l34Bash).toContain("Cookie jar");
    expect(l34Bash).toContain("Shebang");
    expect(l34Bash).not.toContain("$ErrorActionPreference");

    const l34Pwsh = renderVisibleLessonText("curl-api-testing-scripts", pwshStack);
    expect(l34Pwsh).toContain("Smoke test");
    expect(l34Pwsh).toContain("Cookie jar");
    expect(l34Pwsh).toContain("$ErrorActionPreference");
    expect(l34Pwsh).not.toContain("Shebang");

    for (const fe of ["react", "svelte", "solid", "vue", "angular", "gpui"] as const) {
      expect(renderVisibleLessonText("profiles-dms-groups-ui", { ...DEFAULT_STACK, frontend: fe })).toContain("Hydration");
    }

    // Lesson 1.2 package manager track isolation (npm vs pnpm vs bun)
    const l12Npm = renderVisibleLessonText("getting-started-with-relay", DEFAULT_STACK);
    expect(l12Npm).toContain("package-lock.json");
    expect(l12Npm).not.toContain("pnpm-lock.yaml");
    expect(l12Npm).not.toContain("bun.lock");

    const l12Pnpm = renderVisibleLessonText("getting-started-with-relay", { ...DEFAULT_STACK, packageManager: "pnpm" });
    expect(l12Pnpm).toContain("pnpm-lock.yaml");
    expect(l12Pnpm).toContain("pnpm add zod");
    expect(l12Pnpm).not.toContain("package-lock.json");

    const l12Bun = renderVisibleLessonText("getting-started-with-relay", { ...DEFAULT_STACK, packageManager: "bun" });
    expect(l12Bun).toContain("bun.lock");
    expect(l12Bun).toContain("bun add zod");
    expect(l12Bun).toContain("bun run test");
    expect(l12Bun).not.toContain("pnpm-lock.yaml");
  });
});
