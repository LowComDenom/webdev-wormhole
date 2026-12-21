import { Cloud, Database, FolderGit2, Github } from "lucide-react";
import { DeployConfigLab } from "@/components/labs/DeployConfigLab";
import { ArchitectureDiagram } from "@/components/lesson/ArchitectureDiagram";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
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
      <Card className="border-2 border-dashed border-primary/70 bg-card/95 px-5 py-1">
        <Accordion type="single" collapsible>
          <AccordionItem value="relay-repo-guide" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="flex flex-wrap items-center justify-between gap-2 w-full pr-3 text-left">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FolderGit2 className="h-4.5 w-4.5 text-primary shrink-0" />
                    <span className="font-stencil text-base tracking-wide uppercase">
                      Deployment-Ready Relay App Included in /relay
                    </span>
                    <Badge variant="emerald" className="font-mono text-[10.5px]">
                      /relay
                    </Badge>
                  </div>
                  <p className="text-xs font-normal text-muted-foreground">
                    Click to expand the step-by-step guide for creating your own standalone Git repository from the root <code>relay/</code> folder.
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-1 pb-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                A complete, deployment-ready copy of <strong>Relay</strong> (Cloudflare Workers entrypoint, D1 SQLite + FTS5 migrations, R2 HTTP 206 media streaming, Durable Objects WebSocket rooms, OAuth PKCE &amp; Passkeys, Zod 4 validators, BM25/fuzzy search, plus optional Drizzle &amp; Prisma 7 configs) lives in the <code>relay/</code> directory at the root of the <code>webdev-wormhole</code> repository.
              </p>
              <div className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
                <p className="font-semibold text-foreground text-sm">
                  Create Your Own Standalone Repository From <code>relay/</code>
                </p>
                <p>
                  Extract just the <code>relay/</code> folder into a brand-new Git repository (with clean commit history) so you can customize, version, and deploy your own Relay instance independently:
                </p>
              </div>
              <CodeBlock
                language="bash"
                filename="create-your-relay-repo.sh"
                showLineNumbers={false}
                code={`# 1) Copy ONLY the relay/ folder into a new project directory (no course website files)
npx degit LowComDenom/webdev-wormhole/relay my-relay-app
cd my-relay-app

# Alternative if you already cloned webdev-wormhole locally:
#   cp -r webdev-wormhole/relay my-relay-app && cd my-relay-app

# 2) Initialize a fresh Git repository and create your first commit
git init -b main
git add -A
git commit -m "Initial Relay messaging app"

# 3) Create a new GitHub repo (using GitHub CLI) and push—or create one on github.com and add origin
gh repo create my-relay-app --public --source=. --remote=origin --push
# Manual alternative:
#   git remote add origin https://github.com/<your-username>/my-relay-app.git
#   git push -u origin main

# 4) Install dependencies, run local D1 migrations, and boot Wrangler dev
npm install
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev`}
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
