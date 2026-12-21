import { Cloud, Cpu, Database, FolderGit2, Github, MonitorSmartphone } from "lucide-react";
import { DeployConfigLab } from "@/components/labs/DeployConfigLab";
import { ArchitectureDiagram } from "@/components/lesson/ArchitectureDiagram";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DeployGuidePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Deployment Guide: Cloudflare Workers, D1 & Prisma 7 Postgres
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Relay is written natively for Cloudflare Workers. Follow the starter repository guide, interactive generator, and step-by-step checklists below to ship with either <strong>Cloudflare D1 SQLite + R2</strong> or the optional <strong>Prisma 7 Postgres</strong> edge path.
        </p>
      </header>

      {/* Deployment-Ready Relay Folder & Standalone Repo Guide (collapsed by default) */}
      <Card className="border border-primary/40 px-5 py-1">
        <Accordion type="single" collapsible>
          <AccordionItem value="relay-repo-guide" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="flex flex-wrap items-center justify-between gap-2 w-full pr-3 text-left">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FolderGit2 className="h-4.5 w-4.5 text-primary shrink-0" />
                    <span className="font-display text-sm sm:text-base font-semibold tracking-tight">
                      Deployment-Ready Relay Included in /relay (Backend + Frontend + GPUI)
                    </span>
                  </div>
                  <p className="text-xs font-normal text-muted-foreground">
                    Expand for instructions on creating your own standalone repository from <code>relay/</code> and running the backend, web frontend, or native GPUI Rust client.
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-1 pb-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                A complete, deployment-ready copy of <strong>Relay</strong> lives in the <code>relay/</code> directory at the root of the <code>webdev-wormhole</code> repository—split into <strong><code>relay/backend/</code></strong> (Cloudflare Workers entrypoint, D1 SQLite + FTS5 migrations, R2 HTTP 206 media streaming, Durable Objects WebSocket rooms, OAuth PKCE &amp; Passkeys, Zod 4 validators, BM25/fuzzy search, plus Drizzle &amp; Prisma 7 configs), <strong><code>relay/frontend/</code></strong> (Vite 6 + React 19 + TypeScript + Tailwind CSS v4 SPA wired to <code>/api</code> and WebSockets), and <strong><code>relay/gpui/</code></strong> (native 120fps Rust desktop client built with GPUI connecting over HTTPS + <code>wss://</code>).
              </p>
              <div className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
                <p className="font-semibold text-foreground text-sm">
                  Create Your Own Standalone Repository From <code>relay/</code>
                </p>
                <p>
                  Extract just the <code>relay/</code> folder (containing <code>backend/</code>, <code>frontend/</code>, and <code>gpui/</code>) into a brand-new Git repository with clean commit history:
                </p>
              </div>
              <CodeBlock
                language="bash"
                filename="create-your-relay-repo.sh"
                showLineNumbers={false}
                code={`# 1) Copy ONLY the relay/ folder (backend + frontend + gpui) into a new project directory
npx degit LowComDenom/webdev-wormhole/relay my-relay-app
cd my-relay-app

# Alternative if you already cloned webdev-wormhole locally:
#   cp -r webdev-wormhole/relay my-relay-app && cd my-relay-app

# 2) Initialize a fresh Git repository and create your first commit
git init -b main
git add -A
git commit -m "Initial Relay messaging app (backend + frontend + gpui)"

# 3) Create a new GitHub repo (using GitHub CLI) and push—or create one on github.com and add origin
gh repo create my-relay-app --public --source=. --remote=origin --push
# Manual alternative:
#   git remote add origin https://github.com/<your-username>/my-relay-app.git
#   git push -u origin main

# 4) Terminal 1: Start the Cloudflare Workers backend + local D1 SQLite on :8787
cd backend
npm install
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev

# 5) Terminal 2: Start the Vite frontend dev server on :5173 (proxies /api & /auth to :8787)
cd frontend
npm install
npm run dev

# 6) Optional Native Desktop Client: Run the GPUI (Rust) client against local or deployed Relay
cd gpui
cp .env.example .env
# Edit RELAY_API_URL in .env, then launch:
cargo run --release`}
              />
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

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cloud className="h-4 w-4 text-amber-500" />
              Path A: Cloudflare Workers + D1 SQLite + R2
            </CardTitle>
            <CardDescription>Zero cold-start, globally co-located SQLite with FTS5 and zero-egress media storage.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CodeBlock
              language="bash"
              filename="deploy-d1.sh"
              showLineNumbers={false}
              code={`npx wrangler login
npx wrangler d1 create relay-db
npx wrangler r2 bucket create relay-media
npx wrangler d1 migrations apply relay-db --remote
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler deploy`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-indigo-500" />
              Path B: Optional Prisma 7 Postgres on Workers
            </CardTitle>
            <CardDescription>Rust-free Prisma 7 TypeScript client with <code>prisma.config.ts</code> and edge connection pooling.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CodeBlock
              language="bash"
              filename="deploy-prisma-pg.sh"
              showLineNumbers={false}
              code={`npm install prisma @prisma/client @prisma/adapter-pg
npx prisma init --datasource-provider postgresql
npx prisma migrate deploy
npx prisma generate
npx wrangler secret put DATABASE_URL
npx wrangler deploy`}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MonitorSmartphone className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            Running Locally &amp; Deploying the Relay Frontend (<code>relay/frontend/</code>)
          </CardTitle>
          <CardDescription>
            Vite handles instant local HMR with automatic <code>/api</code> &amp; WebSocket proxying to Wrangler on <code>:8787</code>, and builds static assets into <code>relay/frontend/dist/</code> for production.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Option A: Single-Domain Deploy via Workers Static Assets (Recommended)
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              <code>relay/backend/wrangler.jsonc</code> points <code>assets.directory</code> at <code>../frontend/dist</code>. Build the frontend first, then deploy the Worker—both UI and API share one HTTPS origin with zero CORS setup.
            </p>
            <CodeBlock
              language="bash"
              filename="deploy-frontend-with-worker.sh"
              showLineNumbers={false}
              code={`# 1) Build the production Vite bundle into relay/frontend/dist/
cd relay/frontend
npm install
npm run build

# 2) Deploy backend + built frontend together to Cloudflare Workers
cd ../backend
npx wrangler deploy`}
            />
          </div>
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Option B: Standalone Static Host (Cloudflare Pages / Vercel / GitHub Pages)
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Point <code>VITE_API_BASE_URL</code> at your deployed Worker URL, build <code>dist/</code>, and publish to any static CDN. Update <code>APP_ORIGIN</code> in <code>backend/wrangler.jsonc</code> so cookies and Passkeys match your frontend domain.
            </p>
            <CodeBlock
              language="bash"
              filename="deploy-frontend-standalone.sh"
              showLineNumbers={false}
              code={`cd relay/frontend
cp .env.example .env.production
# Edit .env.production:
#   VITE_API_BASE_URL=https://relay-messaging.<account>.workers.dev
npm run build

# Publish relay/frontend/dist/ with Cloudflare Pages (or Vercel / Netlify)
npx wrangler pages deploy dist --project-name relay-frontend`}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-4 w-4 text-amber-500" />
            Connecting the Native GPUI (Rust) Client (<code>relay/gpui/</code>) to Your Deployed Backend
          </CardTitle>
          <CardDescription>
            Build a GPU-accelerated desktop client powered by <a href="https://gpui.rs/" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">GPUI</a> that connects directly to your deployed Cloudflare Workers HTTPS &amp; <code>wss://</code> endpoints—no browser engine required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Requires the Rust stable toolchain (Edition 2024). Point <code>RELAY_API_URL</code> at your live <code>workers.dev</code> URL (or <code>http://localhost:8787</code> for local testing) and optionally supply <code>RELAY_SESSION_COOKIE</code> if signing in via browser OAuth/Passkey first.
          </p>
          <CodeBlock
            language="bash"
            filename="run-gpui-client.sh"
            showLineNumbers={false}
            code={`cd relay/gpui
cp .env.example .env
# Edit .env:
#   RELAY_API_URL=https://relay-messaging.<your-subdomain>.workers.dev
#   # Optional if reusing an OAuth/Passkey session cookie from your browser:
#   # RELAY_SESSION_COOKIE=<value>

# Launch optimized native desktop client (Metal / Vulkan / DirectX)
cargo run --release`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Github className="h-4 w-4" />
            Deploying This Teaching Tool to GitHub Pages
          </CardTitle>
          <CardDescription>
            This repository ships with <code>.github/workflows/deploy.yml</code> configured for automatic deployment on push to <code>main</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            1. Open your GitHub repository → <strong>Settings → Pages</strong> and set Source to <strong>GitHub Actions</strong>.
          </p>
          <p>
            2. Every push to <code>main</code> runs <code>npm run typecheck</code>, <code>npm test</code>, builds with <code>VITE_BASE_PATH=/webdev-wormhole/</code> (including <code>public/sql-wasm.wasm</code>), and publishes <code>./dist</code> to GitHub Pages.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
