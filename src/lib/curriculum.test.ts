import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_LESSONS, MODULES, TOTAL_CURRICULUM_MINUTES, formatDuration } from "@/data/curriculum";
import { buildRelayTreeForLesson, type TreeNode } from "@/data/projectTree";
import { DEFAULT_STACK } from "@/context/StackContext";

const collectPaths = (node: TreeNode, out: string[] = []): string[] => {
  if (node.kind === "file") out.push(node.path);
  else for (const child of node.children) collectPaths(child, out);
  return out;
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
    };
    for (const lesson of ALL_LESSONS) {
      for (const s of lesson.sections) {
        if (s.type === "adaptiveCode") expect(Object.keys(s.variants).sort()).toEqual(expected[s.dimension]);
      }
    }
  });

  it("has valid quiz answer indices on every lesson", () => {
    for (const l of ALL_LESSONS) {
      expect(l.quiz.length).toBeGreaterThan(0);
      for (const q of l.quiz) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
    }
  });

  it("stays up to date with Angular 22 and Prisma 7 contemporary standards", () => {
    const serialized = JSON.stringify(ALL_LESSONS);
    for (const forbidden of ["Angular 19", "ReactiveFormsModule", "prisma-client-js", "parsed.error.flatten()", "await db.transaction("]) {
      expect(serialized).not.toContain(forbidden);
    }
    for (const required of ["@angular/forms/signals", "profileForm().valid()", "z.flattenError(", "await db.batch([", "prisma.config.ts", 'provider = \\"prisma-client\\"']) {
      expect(serialized).toContain(required);
    }
    const angularSnippets = ALL_LESSONS.filter((l) => l.moduleId === "mod-05")
      .flatMap((l) => l.sections.filter((s) => s.type === "adaptiveCode" && s.dimension === "frontend").map((s) => (s.type === "adaptiveCode" && s.dimension === "frontend" ? s.variants.angular : null)))
      .filter(Boolean);
    expect(angularSnippets).toHaveLength(3);
    for (const s of angularSnippets) {
      expect(s?.label).toBe("Angular 22");
      expect(s?.code).not.toContain("standalone: true");
    }
  });

  it("includes explicit Relay walkthrough progression and 1-to-1 disk alignment", () => {
    let prev = 0;
    for (const l of ALL_LESSONS) {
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
    for (const stack of [DEFAULT_STACK, { ...DEFAULT_STACK, frontend: "gpui" as const }]) {
      const files = collectPaths(buildRelayTreeForLesson(lastSlug, stack).root);
      if (stack.frontend === "gpui") expect(files.some((p) => p.startsWith("gpui/"))).toBe(true);
      for (const rel of files) expect(fs.existsSync(path.join(relayRoot, rel)), `Expected relay/${rel}`).toBe(true);
    }
  });

  it("thoroughly defines TypeScript generics and comments every code block across the course", () => {
    const tsLesson = ALL_LESSONS.find((l) => l.slug === "typescript-essentials");
    expect(tsLesson?.sections.find((s) => s.type === "prose" && s.id === "ts-generics")).toBeDefined();
    const commentRegex = /(\/\/|\/\*|--|<!--|#)/;
    for (const l of ALL_LESSONS) {
      for (const s of l.sections) {
        if (s.type === "code") expect(s.code, `${l.slug} -> ${s.filename}`).toMatch(commentRegex);
        else if (s.type === "adaptiveCode") for (const [k, v] of Object.entries(s.variants)) expect(v.code, `${l.slug} -> ${s.title} [${k}]`).toMatch(commentRegex);
        else if (s.type === "callout" && s.codeExample) expect(s.codeExample.code, `${l.slug} -> callout`).toMatch(commentRegex);
      }
    }
  });
});
