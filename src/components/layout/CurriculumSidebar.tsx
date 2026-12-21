import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Circle, Clock, Search } from "lucide-react";
import {
  ALL_LESSONS,
  MODULES,
  TOTAL_CURRICULUM_MINUTES,
  formatDuration,
} from "@/data/curriculum";
import { useProgress } from "@/context/ProgressContext";
import { Input } from "@/components/ui/input";

export function CurriculumSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { slug } = useParams();
  const { isCompleted } = useProgress();
  const [filter, setFilter] = useState("");

  const q = filter.trim().toLowerCase();
  const remainingMinutes = ALL_LESSONS.reduce(
    (sum, lesson) => sum + (isCompleted(lesson.id) ? 0 : lesson.durationMinutes),
    0
  );

  return (
    <nav className="space-y-4">
      <div className="rounded-xl border border-border bg-muted/60 nebula-well px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px] font-mono text-muted-foreground">
        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
          <Clock className="h-3 w-3 text-primary" />
          Est. {formatDuration(TOTAL_CURRICULUM_MINUTES)}
        </span>
        <span>
          {remainingMinutes > 0 ? `${formatDuration(remainingMinutes)} left` : "Done!"}
        </span>
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter lessons..."
          className="h-8 pl-8 text-xs"
        />
      </div>

      <div className="space-y-4">
        {MODULES.map((mod) => {
          const matching = mod.lessons.filter(
            (l) =>
              !q ||
              l.title.toLowerCase().includes(q) ||
              l.subtitle.toLowerCase().includes(q) ||
              mod.shortTitle.toLowerCase().includes(q)
          );
          if (matching.length === 0) return null;

          return (
            <div key={mod.id} className="space-y-1">
              <p className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                {mod.number}. {mod.shortTitle}
              </p>
              {matching.map((lesson) => {
                const active = lesson.slug === slug;
                const done = isCompleted(lesson.id);
                return (
                  <Link
                    key={lesson.id}
                    to={`/lesson/${lesson.slug}`}
                    onClick={onNavigate}
                    className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                      active
                        ? "bg-primary/15 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-45" />
                    )}
                    <span className="leading-snug">
                      <span className="font-mono text-[10.5px] mr-1 opacity-75">{lesson.number}</span>
                      {lesson.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
