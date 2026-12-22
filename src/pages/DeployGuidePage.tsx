import { Cloud, FolderGit2, MonitorSmartphone } from "lucide-react";
import { GithubIcon } from "@/components/ui/github-icon";
import { DeployConfigLab } from "@/components/labs/DeployConfigLab";
import { ArchitectureDiagram } from "@/components/lesson/ArchitectureDiagram";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EXTRACT_REPO_SH = `# 1) Extract ONLY relay/ (backend + frontend + gpui) into a fresh folder
npx degit LowComDenom/webdev-wormhole/relay my-relay-app
cd my-relay-app
# Or from a local clone: cp -r webdev-wormhole/relay my-relay-app && cd my-relay-app

# 2) Initialize a clean Git repo and push to your own GitHub repository
git init -b main && git add -A && git commit -m "Initial Relay app"
gh repo create my-relay-app --public --source=. --remote=origin --push`;

const BACKEND_LOCAL_SH = `cd relay/backend
npm install
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev   # Workers + local D1 SQLite on http://localhost:8787`;

const BACKEND_D1_SH = `cd relay/backend
npx wrangler login
npx wrangler d1 create relay-db
npx wrangler r2 bucket create relay-media
npx wrangler d1 migrations apply relay-db --remote
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler deploy`;

const BACKEND_PRISMA_SH = `cd relay/backend
npm install prisma @prisma/client @prisma/adapter-pg
npx prisma migrate deploy && npx prisma generate
npx wrangler secret put DATABASE_URL
npx wrangler deploy`;

const CLIENT_LOCAL_SH = `cd relay/frontend
npm install
npm run dev   # Vite HMR on :5173 (proxies /api, /auth, /ws -> :8787)`;

const CLIENT_ASSETS_SH = `# Build into relay/frontend/dist/ (served by backend/wrangler.jsonc assets)
cd relay/frontend && npm install && npm run build
cd ../backend && npx wrangler deploy`;

const CLIENT_STATIC_SH = `cd relay/frontend
cp .env.example .env.production
# Set VITE_API_BASE_URL=https://relay-messaging.<account>.workers.dev
npm run build
npx wrangler pages deploy dist --project-name relay-frontend`;

const CLIENT_GPUI_SH = `# Requires Rust stable (Edition 2024)
cd relay/gpui
cp .env.example .env
# Set RELAY_API_URL (http://localhost:8787 or your workers.dev URL)
cargo run --release`;

export function DeployGuidePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Deployment Guide: Workers, D1 &amp; Prisma 7 Postgres</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Relay runs natively on Cloudflare Workers with <strong>D1 SQLite + R2</strong> or optional <strong>Prisma 7 Postgres</strong>, paired with either the Vite web frontend or native GPUI Rust desktop client.
        </p>
      </header>

      {/* Collapsed-by-default standalone /relay starter repo extraction guide */}
      <Card className="border border-primary/40 px-5 py-1">
        <Accordion type="single" collapsible>
          <AccordionItem value="relay-repo-guide" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="space-y-1 pr-3 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <FolderGit2 className="h-4.5 w-4.5 text-primary shrink-0" />
                  <span className="font-display text-sm sm:text-base font-semibold tracking-tight">
                    Deployment-Ready Relay Included in /relay (Backend + Frontend + GPUI)
                  </span>
                </div>
                <p className="text-xs font-normal text-muted-foreground">
                  Expand to extract <code>relay/</code> into your own standalone Git repository before running the commands below.
                </p>
              </div>
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-1 pb-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                A complete, runnable copy of Relay lives in <code>relay/</code> at the repo root: <code>relay/backend/</code> (Workers API, D1 + FTS5 migrations, R2 Range 206 media, Durable Objects, OAuth PKCE &amp; Passkeys, Drizzle &amp; Prisma 7 configs), <code>relay/frontend/</code> (Vite + React 19 + Tailwind v4 SPA), and <code>relay/gpui/</code> (native 120fps GPUI Rust desktop client).
              </p>
              <CodeBlock language="bash" filename="create-your-relay-repo.sh" showLineNumbers={false} code={EXTRACT_REPO_SH} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>

      <ArchitectureDiagram
        diagramId="edge-topology"
        title="Production Edge Topology"
        caption="Click any node to inspect how Relay routes HTTP, WebSockets, SQLite D1, R2 storage, and optional Prisma Postgres."
      />

      <DeployConfigLab />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cloud className="h-4 w-4 text-amber-500" />
              Backend: Local Dev &amp; Edge Deploy
            </CardTitle>
            <CardDescription>Run Wrangler locally or ship to Cloudflare Workers with D1 SQLite or Prisma 7 Postgres.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="d1">
              <TabsList>
                <TabsTrigger value="local">Local (:8787)</TabsTrigger>
                <TabsTrigger value="d1">Workers + D1 + R2</TabsTrigger>
                <TabsTrigger value="prisma">Prisma 7 Postgres</TabsTrigger>
              </TabsList>
              <TabsContent value="local">
                <CodeBlock language="bash" filename="dev-backend.sh" showLineNumbers={false} code={BACKEND_LOCAL_SH} />
              </TabsContent>
              <TabsContent value="d1" className="space-y-2">
                <p className="text-xs text-muted-foreground">Zero cold-start SQLite with FTS5 and zero-egress R2 media storage.</p>
                <CodeBlock language="bash" filename="deploy-d1.sh" showLineNumbers={false} code={BACKEND_D1_SH} />
              </TabsContent>
              <TabsContent value="prisma" className="space-y-2">
                <p className="text-xs text-muted-foreground">Rust-free Prisma 7 TypeScript client configured via <code>prisma.config.ts</code> and <code>@prisma/adapter-pg</code>.</p>
                <CodeBlock language="bash" filename="deploy-prisma-pg.sh" showLineNumbers={false} code={BACKEND_PRISMA_SH} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MonitorSmartphone className="h-4 w-4 text-cyan-500" />
              Clients: Web Frontend &amp; Native GPUI (Rust)
            </CardTitle>
            <CardDescription>Run locally, co-host on one Worker domain, publish to a static CDN, or launch the native Rust client.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="assets">
              <TabsList>
                <TabsTrigger value="local">Web Local</TabsTrigger>
                <TabsTrigger value="assets">Workers Assets</TabsTrigger>
                <TabsTrigger value="static">Static CDN</TabsTrigger>
                <TabsTrigger value="gpui">GPUI (Rust)</TabsTrigger>
              </TabsList>
              <TabsContent value="local">
                <CodeBlock language="bash" filename="dev-frontend.sh" showLineNumbers={false} code={CLIENT_LOCAL_SH} />
              </TabsContent>
              <TabsContent value="assets" className="space-y-2">
                <p className="text-xs text-muted-foreground">Recommended: <code>backend/wrangler.jsonc</code> serves <code>../frontend/dist</code> on the same HTTPS origin (zero CORS).</p>
                <CodeBlock language="bash" filename="deploy-single-domain.sh" showLineNumbers={false} code={CLIENT_ASSETS_SH} />
              </TabsContent>
              <TabsContent value="static" className="space-y-2">
                <p className="text-xs text-muted-foreground">Deploy <code>dist/</code> to Pages/Vercel and set <code>APP_ORIGIN</code> in <code>backend/wrangler.jsonc</code> so cookies and Passkeys match.</p>
                <CodeBlock language="bash" filename="deploy-static-cdn.sh" showLineNumbers={false} code={CLIENT_STATIC_SH} />
              </TabsContent>
              <TabsContent value="gpui" className="space-y-2">
                <p className="text-xs text-muted-foreground">Native 120fps <a href="https://gpui.rs/" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">GPUI</a> desktop app connecting over HTTPS + <code>wss://</code>. Set <code>RELAY_SESSION_COOKIE</code> optionally to reuse a browser OAuth/Passkey session.</p>
                <CodeBlock language="bash" filename="run-gpui.sh" showLineNumbers={false} code={CLIENT_GPUI_SH} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <GithubIcon className="h-4 w-4" />
            Deploying This Teaching Site to GitHub Pages
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
          <p>1. In GitHub → <strong>Settings → Pages</strong>, set Source to <strong>GitHub Actions</strong>.</p>
          <p>2. Pushing to <code>main</code> runs <code>.github/workflows/deploy.yml</code> (<code>typecheck</code>, <code>test</code>, Vite build with <code>VITE_BASE_PATH=/webdev-wormhole/</code> + <code>public/sql-wasm.wasm</code>) and publishes <code>./dist</code>.</p>
        </CardContent>
      </Card>
    </div>
  );
}
