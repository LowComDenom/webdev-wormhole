import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Circle, Info } from "lucide-react";
import { getLessonBySlug, getModuleById, getNextPrevLesson, matchesStack } from "@/data/curriculum";
import { BACKEND_LABELS, DATABASE_LABELS, FRONTEND_LABELS, PACKAGE_MANAGER_LABELS, SHELL_LABELS, useStack, type StackSelection } from "@/context/StackContext";
import { useProgress } from "@/context/ProgressContext";
import { CurriculumSidebar } from "@/components/layout/CurriculumSidebar";
import { LessonRenderer } from "@/components/lesson/LessonRenderer";
import { ProjectTreeCard } from "@/components/lesson/ProjectTreeCard";
import { WalkthroughBanner } from "@/components/lesson/WalkthroughBanner";
import { renderInlineText } from "@/components/lesson/inlineText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LessonPage() {
  const { slug = "relay-architecture" } = useParams();
  const lesson = getLessonBySlug(slug);
  const { stack, setFrontend, setBackend, setDatabase, setShell, setPackageManager } = useStack();
  const { isCompleted, toggleComplete } = useProgress();

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [slug]);

  if (!lesson) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Lesson Not Found</h1>
        <p className="text-sm text-muted-foreground">The lesson slug <code>{slug}</code> does not exist.</p>
        <Button asChild><Link to="/curriculum">Back to Curriculum</Link></Button>
      </div>
    );
  }

  const mod = getModuleById(lesson.moduleId);
  const isTrackMismatch = Boolean(lesson.when && !matchesStack(lesson.when, stack));
  const effectiveStack: StackSelection = isTrackMismatch && lesson.when
    ? {
        ...stack,
        frontend: lesson.when.frontend && !lesson.when.frontend.includes(stack.frontend) ? lesson.when.frontend[0] : stack.frontend,
        backend: lesson.when.backend && !lesson.when.backend.includes(stack.backend) ? lesson.when.backend[0] : stack.backend,
        database: lesson.when.database && !lesson.when.database.includes(stack.database) ? lesson.when.database[0] : stack.database,
        shell: lesson.when.shell && !lesson.when.shell.includes(stack.shell) ? lesson.when.shell[0] : stack.shell,
        packageManager: lesson.when.packageManager && !lesson.when.packageManager.includes(stack.packageManager) ? lesson.when.packageManager[0] : stack.packageManager,
      }
    : stack;

  const targetTrackLabels: string[] = [];
  if (isTrackMismatch && lesson.when) {
    if (lesson.when.frontend && !lesson.when.frontend.includes(stack.frontend)) {
      targetTrackLabels.push(lesson.when.frontend.length > 1 ? "Web Frontend" : FRONTEND_LABELS[lesson.when.frontend[0]]);
    }
    if (lesson.when.backend && !lesson.when.backend.includes(stack.backend)) {
      targetTrackLabels.push(BACKEND_LABELS[lesson.when.backend[0]]);
    }
    if (lesson.when.database && !lesson.when.database.includes(stack.database)) {
      targetTrackLabels.push(DATABASE_LABELS[lesson.when.database[0]]);
    }
    if (lesson.when.shell && !lesson.when.shell.includes(stack.shell)) {
      targetTrackLabels.push(SHELL_LABELS[lesson.when.shell[0]]);
    }
    if (lesson.when.packageManager && !lesson.when.packageManager.includes(stack.packageManager)) {
      targetTrackLabels.push(PACKAGE_MANAGER_LABELS[lesson.when.packageManager[0]]);
    }
  }

  const handleSwitchStack = () => {
    if (!lesson.when) return;
    if (lesson.when.frontend && !lesson.when.frontend.includes(stack.frontend)) setFrontend(lesson.when.frontend[0]);
    if (lesson.when.backend && !lesson.when.backend.includes(stack.backend)) setBackend(lesson.when.backend[0]);
    if (lesson.when.database && !lesson.when.database.includes(stack.database)) setDatabase(lesson.when.database[0]);
    if (lesson.when.shell && !lesson.when.shell.includes(stack.shell)) setShell(lesson.when.shell[0]);
    if (lesson.when.packageManager && !lesson.when.packageManager.includes(stack.packageManager)) setPackageManager(lesson.when.packageManager[0]);
  };

  const { prev, next } = getNextPrevLesson(lesson.slug, effectiveStack);
  const completed = isCompleted(lesson.id);
  const headings = lesson.sections
    .filter((s): s is Extract<typeof s, { type: "prose" }> => s.type === "prose" && matchesStack(s.when, effectiveStack))
    .map((s) => ({ id: s.id, label: s.heading }));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="grid gap-8 lg:grid-cols-[250px_1fr] xl:grid-cols-[250px_1fr_275px]">
        <aside className="hidden lg:block sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
          <CurriculumSidebar />
        </aside>

        <article className="min-w-0 space-y-6 pb-16">
          <header className="space-y-3.5 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Module {mod?.number}: {mod?.shortTitle}</span><span>·</span>
              <span className="font-mono text-foreground">Lesson {lesson.number}</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">{lesson.title}</h1>
              <p className="text-base text-muted-foreground leading-relaxed">{renderInlineText(lesson.subtitle)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" />{lesson.durationMinutes} min</Badge>
              <Badge variant={lesson.difficulty === "Beginner" ? "emerald" : lesson.difficulty === "Intermediate" ? "indigo" : "amber"}>{lesson.difficulty}</Badge>
            </div>
          </header>

          {isTrackMismatch && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 text-xs">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-foreground/90 leading-relaxed">
                  This lesson belongs to the <strong>{targetTrackLabels.join(" + ")}</strong> track. You are previewing it directly while your active stack is{" "}
                  <strong>{FRONTEND_LABELS[stack.frontend]}</strong> · <strong>{BACKEND_LABELS[stack.backend]}</strong> · <strong>{DATABASE_LABELS[stack.database]}</strong>.
                </p>
              </div>
              <Button size="sm" variant="default" onClick={handleSwitchStack} className="h-7 text-xs shrink-0">
                Switch Stack to {targetTrackLabels.join(" + ")}
              </Button>
            </div>
          )}

          <WalkthroughBanner lesson={lesson} stackOverride={isTrackMismatch ? effectiveStack : undefined} />
          <LessonRenderer lesson={lesson} stackOverride={isTrackMismatch ? effectiveStack : undefined} />

          <div className="space-y-4 border-t border-border pt-6">
            <Button variant={completed ? "secondary" : "default"} onClick={() => toggleComplete(lesson.id)} className="gap-2">
              {completed ? <><CheckCircle2 className="h-4 w-4 text-emerald-500" />Lesson Completed</> : <><Circle className="h-4 w-4" />Mark Lesson Complete</>}
            </Button>
            <div className="grid gap-3 sm:grid-cols-2">
              {prev ? (
                <Link to={`/lesson/${prev.slug}`} className="rounded-xl border border-border bg-card nebula-glass-sm p-4 hover:border-primary/60 transition-colors">
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground mb-1"><ArrowLeft className="h-3 w-3" />Previous</span>
                  <span className="text-sm font-semibold">{prev.number} {prev.title}</span>
                </Link>
              ) : <div />}
              {next && (
                <Link to={`/lesson/${next.slug}`} className="rounded-xl border border-border bg-card nebula-glass-sm p-4 text-right hover:border-primary/60 transition-colors">
                  <span className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground mb-1">Next<ArrowRight className="h-3 w-3" /></span>
                  <span className="text-sm font-semibold">{next.number} {next.title}</span>
                </Link>
              )}
            </div>
          </div>
        </article>

        <aside className="hidden xl:block sticky top-20 self-start space-y-5 text-xs min-w-0 pr-1.5 pb-1.5">
          {headings.length > 0 && (
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-muted-foreground text-[10.5px]">On this page</p>
              <ul className="space-y-1.5 border-l border-border pl-3">
                {headings.map((h) => <li key={h.id}><a href={`#${h.id}`} className="text-muted-foreground hover:text-foreground transition-colors">{renderInlineText(h.label)}</a></li>)}
                {lesson.embeddedLab && <li><a href="#interactive-lab" className="text-primary font-medium">Interactive Lab</a></li>}
              </ul>
            </div>
          )}
          <ProjectTreeCard lessonSlug={lesson.slug} lessonNumber={lesson.number} stackOverride={isTrackMismatch ? effectiveStack : undefined} />
        </aside>
      </div>
    </div>
  );
}
