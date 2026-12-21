import { Cloud, Database, Github } from "lucide-react";
import { DeployConfigLab } from "@/components/labs/DeployConfigLab";
import { ArchitectureDiagram } from "@/components/lesson/ArchitectureDiagram";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DeployGuidePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Deployment Guide: Cloudflare Workers, D1 & Prisma Postgres
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Relay is written natively for Cloudflare Workers. Follow the interactive generator and step-by-step checklists below to ship with either <strong>Cloudflare D1 SQLite + R2</strong> or the optional <strong>Prisma Postgres</strong> edge path.
        </p>
      </header>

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
              Path B: Optional Prisma Postgres on Workers
            </CardTitle>
            <CardDescription>Managed PostgreSQL with edge connection pooling for JSONB, pgvector, and Prisma Studio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CodeBlock
              language="bash"
              filename="deploy-prisma-pg.sh"
              showLineNumbers={false}
              code={`npm install prisma @prisma/client @prisma/extension-accelerate
npx prisma init --datasource-provider postgresql
npx prisma migrate deploy
npx prisma generate --no-engine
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
