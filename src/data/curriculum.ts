import { DEFAULT_STACK, type StackSelection } from "@/context/StackContext";
import type { CurriculumModule, Lesson, StackFilter } from "./types";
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
  module01, module02, module03, module04, module05,
  module06, module07, module08, module09, module10,
];

export const ALL_LESSONS: Lesson[] = MODULES.flatMap((mod) => mod.lessons);

export function matchesStack(when: StackFilter | undefined, stack: StackSelection): boolean {
  if (!when) return true;
  if (when.frontend && !when.frontend.includes(stack.frontend)) return false;
  if (when.backend && !when.backend.includes(stack.backend)) return false;
  if (when.database && !when.database.includes(stack.database)) return false;
  if (when.shell && !when.shell.includes(stack.shell)) return false;
  if (when.packageManager && !when.packageManager.includes(stack.packageManager)) return false;
  return true;
}

export function getVisibleLessons(stack: StackSelection = DEFAULT_STACK): Lesson[] {
  return ALL_LESSONS.filter((l) => matchesStack(l.when, stack));
}

export function getVisibleModuleLessons(mod: CurriculumModule, stack: StackSelection = DEFAULT_STACK): Lesson[] {
  return mod.lessons.filter((l) => matchesStack(l.when, stack));
}

export function getCurriculumDurationMinutes(stack: StackSelection = DEFAULT_STACK): number {
  return getVisibleLessons(stack).reduce((sum, l) => sum + l.durationMinutes, 0);
}

export const TOTAL_CURRICULUM_MINUTES: number = getCurriculumDurationMinutes(DEFAULT_STACK);

export function getModuleDurationMinutes(mod: CurriculumModule, stack: StackSelection = DEFAULT_STACK): number {
  return getVisibleModuleLessons(mod, stack).reduce((sum, l) => sum + l.durationMinutes, 0);
}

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

export function getNextPrevLesson(slug: string, stack: StackSelection = DEFAULT_STACK): { prev: Lesson | null; next: Lesson | null } {
  const list = getVisibleLessons(stack);
  const idx = list.findIndex((l) => l.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return { prev: idx > 0 ? list[idx - 1] : null, next: idx < list.length - 1 ? list[idx + 1] : null };
}
