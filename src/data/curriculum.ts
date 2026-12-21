import type { CurriculumModule, Lesson } from "./types";
import { RELAY_FEATURES } from "./types";
import { module01 } from "./modules/module01-foundations";
import { module02 } from "./modules/module02-database";
import { module03 } from "./modules/module03-backend";
import { module04 } from "./modules/module04-auth";
import { module05 } from "./modules/module05-frontend";
import { module06 } from "./modules/module06-media";
import { module07 } from "./modules/module07-styling";
import { module08 } from "./modules/module08-search";
import { module09 } from "./modules/module09-deploy";
import { module10 } from "./modules/module10-capstone";

export { RELAY_FEATURES };

export const MODULES: CurriculumModule[] = [
  module01,
  module02,
  module03,
  module04,
  module05,
  module06,
  module07,
  module08,
  module09,
  module10,
];

export const ALL_LESSONS: Lesson[] = MODULES.flatMap((mod) => mod.lessons);

export const TOTAL_CURRICULUM_MINUTES: number = ALL_LESSONS.reduce(
  (sum, lesson) => sum + lesson.durationMinutes,
  0
);

export function getModuleDurationMinutes(mod: CurriculumModule): number {
  return mod.lessons.reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
}

/**
 * Formats a minute total into a concise human-readable duration such as
 * "45 min", "2h", or "7h 45m".
 */
export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  if (safe < 60) return `${safe} min`;
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function getLessonBySlug(slug: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.slug === slug);
}

export function getModuleById(moduleId: string): CurriculumModule | undefined {
  return MODULES.find((m) => m.id === moduleId);
}

export function getNextPrevLesson(slug: string): { prev: Lesson | null; next: Lesson | null } {
  const idx = ALL_LESSONS.findIndex((l) => l.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ALL_LESSONS[idx - 1] : null,
    next: idx < ALL_LESSONS.length - 1 ? ALL_LESSONS[idx + 1] : null,
  };
}
