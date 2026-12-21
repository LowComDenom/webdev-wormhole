import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock } from "lucide-react";
import {
  ALL_LESSONS,
  MODULES,
  RELAY_FEATURES,
  TOTAL_CURRICULUM_MINUTES,
  formatDuration,
  getModuleDurationMinutes,
} from "@/data/curriculum";
import type { RelayFeatureId } from "@/data/types";
import { useProgress } from "@/context/ProgressContext";
import { Badge } from "@/components/ui/badge";
import { renderInlineText } from "@/components/lesson/inlineText";

export function CurriculumPage() {
  const { isCompleted, completedLessons } = useProgress();
  const [featureFilter, setFeatureFilter] = useState<RelayFeatureId | "all">("all");
  const [difficulty, setDifficulty] = useState<"all" | "Beginner" | "Intermediate" | "Advanced">("all");

  const remainingMinutes = ALL_LESSONS.reduce(
    (sum, lesson) => sum + (isCompleted(lesson.id) ? 0 : lesson.durationMinutes),
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <header className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Fullstack Curriculum</h1>
          <p className="text-sm text-muted-foreground">
            {ALL_LESSONS.length} lessons across 10 modules · Estimated total time:{" "}
            <strong>~{formatDuration(TOTAL_CURRICULUM_MINUTES)}</strong>
            {remainingMinutes > 0 && completedLessons.length > 0
              ? ` (${formatDuration(remainingMinutes)} remaining)`
              : ""}
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFeatureFilter("all")}
            className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-all ${
              featureFilter === "all"
                ? "border-primary bg-primary text-primary-foreground starlight-btn-primary"
                : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            All Features
          </button>
          {RELAY_FEATURES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFeatureFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-all ${
                featureFilter === f.id
                  ? "border-primary bg-primary text-primary-foreground starlight-btn-primary"
                  : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.shortLabel}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {(["all", "Beginner", "Intermediate", "Advanced"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className={`rounded-lg border px-2.5 py-1 capitalize cursor-pointer transition-colors ${
                difficulty === d
                  ? "border-primary/60 bg-primary/18 text-primary font-semibold"
                  : "border-border bg-card/65 text-muted-foreground hover:text-foreground"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-8">
        {MODULES.map((mod) => {
          const lessons = mod.lessons.filter((l) => {
            if (featureFilter !== "all" && !l.relayFeatures.includes(featureFilter)) return false;
            if (difficulty !== "all" && l.difficulty !== difficulty) return false;
            return true;
          });
          if (lessons.length === 0) return null;

          return (
            <section key={mod.id} className="space-y-3">
              <div className="border-b border-border pb-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">
                    Module {mod.number}: {mod.title}
                  </h2>
                  <p className="text-xs text-muted-foreground">{mod.description}</p>
                </div>
                <Badge variant="outline" className="gap-1 font-mono text-[10.5px] shrink-0">
                  <Clock className="h-3 w-3" />
                  ~{formatDuration(getModuleDurationMinutes(mod))}
                </Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {lessons.map((lesson) => {
                  const done = isCompleted(lesson.id);
                  return (
                    <Link
                      key={lesson.id}
                      to={`/lesson/${lesson.slug}`}
                      className="group rounded-2xl border border-border bg-card nebula-glass-sm p-4 flex flex-col justify-between gap-3 hover:border-primary/60 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-primary font-semibold">
                            Lesson {lesson.number}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {done && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                            <Badge variant="outline" className="text-[10px]">
                              {lesson.difficulty}
                            </Badge>
                          </div>
                        </div>
                        <h3 className="text-sm font-semibold group-hover:text-primary transition-colors leading-snug">
                          {lesson.title}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {renderInlineText(lesson.subtitle)}
                        </p>
                      </div>
                      <div className="flex items-center text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {lesson.durationMinutes} min
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
