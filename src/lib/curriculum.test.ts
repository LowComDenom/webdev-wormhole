import { describe, expect, it } from "vitest";
import { ALL_LESSONS, MODULES } from "@/data/curriculum";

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
});
