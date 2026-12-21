import type { DiagramId, LessonFileTouch, LessonSection, QuizQuestion } from "../types";

export const prose = (id: string, heading: string, paragraphs: string[], bullets?: string[]): LessonSection =>
  ({ type: "prose", id, heading, paragraphs, bullets });
export const codeBlock = (title: string, filename: string, language: string, code: string, caption?: string): LessonSection =>
  ({ type: "code", title, filename, language, code, caption });
export const callout = (
  variant: "beginner-ts" | "beginner-node" | "info" | "warning" | "tip",
  title: string,
  body: string,
  opts?: { collapsible?: boolean; codeExample?: { language: string; filename?: string; code: string } }
): LessonSection => ({ type: "callout", variant, title, body, ...opts });
export const table = (title: string, headers: string[], rows: string[][]): LessonSection =>
  ({ type: "comparisonTable", title, headers, rows });
export const diagram = (diagramId: DiagramId, title: string, caption: string): LessonSection =>
  ({ type: "diagram", diagramId, title, caption });
export const steps = (title: string, items: Array<{ title: string; detail: string; command?: string }>): LessonSection =>
  ({ type: "steps", title, items });
export const quiz = (question: string, options: string[], correctIndex: number, explanation: string): QuizQuestion =>
  ({ question, options, correctIndex, explanation });
export const file = (path: string, note: string): LessonFileTouch => ({ path, note });
