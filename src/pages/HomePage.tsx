import { Link } from "react-router";
import { ArrowRight, AudioWaveform, BarChart3, BookOpen, Clock, Cloud, FlaskConical, MessageSquare, Search, ShieldCheck, Sparkles, UserCircle2, Users } from "lucide-react";
import { MODULES, RELAY_FEATURES, formatDuration, getCurriculumDurationMinutes, getModuleDurationMinutes, getVisibleLessons, getVisibleModuleLessons } from "@/data/curriculum";
import { useProgress } from "@/context/ProgressContext";
import { BACKEND_LABELS, DATABASE_LABELS, FRONTEND_LABELS, PACKAGE_MANAGER_LABELS, SHELL_LABELS, useStack } from "@/context/StackContext";
import { StackSelectorBar } from "@/components/layout/StackSelectorBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const FEATURE_ICONS = {
  accounts: ShieldCheck, profiles: UserCircle2, "direct-messages": MessageSquare,
  "user-stats": BarChart3, "group-chats": Users, "media-upload": AudioWaveform, "group-search": Search,
};

export function HomePage() {
  const { stack } = useStack();
  const { isCompleted } = useProgress();
  const visibleLessons = getVisibleLessons(stack);
  const totalMinutes = getCurriculumDurationMinutes(stack);
  const completedCount = visibleLessons.filter((l) => isCompleted(l.id)).length;
  const remainingMinutes = visibleLessons.reduce((s, l) => s + (isCompleted(l.id) ? 0 : l.durationMinutes), 0);

  return (
    <div className="space-y-16 pb-16">
      <section className="relative overflow-hidden border-b border-border nebula-hero-bg">
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20 space-y-8">
          <div className="max-w-3xl space-y-4">
            <Badge variant="indigo" className="gap-1.5 px-3 py-1 whitespace-normal text-left">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>10 Modules · {visibleLessons.length} Lessons · ~{formatDuration(totalMinutes)} Est. Total · 9 Live Labs</span>
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
              Master Fullstack Web Engineering by Building{" "}
              <span className="inline-block bg-linear-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent">Relay</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              An interactive guide from TypeScript and Node.js foundations to deploying a Cloudflare Workers-native messaging app with SQLite/Drizzle/Postgres, OAuth PKCE, Passkeys, Tailwind animations, audio waveforms, BM25 search, and a native GPUI (Rust) desktop client track.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button size="lg" asChild><Link to="/lesson/relay-architecture"><BookOpen className="h-4 w-4" />Start Module 1<ArrowRight className="h-4 w-4" /></Link></Button>
              <Button size="lg" variant="outline" asChild><Link to="/sandbox"><MessageSquare className="h-4 w-4" />Open Live Relay App</Link></Button>
              <Button size="lg" variant="secondary" asChild><Link to="/labs"><FlaskConical className="h-4 w-4" />Explore 9 Labs</Link></Button>
            </div>
          </div>

          <div className="rounded-2xl wormhole-border p-5 space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Choose Your Learning Stack</h2>
              <p className="text-xs text-muted-foreground">
                Every code example adapts automatically across <strong>{FRONTEND_LABELS[stack.frontend]}</strong> · <strong>{BACKEND_LABELS[stack.backend]}</strong> · <strong>{DATABASE_LABELS[stack.database]}</strong> · <strong>{PACKAGE_MANAGER_LABELS[stack.packageManager]}</strong> · <strong>{SHELL_LABELS[stack.shell]}</strong>
              </p>
            </div>
            <StackSelectorBar />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">7 Real Features You Will Build</h2>
          <p className="text-sm text-muted-foreground">Every lesson builds directly toward a working feature inside Relay.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RELAY_FEATURES.map((feat) => {
            const Icon = FEATURE_ICONS[feat.id];
            return (
              <Card key={feat.id} className="hover:border-primary/50 transition-colors">
                <CardHeader className="pb-2">
                  <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary nebula-well"><Icon className="h-4.5 w-4.5" /></div>
                  <CardTitle className="text-sm">{feat.label}</CardTitle>
                </CardHeader>
                <CardContent><p className="text-xs text-muted-foreground leading-relaxed">{feat.description}</p></CardContent>
              </Card>
            );
          })}
          <Card className="border-primary/35 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 nebula-well"><Cloud className="h-4.5 w-4.5" /></div>
              <CardTitle className="text-sm">Edge-Native Deployment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">Complete guides for Cloudflare Workers, D1 SQLite, R2 Media, Vite frontend assets, and optional Prisma Postgres.</p>
              <Button size="sm" variant="outline" asChild className="w-full h-8 text-xs"><Link to="/deploy">Open Deploy Guide</Link></Button>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">10-Module Fullstack Roadmap</h2>
          <p className="text-sm text-muted-foreground">
            Estimated total time: <strong>~{formatDuration(totalMinutes)}</strong> ({completedCount} of {visibleLessons.length} lessons completed · {remainingMinutes > 0 ? `${formatDuration(remainingMinutes)} remaining` : "all caught up!"}).
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {MODULES.map((mod) => {
            const modLessons = getVisibleModuleLessons(mod, stack);
            if (!modLessons.length) return null;
            const doneCount = modLessons.filter((l) => isCompleted(l.id)).length;
            return (
              <Card key={mod.id} className="flex flex-col justify-between hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10.5px]">Module {mod.number}</Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground"><Clock className="h-3 w-3" />~{formatDuration(getModuleDurationMinutes(mod, stack))}</span>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">{doneCount}/{modLessons.length}</span>
                  </div>
                  <CardTitle className="text-base"><Link to={`/lesson/${modLessons[0].slug}`} className="hover:text-primary transition-colors">{mod.title}</Link></CardTitle>
                  <CardDescription className="text-xs leading-relaxed">{mod.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={Math.round((doneCount / modLessons.length) * 100)} className="h-1.5" />
                  <div className="flex flex-wrap gap-1.5">
                    {modLessons.map((l) => (
                      <Link key={l.id} to={`/lesson/${l.slug}`} className={`rounded-lg border px-2.5 py-0.5 text-[11px] transition-colors ${isCompleted(l.id) ? "border-emerald-400/45 bg-emerald-500/14 text-emerald-700 dark:text-emerald-200" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground hover:border-primary/45"}`}>
                        {l.number} {l.title.split(":")[0]}
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
