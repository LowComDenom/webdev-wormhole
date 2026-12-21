import type { FrontendPath } from "@/context/StackContext";
import type { DiagramId, LessonFileTouch, LessonSection, QuizQuestion, StackFilter } from "../types";

export const WEB_FRONTENDS: FrontendPath[] = ["react", "svelte", "solid", "vue", "angular"];

export const prose = (id: string, heading: string, paragraphs: string[], bullets?: string[], when?: StackFilter): LessonSection =>
  ({ type: "prose", id, heading, paragraphs, bullets, when });
export const codeBlock = (title: string, filename: string, language: string, code: string, caption?: string, when?: StackFilter): LessonSection =>
  ({ type: "code", title, filename, language, code, caption, when });
export const callout = (
  variant: "beginner-ts" | "beginner-node" | "info" | "warning" | "tip",
  title: string,
  body: string,
  opts?: { collapsible?: boolean; codeExample?: { language: string; filename?: string; code: string }; when?: StackFilter }
): LessonSection => ({ type: "callout", variant, title, body, ...opts });
export const table = (title: string, headers: string[], rows: string[][], when?: StackFilter): LessonSection =>
  ({ type: "comparisonTable", title, headers, rows, when });
export const diagram = (diagramId: DiagramId, title: string, caption: string, when?: StackFilter): LessonSection =>
  ({ type: "diagram", diagramId, title, caption, when });
export const steps = (title: string, items: Array<{ title: string; detail: string; command?: string }>, when?: StackFilter): LessonSection =>
  ({ type: "steps", title, items, when });
export const quiz = (question: string, options: string[], correctIndex: number, explanation: string, when?: StackFilter): QuizQuestion =>
  ({ question, options, correctIndex, explanation, when });
export const file = (path: string, note: string, when?: StackFilter): LessonFileTouch => ({ path, note, when });
