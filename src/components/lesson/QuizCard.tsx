import { useState } from "react";
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/data/types";
import { useProgress } from "@/context/ProgressContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { renderInlineText } from "./inlineText";

export function QuizCard({ lessonId, questions }: { lessonId: string; questions: QuizQuestion[] }) {
  const { quizzes, saveQuizResult, markComplete } = useProgress();
  const saved = quizzes[lessonId];
  const hasMatchingSaved = Boolean(saved && saved.total === questions.length);
  const [selected, setSelected] = useState<Record<number, number>>(hasMatchingSaved ? (saved?.answers ?? {}) : {});
  const [submitted, setSubmitted] = useState(hasMatchingSaved);
  if (!questions.length) return null;

  const answeredCount = Object.keys(selected).length;
  const score = questions.reduce((acc, q, i) => (selected[i] === q.correctIndex ? acc + 1 : acc), 0);
  const handleSubmit = () => {
    setSubmitted(true);
    saveQuizResult(lessonId, selected, score, questions.length);
    if (score === questions.length) markComplete(lessonId);
  };

  return (
    <div className="rounded-2xl border border-border bg-card nebula-glass p-5 space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2"><HelpCircle className="h-4 w-4 text-primary" /><h3 className="text-base font-semibold">Knowledge Check</h3></div>
        {submitted ? (
          <Badge variant={score === questions.length ? "emerald" : "amber"}>Score: {score} / {questions.length}</Badge>
        ) : (
          <Badge variant="outline" className="font-mono text-[11px]">{answeredCount} / {questions.length} answered</Badge>
        )}
      </div>

      {questions.map((q, qi) => {
        const picked = selected[qi];
        return (
          <div key={qi} className={`space-y-2.5 ${qi > 0 ? "border-t border-border/60 pt-4" : ""}`}>
            <p className="text-sm font-medium leading-relaxed">
              <span className="mr-1.5 font-mono text-xs font-semibold text-primary">{qi + 1}.</span>
              {renderInlineText(q.question)}
            </p>
            <div className="grid gap-2">
              {q.options.map((opt, oi) => {
                const isPicked = picked === oi;
                const style = submitted
                  ? oi === q.correctIndex
                    ? "border-emerald-500/60 bg-emerald-500/12 text-emerald-900 dark:text-emerald-100"
                    : isPicked ? "border-rose-500/60 bg-rose-500/12 text-rose-900 dark:text-rose-100" : "border-border bg-background"
                  : isPicked ? "border-primary bg-primary/12" : "border-border bg-background hover:bg-accent/70";
                return (
                  <button key={oi} type="button" disabled={submitted} onClick={() => setSelected((p) => ({ ...p, [qi]: oi }))} className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${style}`}>
                    <span>{renderInlineText(opt)}</span>
                    {submitted && oi === q.correctIndex && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                    {submitted && isPicked && oi !== q.correctIndex && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <p className="rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Explanation: </span>{renderInlineText(q.explanation)}
              </p>
            )}
          </div>
        );
      })}

      <div className="flex items-center gap-2 pt-1">
        {!submitted ? (
          <Button size="sm" onClick={handleSubmit} disabled={answeredCount < questions.length}>Check Answers</Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => { setSelected({}); setSubmitted(false); }}><RotateCcw className="h-3.5 w-3.5" />Try Again</Button>
        )}
      </div>
    </div>
  );
}
