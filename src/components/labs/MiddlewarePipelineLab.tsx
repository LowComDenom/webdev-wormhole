import { useState } from "react";
import { ArrowRight, CheckCircle2, Play, ShieldAlert, Server } from "lucide-react";
import { useStack } from "@/context/StackContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Scenario = "ok" | "unauth" | "forbidden" | "invalid";

interface Stage {
  name: string;
  noneImpl: string;
  expressImpl: string;
  failAt?: Scenario;
  status?: number;
  message?: string;
}

const STAGES: Stage[] = [
  {
    name: "1. Request Timer & CORS",
    noneImpl: "corsMiddleware(ctx, next)",
    expressImpl: "app.use(cors()); app.use(timer);",
  },
  {
    name: "2. Session Auth Check",
    noneImpl: "resolveSessionUser(env.DB, ctx.request)",
    expressImpl: "requireAuth(req, res, next)",
    failAt: "unauth",
    status: 401,
    message: "Missing or expired relay_session cookie — short-circuits immediately!",
  },
  {
    name: "3. Group Membership",
    noneImpl: "SELECT member_role FROM conversation_members",
    expressImpl: "checkMembership(req.params.id, res.locals.userId)",
    failAt: "forbidden",
    status: 403,
    message: "Caller is authenticated but NOT a member of this DM/group.",
  },
  {
    name: "4. Zod Body Validation",
    noneImpl: "SendMessageSchema.safeParse(await req.json())",
    expressImpl: "SendMessageSchema.safeParse(req.body)",
    failAt: "invalid",
    status: 400,
    message: "Message body was empty or exceeded 4,000 characters.",
  },
  {
    name: "5. DB Write & Response",
    noneImpl: "env.DB.prepare('INSERT ...').run() -> 201",
    expressImpl: "db.prepare('INSERT ...').run() -> res.status(201)",
  },
];

export function MiddlewarePipelineLab() {
  const { stack } = useStack();
  const [scenario, setScenario] = useState<Scenario>("ok");
  const [framework, setFramework] = useState<"none" | "express">(stack.backend);
  const [activeIdx, setActiveIdx] = useState<number>(STAGES.length - 1);

  const failIndex = STAGES.findIndex((s) => s.failAt === scenario);
  const stopIndex = failIndex === -1 ? STAGES.length - 1 : failIndex;

  const runScenario = (next: Scenario) => {
    setScenario(next);
    const idx = STAGES.findIndex((s) => s.failAt === next);
    setActiveIdx(idx === -1 ? STAGES.length - 1 : idx);
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-semibold">HTTP Middleware Pipeline Simulator</span>
        </div>
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant={framework === "none" ? "default" : "outline"}
            onClick={() => setFramework("none")}
            className="h-7 text-xs"
          >
            No Framework
          </Button>
          <Button
            size="sm"
            variant={framework === "express" ? "default" : "outline"}
            onClick={() => setFramework("express")}
            className="h-7 text-xs"
          >
            Express 5
          </Button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Simulate request:</span>
          {[
            { id: "ok" as const, label: "Valid POST (201)" },
            { id: "unauth" as const, label: "No Cookie (401)" },
            { id: "forbidden" as const, label: "Non-Member (403)" },
            { id: "invalid" as const, label: "Empty Body (400)" },
          ].map((btn) => (
            <Button
              key={btn.id}
              size="sm"
              variant={scenario === btn.id ? "default" : "outline"}
              onClick={() => runScenario(btn.id)}
              className="h-7 text-xs"
            >
              <Play className="h-3 w-3" />
              {btn.label}
            </Button>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((stage, i) => {
            const isFailed = i === failIndex;
            const isPassed = i < stopIndex || (failIndex === -1 && i <= activeIdx);
            const isSkipped = failIndex !== -1 && i > failIndex;

            return (
              <div
                key={stage.name}
                className={`relative min-w-0 rounded-lg border p-3 transition-all ${
                  isFailed
                    ? "border-rose-500 bg-rose-500/12"
                    : isPassed
                      ? "border-emerald-500/50 bg-emerald-500/8"
                      : isSkipped
                        ? "border-border bg-muted/30 opacity-45"
                        : "border-border bg-background"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-[11px] font-semibold leading-tight">{stage.name}</span>
                  {isFailed ? (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  ) : isPassed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : null}
                </div>
                <code className="block font-mono text-[10px] text-muted-foreground break-all">
                  {framework === "none" ? stage.noneImpl : stage.expressImpl}
                </code>
                {i < STAGES.length - 1 && (
                  <ArrowRight className="hidden xl:block absolute -right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 z-10" />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs flex-wrap">
          <div className="flex items-center gap-2">
            <Badge variant={failIndex === -1 ? "emerald" : "rose"}>
              HTTP {failIndex === -1 ? 201 : STAGES[failIndex].status}
            </Badge>
            <span className="text-muted-foreground">
              {failIndex === -1
                ? "All middleware passed! Message inserted into SQLite and 201 Created returned."
                : STAGES[failIndex].message}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
