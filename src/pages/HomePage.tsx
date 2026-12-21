import { Link } from "react-router-dom";
import {
  ArrowRight,
  AudioWaveform,
  BarChart3,
  BookOpen,
  Clock,
  Cloud,
  Database,
  FlaskConical,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
} from "lucide-react";
import {
  ALL_LESSONS,
  MODULES,
  RELAY_FEATURES,
  TOTAL_CURRICULUM_MINUTES,
  formatDuration,
  getModuleDurationMinutes,
} from "@/data/curriculum";
import { useProgress } from "@/context/ProgressContext";
import {
  BACKEND_LABELS,
  DATABASE_LABELS,
  FRONTEND_LABELS,
  useStack,
} from "@/context/StackContext";
import { StackSelectorBar } from "@/components/layout/StackSelectorBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const FEATURE_ICONS = {
  accounts: ShieldCheck,
  profiles: UserCircle2,
  "direct-messages": MessageSquare,
  "user-stats": BarChart3,
  "group-chats": Users,
  "media-upload": AudioWaveform,
  "group-search": Search,
};

export function HomePage() {
  const { stack } = useStack();
  const { isCompleted, completedLessons, getCompletionPercent } = useProgress();
  const percent = getCompletionPercent(ALL_LESSONS.length);
  const remainingMinutes = ALL_LESSONS.reduce(
    (sum, lesson) => sum + (isCompleted(lesson.id) ? 0 : lesson.durationMinutes),
    0
  );

  return (
    <div className="space-y-16 pb-16">
      {/* Hero — Skeuomorphic Deep-Space Bridge Console */}
      <section className="relative overflow-hidden border-b border-border wormhole-grid-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-6 hidden md:flex items-center gap-2 rounded-full border border-border bg-muted/85 bezel-inset px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-foreground/80"
        >
          <span className="status-led" />
          ORBITAL DECK // RELAY-09 // MISSION READY
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="max-w-3xl space-y-4">
            <Badge variant="cyan" className="gap-1.5 px-3 py-1 whitespace-normal text-left">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                10 Modules · {ALL_LESSONS.length} Lessons · ~{formatDuration(TOTAL_CURRICULUM_MINUTES)} Est. Total · 9 Live Labs
              </span>
            </Badge>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]">
              Master Fullstack Web Engineering by Building{" "}
              <span className="inline-block bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                Relay
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              An interactive guide that takes you from TypeScript & Node.js foundations all the way to deploying a Cloudflare Workers-native messaging app with SQLite/Drizzle/Postgres, OAuth PKCE, Passkeys, Tailwind animations, audio waveforms, and BM25 search.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button size="lg" asChild>
                <Link to="/lesson/relay-architecture">
                  <BookOpen className="h-4 w-4" />
                  Start Module 1
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/sandbox">
                  <MessageSquare className="h-4 w-4" />
                  Open Live Relay App
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link to="/labs">
                  <FlaskConical className="h-4 w-4" />
                  Explore 9 Labs
                </Link>
              </Button>
            </div>
          </div>

          {/* Interactive Stack Customizer — Wormhole Portal Console */}
          <div className="rounded-xl wormhole-border p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <span className="status-led" />
                  Choose Your Flight Stack
                </h2>
                <p className="text-xs text-muted-foreground">
                  Every code example adapts automatically across{" "}
                  <strong>{FRONTEND_LABELS[stack.frontend]}</strong> ·{" "}
                  <strong>{BACKEND_LABELS[stack.backend]}</strong> ·{" "}
                  <strong>{DATABASE_LABELS[stack.database]}</strong>
                </p>
              </div>
              <Badge variant="emerald">Persisted Locally</Badge>
            </div>
            <StackSelectorBar />
          </div>
        </div>
      </section>

      {/* 7 Relay Features */}
      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">7 Real Features You Will Build</h2>
            <p className="text-sm text-muted-foreground">
              Every lesson ties directly to a working feature inside the Live Relay Messaging App.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/sandbox">
              Try them all live
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RELAY_FEATURES.map((feat) => {
            const Icon = FEATURE_ICONS[feat.id];
            return (
              <Card key={feat.id} className="hover:border-primary/50 transition-colors">
                <CardHeader className="pb-2">
                  <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <CardTitle className="text-sm">{feat.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground leading-relaxed">{feat.description}</p>
                </CardContent>
              </Card>
            );
          })}

          <Card className="border-dashed border-primary/40 bg-primary/5 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                <Cloud className="h-4.5 w-4.5" />
              </div>
              <CardTitle className="text-sm">Edge-Native Deployment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Complete guides for Cloudflare Workers, D1 SQLite, R2 Media, and optional Prisma Postgres.
              </p>
              <Button size="sm" variant="outline" asChild className="w-full h-8 text-xs">
                <Link to="/deploy">Open Deploy Guide</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Curriculum Roadmap */}
      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">10-Module Fullstack Roadmap</h2>
            <p className="text-sm text-muted-foreground">
              Estimated total time: <strong>~{formatDuration(TOTAL_CURRICULUM_MINUTES)}</strong>{" "}
              ({completedLessons.length} of {ALL_LESSONS.length} lessons completed ·{" "}
              {remainingMinutes > 0
                ? `${formatDuration(remainingMinutes)} remaining`
                : "all caught up!"}
              ).
            </p>
          </div>
          <div className="flex items-center gap-3 min-w-[200px]">
            <Progress value={percent} className="w-36" />
            <span className="font-mono text-xs font-semibold">{percent}%</span>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {MODULES.map((mod) => {
            const doneCount = mod.lessons.filter((l) => isCompleted(l.id)).length;
            const modPct = Math.round((doneCount / mod.lessons.length) * 100);
            const modMinutes = getModuleDurationMinutes(mod);
            const firstLesson = mod.lessons[0];
            return (
              <Card key={mod.id} className="flex flex-col justify-between hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[10.5px]">
                        Module {mod.number}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        ~{formatDuration(modMinutes)}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {doneCount}/{mod.lessons.length} done
                    </span>
                  </div>
                  <CardTitle className="text-base">{mod.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">{mod.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={modPct} className="h-1.5" />
                  <div className="flex flex-wrap gap-1.5">
                    {mod.lessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        to={`/lesson/${lesson.slug}`}
                        className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                          isCompleted(lesson.id)
                            ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "border-border bg-muted/40 text-muted-foreground hover:text-foreground hover:border-primary/40"
                        }`}
                      >
                        {lesson.number} {lesson.title.split(":")[0]}
                      </Link>
                    ))}
                  </div>
                  <div className="pt-1">
                    <Button size="sm" variant="ghost" asChild className="px-0 h-7 text-xs text-primary">
                      <Link to={`/lesson/${firstLesson.slug}`}>
                        Jump into Module {mod.number}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA strip */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="rounded-2xl border border-border console-panel p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <Database className="h-5 w-5 text-cyan-500" />
              Ready to run real SQLite queries in your browser?
            </h3>
            <p className="text-sm text-muted-foreground">
              No local setup required—WebDev Wormhole ships a full <code>sql.js</code> WebAssembly database preloaded with Relay's schema.
            </p>
          </div>
          <Button size="lg" asChild className="shrink-0">
            <Link to="/labs/sql-workbench">
              Launch SQL Workbench
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
