import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface QuizRecord {
  answers: Record<number, number>;
  score: number;
  total: number;
}

interface ProgressState {
  completedLessons: string[];
  quizzes: Record<string, QuizRecord>;
}

interface ProgressContextValue {
  completedLessons: string[];
  quizzes: Record<string, QuizRecord>;
  isCompleted: (lessonId: string) => boolean;
  toggleComplete: (lessonId: string) => void;
  markComplete: (lessonId: string) => void;
  saveQuizResult: (lessonId: string, answers: Record<number, number>, score: number, total: number) => void;
  resetProgress: () => void;
  getCompletionPercent: (totalLessons: number) => number;
}

const STORAGE_KEY = "wormhole-progress";
const EMPTY_STATE: ProgressState = { completedLessons: [], quizzes: {} };
const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_STATE;
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      return {
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        quizzes: parsed.quizzes && typeof parsed.quizzes === "object" ? parsed.quizzes : {},
      };
    } catch {
      return EMPTY_STATE;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const isCompleted = (lessonId: string) => state.completedLessons.includes(lessonId);

  const toggleComplete = (lessonId: string) => {
    setState((prev) => ({
      ...prev,
      completedLessons: prev.completedLessons.includes(lessonId)
        ? prev.completedLessons.filter((id) => id !== lessonId)
        : [...prev.completedLessons, lessonId],
    }));
  };

  const markComplete = (lessonId: string) => {
    setState((prev) =>
      prev.completedLessons.includes(lessonId)
        ? prev
        : { ...prev, completedLessons: [...prev.completedLessons, lessonId] }
    );
  };

  const saveQuizResult = (
    lessonId: string,
    answers: Record<number, number>,
    score: number,
    total: number
  ) => {
    setState((prev) => ({
      ...prev,
      quizzes: {
        ...prev.quizzes,
        [lessonId]: { answers, score, total },
      },
    }));
  };

  const resetProgress = () => setState(EMPTY_STATE);

  const getCompletionPercent = (totalLessons: number) => {
    if (totalLessons <= 0) return 0;
    return Math.round((state.completedLessons.length / totalLessons) * 100);
  };

  return (
    <ProgressContext.Provider
      value={{
        completedLessons: state.completedLessons,
        quizzes: state.quizzes,
        isCompleted,
        toggleComplete,
        markComplete,
        saveQuizResult,
        resetProgress,
        getCompletionPercent,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
