import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface QuizRecord { answers: Record<number, number>; score: number; total: number }
interface ProgressState { completedLessons: string[]; quizzes: Record<string, QuizRecord> }
interface ProgressContextValue extends ProgressState {
  isCompleted: (lessonId: string) => boolean;
  toggleComplete: (lessonId: string) => void;
  markComplete: (lessonId: string) => void;
  saveQuizResult: (lessonId: string, answers: Record<number, number>, score: number, total: number) => void;
  resetProgress: () => void;
  getCompletionPercent: (totalLessons: number) => number;
}

const KEY = "wormhole-progress";
const EMPTY: ProgressState = { completedLessons: [], quizzes: {} };
const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? "") as Partial<ProgressState>;
      return {
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        quizzes: parsed.quizzes && typeof parsed.quizzes === "object" ? parsed.quizzes : {},
      };
    } catch { return EMPTY; }
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  const value: ProgressContextValue = {
    ...state,
    isCompleted: (id) => state.completedLessons.includes(id),
    toggleComplete: (id) =>
      setState((p) => ({
        ...p,
        completedLessons: p.completedLessons.includes(id)
          ? p.completedLessons.filter((x) => x !== id)
          : [...p.completedLessons, id],
      })),
    markComplete: (id) =>
      setState((p) => (p.completedLessons.includes(id) ? p : { ...p, completedLessons: [...p.completedLessons, id] })),
    saveQuizResult: (id, answers, score, total) =>
      setState((p) => ({ ...p, quizzes: { ...p.quizzes, [id]: { answers, score, total } } })),
    resetProgress: () => setState(EMPTY),
    getCompletionPercent: (total) => (total <= 0 ? 0 : Math.round((state.completedLessons.length / total) * 100)),
  };

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
