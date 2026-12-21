import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  Cloud,
  ExternalLink,
  FlaskConical,
  Github,
  Menu,
  MessageSquare,
  Moon,
  Orbit,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { ALL_LESSONS } from "@/data/curriculum";
import { useProgress } from "@/context/ProgressContext";
import { useTheme } from "@/context/ThemeContext";
import { StackSelectorBar } from "./StackSelectorBar";
import { CurriculumSidebar } from "./CurriculumSidebar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: Orbit },
  { to: "/curriculum", label: "Curriculum", icon: BookOpen },
  { to: "/labs", label: "Interactive Labs", icon: FlaskConical },
  { to: "/sandbox", label: "Live Relay App", icon: MessageSquare },
  { to: "/deploy", label: "Deploy Guide", icon: Cloud },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { completedLessons, getCompletionPercent } = useProgress();
  const [mobileOpen, setMobileOpen] = useState(false);

  const percent = getCompletionPercent(ALL_LESSONS.length);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-border glass-panel">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="xl:hidden h-8 w-8 shrink-0" aria-label="Open menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="space-y-4">
                <SheetHeader>
                  <SheetTitle className="font-display">WebDev Wormhole</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1">
                  {NAV_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                        pathname === item.to ? "bg-primary text-primary-foreground cockpit-btn-primary" : "hover:bg-accent"
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  ))}
                </div>
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold mb-2 text-muted-foreground">Active Stack</p>
                  <StackSelectorBar />
                </div>
                <div className="border-t border-border pt-3">
                  <CurriculumSidebar onNavigate={() => setMobileOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>

            <Link to="/" className="flex items-center gap-2.5 tracking-wider text-sm sm:text-base">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/70 bg-primary text-primary-foreground cockpit-btn-primary">
                <Orbit className="h-4 w-4" />
              </span>
              <span className="whitespace-nowrap font-display font-bold uppercase text-sm sm:text-base tracking-wider">
                WebDev Wormhole
              </span>
            </Link>

            <nav className="hidden xl:flex items-center gap-1 ml-2">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.to === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.to) || (item.to === "/curriculum" && pathname.startsWith("/lesson"));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-wide transition-all whitespace-nowrap ${
                      active
                        ? "border border-primary/80 bg-primary text-primary-foreground cockpit-btn-primary"
                        : "border border-transparent text-muted-foreground hover:border-border/70 hover:bg-accent/70 hover:text-foreground"
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Global telemetry progress readout */}
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-border bg-muted/85 bezel-inset px-3 py-1 text-[11px]">
              <Progress value={percent} className="w-16 h-1.5" />
              <span className="font-mono font-medium text-muted-foreground">
                {completedLessons.length}/{ALL_LESSONS.length}
              </span>
            </div>

            {/* Stack customizer popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Stack Path</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 space-y-2.5">
                <div>
                  <p className="text-xs font-semibold">Customize Your Learning Stack</p>
                  <p className="text-[11px] text-muted-foreground">
                    Updates every adaptive code block across all 10 modules automatically.
                  </p>
                </div>
                <StackSelectorBar />
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-w-0">{children}</main>

      <footer className="border-t border-border console-panel py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4">
          <p className="leading-relaxed">
            <strong className="font-display text-foreground">WebDev Wormhole</strong> — Interactive fullstack education building{" "}
            <strong className="text-foreground">Relay</strong> with TypeScript, SQLite/Drizzle/Postgres, OAuth, Passkeys &amp; Cloudflare Workers.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/LowComDenom/webdev-wormhole"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/80 bezel-inset px-3 py-1 font-mono text-[11px] font-semibold text-foreground hover:border-primary/70 hover:text-primary transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span>Source Repo</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
            <span className="font-mono text-[11px]">
              React 19 · Tailwind v4 · shadcn/ui · sql.js WASM
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
