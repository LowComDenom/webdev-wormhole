import { useState } from "react";
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/data/types";
import { useProgress } from "@/context/ProgressContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { renderInlineText } from "./inlineText";

interface QuizCardProps {
  lessonId: string;
  questions: QuizQuestion[];
}

export function QuizCard({ lessonId, questions }: QuizCardProps) {
  const { quizzes, saveQuizResult, markComplete } = useProgress();
  const saved = quizzes[lessonId];
  const [selected, setSelected] = useState<Record<number, number>>(saved?.answers ?? {});
  const [submitted, setSubmitted] = useState(Boolean(saved));

  if (questions.length === 0) return null;

  const score = questions.reduce(
    (acc, q, idx) => (selected[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleSubmit = () => {
    setSubmitted(true);
    saveQuizResult(lessonId, selected, score, questions.length);
    if (score === questions.length) markComplete(lessonId);
  };

  const handleReset = () => {
    setSelected({});
    setSubmitted(false);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-primary" />
          <h3 className="text-base font-semibold">Knowledge Check</h3>
        </div>
        {submitted && (
          <Badge variant={score === questions.length ? "emerald" : "amber"}>
            Score: {score} / {questions.length}
          </Badge>
        )}
      </div>

      {questions.map((q, qIdx) => {
        const picked = selected[qIdx];
        const isCorrect = picked === q.correctIndex;
        return (
          <div key={qIdx} className="space-y-2.5">
            <p className="text-sm font-medium leading-relaxed">{renderInlineText(q.question)}</p>
            <div className="grid gap-2">
              {q.options.map((opt, oIdx) => {
                const isPicked = picked === oIdx;
                let style = "border-border bg-background hover:bg-accent/70";
                if (submitted) {
                  if (oIdx === q.correctIndex) {
                    style = "border-emerald-500/60 bg-emerald-500/12 text-emerald-900 dark:text-emerald-100";
                  } else if (isPicked && !isCorrect) {
                    style = "border-rose-500/60 bg-rose-500/12 text-rose-900 dark:text-rose-100";
                  }
                } else if (isPicked) {
                  style = "border-primary bg-primary/12";
                }
                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelected((prev) => ({ ...prev, [qIdx]: oIdx }))}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${style}`}
                  >
                    <span>{renderInlineText(opt)}</span>
                    {submitted && oIdx === q.correctIndex && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                    {submitted && isPicked && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <p className="rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Explanation: </span>
                {renderInlineText(q.explanation)}
              </p>
            )}
          </div>
        );
      })}

      <div className="flex items-center gap-2 pt-1">
        {!submitted ? (
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={Object.keys(selected).length < questions.length}
          >
            Check Answer
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        )}
      </div>
    </div>
  );
}
