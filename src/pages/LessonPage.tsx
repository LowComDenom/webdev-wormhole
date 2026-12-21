import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Circle } from "lucide-react";
import {
  getLessonBySlug,
  getModuleById,
  getNextPrevLesson,
  RELAY_FEATURES,
} from "@/data/curriculum";
import { useProgress } from "@/context/ProgressContext";
import { CurriculumSidebar } from "@/components/layout/CurriculumSidebar";
import { StackSelectorBar } from "@/components/layout/StackSelectorBar";
import { LessonRenderer } from "@/components/lesson/LessonRenderer";
import { ProjectTreeCard } from "@/components/lesson/ProjectTreeCard";
import { WalkthroughBanner } from "@/components/lesson/WalkthroughBanner";
import { renderInlineText } from "@/components/lesson/inlineText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LessonPage() {
  const { slug = "relay-architecture" } = useParams();
  const lesson = getLessonBySlug(slug);
  const { isCompleted, toggleComplete } = useProgress();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  if (!lesson) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Lesson Not Found</h1>
        <p className="text-sm text-muted-foreground">
          The lesson slug <code>{slug}</code> does not exist.
        </p>
        <Button asChild>
          <Link to="/curriculum">Back to Curriculum</Link>
        </Button>
      </div>
    );
  }

  const mod = getModuleById(lesson.moduleId);
  const { prev, next } = getNextPrevLesson(lesson.slug);
  const completed = isCompleted(lesson.id);

  const headings = lesson.sections
    .filter((s): s is Extract<typeof s, { type: "prose" }> => s.type === "prose")
    .map((s) => ({ id: s.id, label: s.heading }));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="grid gap-8 lg:grid-cols-[250px_1fr] xl:grid-cols-[250px_1fr_275px]">
        {/* Left Sidebar */}
        <aside className="hidden lg:block sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
          <CurriculumSidebar />
        </aside>

        {/* Main Content */}
        <article className="min-w-0 space-y-6 pb-16">
          <header className="space-y-4 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Link to="/curriculum" className="hover:text-foreground">
                Curriculum
              </Link>
              <span>/</span>
              <span>Module {mod?.number}: {mod?.shortTitle}</span>
              <span>/</span>
              <span className="font-mono text-foreground">{lesson.number}</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold tracking-tight">{lesson.title}</h1>
              <p className="text-base text-muted-foreground leading-relaxed">{renderInlineText(lesson.subtitle)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1">
                <Clock className="h-3 w-3" />
                {lesson.durationMinutes} min
              </Badge>
              <Badge variant={lesson.difficulty === "Beginner" ? "emerald" : lesson.difficulty === "Intermediate" ? "indigo" : "amber"}>
                {lesson.difficulty}
              </Badge>
              {lesson.relayFeatures.map((fid) => {
                const feat = RELAY_FEATURES.find((f) => f.id === fid);
                return feat ? (
                  <Badge key={fid} variant="secondary" className="text-[11px]">
                    {feat.shortLabel}
                  </Badge>
                ) : null;
              })}
            </div>

            {lesson.stackDimensions.length > 0 && <StackSelectorBar />}
          </header>

          <WalkthroughBanner lesson={lesson} />

          <LessonRenderer lesson={lesson} />

          {/* Mark Complete + Prev/Next */}
          <div className="space-y-4 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant={completed ? "secondary" : "default"}
                onClick={() => toggleComplete(lesson.id)}
                className="gap-2"
              >
                {completed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Lesson Completed
                  </>
                ) : (
                  <>
                    <Circle className="h-4 w-4" />
                    Mark Lesson Complete
                  </>
                )}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {prev ? (
                <Link
                  to={`/lesson/${prev.slug}`}
                  className="rounded-xl border border-border bg-card p-4 hover:border-primary/60 transition-colors"
                >
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground mb-1">
                    <ArrowLeft className="h-3 w-3" />
                    Previous
                  </span>
                  <span className="text-sm font-semibold">{prev.number} {prev.title}</span>
                </Link>
              ) : (
                <div />
              )}
              {next && (
                <Link
                  to={`/lesson/${next.slug}`}
                  className="rounded-xl border border-border bg-card p-4 text-right hover:border-primary/60 transition-colors"
                >
                  <span className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground mb-1">
                    Next
                    <ArrowRight className="h-3 w-3" />
                  </span>
                  <span className="text-sm font-semibold">{next.number} {next.title}</span>
                </Link>
              )}
            </div>
          </div>
        </article>

        {/* Right Rail: On this page + Live Relay Project Tree */}
        <aside className="hidden xl:block sticky top-20 self-start space-y-5 text-xs min-w-0 pr-1.5 pb-1.5">
          {headings.length > 0 && (
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-muted-foreground text-[10.5px]">
                On this page
              </p>
              <ul className="space-y-1.5 border-l border-border pl-3">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {renderInlineText(h.label)}
                    </a>
                  </li>
                ))}
                {lesson.embeddedLab && (
                  <li>
                    <a href="#interactive-lab" className="text-primary font-medium">
                      Interactive Lab
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}

          <ProjectTreeCard lessonSlug={lesson.slug} lessonNumber={lesson.number} />
        </aside>
      </div>
    </div>
  );
}
