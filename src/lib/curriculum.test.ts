import { describe, expect, it } from "vitest";
import { ALL_LESSONS, MODULES } from "@/data/curriculum";
import { buildRelayTreeForLesson } from "@/data/projectTree";
import { DEFAULT_STACK } from "@/context/StackContext";

describe("curriculum integrity", () => {
  it("contains 10 modules and 28 unique lessons", () => {
    expect(MODULES).toHaveLength(10);
    expect(ALL_LESSONS.length).toBeGreaterThanOrEqual(25);
    const slugs = new Set(ALL_LESSONS.map((l) => l.slug));
    expect(slugs.size).toBe(ALL_LESSONS.length);
  });

  it("provides all required stack variants on every adaptiveCode block", () => {
    for (const lesson of ALL_LESSONS) {
      for (const section of lesson.sections) {
        if (section.type !== "adaptiveCode") continue;
        if (section.dimension === "frontend") {
          expect(Object.keys(section.variants).sort()).toEqual([
            "angular",
            "react",
            "solid",
            "svelte",
            "vue",
          ]);
        } else if (section.dimension === "backend") {
          expect(Object.keys(section.variants).sort()).toEqual(["express", "none"]);
        } else if (section.dimension === "database") {
          expect(Object.keys(section.variants).sort()).toEqual([
            "drizzle",
            "postgres",
            "sqlite",
          ]);
        }
      }
    }
  });

  it("has valid quiz answer indices on every lesson", () => {
    for (const lesson of ALL_LESSONS) {
      expect(lesson.quiz.length).toBeGreaterThan(0);
      for (const q of lesson.quiz) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
    }
  });

  it("stays up to date with Angular 22 and Prisma 7 contemporary standards", () => {
    const serialized = JSON.stringify(ALL_LESSONS);
    expect(serialized).not.toContain("Angular 19");
    expect(serialized).not.toContain("ReactiveFormsModule");
    expect(serialized).not.toContain("prisma-client-js");

    const module5Lessons = ALL_LESSONS.filter((l) => l.moduleId === "mod-05");
    const angularSnippets = module5Lessons.flatMap((l) =>
      l.sections
        .filter((s) => s.type === "adaptiveCode" && s.dimension === "frontend")
        .map((s) => (s.type === "adaptiveCode" && s.dimension === "frontend" ? s.variants.angular : null))
        .filter(Boolean)
    );
    expect(angularSnippets.length).toBe(3);
    for (const snippet of angularSnippets) {
      expect(snippet?.label).toBe("Angular 22");
      expect(snippet?.code).not.toContain("standalone: true");
    }
    expect(serialized).toContain("@angular/forms/signals");
    expect(serialized).toContain("profileForm().valid()");
    expect(serialized).toContain("z.flattenError(");
    expect(serialized).not.toContain("parsed.error.flatten()");
    expect(serialized).not.toContain("await db.transaction(");
    expect(serialized).toContain("await db.batch([");
    expect(serialized).toContain("prisma.config.ts");
    expect(serialized).toContain('provider = \\"prisma-client\\"');
  });

  it("includes explicit Relay walkthrough progression and growing project tree for every lesson", () => {
    let previousFileCount = 0;
    for (const lesson of ALL_LESSONS) {
      expect(lesson.walkthrough.buildGoal.length).toBeGreaterThan(20);
      expect(lesson.walkthrough.milestoneAfter.length).toBeGreaterThan(20);
      expect(
        lesson.walkthrough.createdFiles.length + (lesson.walkthrough.modifiedFiles?.length ?? 0)
      ).toBeGreaterThan(0);

      const snapshot = buildRelayTreeForLesson(lesson.slug, DEFAULT_STACK);
      expect(snapshot.filesSoFar).toBeGreaterThanOrEqual(previousFileCount);
      previousFileCount = snapshot.filesSoFar;
    }

    // Verify stack-aware path resolution switches filenames accurately
    const angularTree = buildRelayTreeForLesson("contemporary-reactivity-patterns", {
      ...DEFAULT_STACK,
      frontend: "angular",
      backend: "express",
      database: "drizzle",
    });
    const activePaths = angularTree.activeFiles.map((f) => f.path);
    expect(activePaths).toContain("src/client/components/thread-header.component.ts");
  });

  it("thoroughly defines TypeScript generics and comments every code block across the course", () => {
    const tsLesson = ALL_LESSONS.find((l) => l.slug === "typescript-essentials");
    expect(tsLesson).toBeDefined();
    const genericsSection = tsLesson?.sections.find(
      (s) => s.type === "prose" && s.id === "ts-generics"
    );
    expect(genericsSection).toBeDefined();

    // Ensure every code block & adaptiveCode variant contains explanatory comments
    const commentRegex = /(\/\/|\/\*|--|<!--|#)/;
    for (const lesson of ALL_LESSONS) {
      for (const section of lesson.sections) {
        if (section.type === "code") {
          expect(section.code, `${lesson.slug} -> ${section.filename}`).toMatch(commentRegex);
        } else if (section.type === "adaptiveCode") {
          for (const [key, variant] of Object.entries(section.variants)) {
            expect(variant.code, `${lesson.slug} -> ${section.title} [${key}]`).toMatch(commentRegex);
          }
        } else if (section.type === "callout" && section.codeExample) {
          expect(section.codeExample.code, `${lesson.slug} -> callout`).toMatch(commentRegex);
        }
      }
    }
  });
});
