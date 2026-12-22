import { useState } from "react";
import { ExternalLink, Layers, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

type Category =
  | "Languages & Runtimes"
  | "Frontend & Native UI"
  | "Styling & Components"
  | "Backend & Edge"
  | "Databases & Storage"
  | "Auth & Rust Networking"
  | "Testing & Deployment";

interface ToolEntry {
  name: string;
  url: string;
  category: Category;
  usedIn: "Relay" | "Guide Site" | "Both";
  summary: string;
}

const TOOLS: ToolEntry[] = [
  // Languages & Runtimes
  { name: "TypeScript", url: "https://www.typescriptlang.org/", category: "Languages & Runtimes", usedIn: "Both", summary: "Static type system used end-to-end across Relay's backend, frontend, and this interactive guide." },
  { name: "Node.js", url: "https://nodejs.org/", category: "Languages & Runtimes", usedIn: "Both", summary: "Server-side JS/TS runtime powering local tooling, tests, native SQLite, and the Express 5 track." },
  { name: "npm", url: "https://www.npmjs.com/", category: "Languages & Runtimes", usedIn: "Both", summary: "Default Node.js package manager for initializing package.json, installing libraries, and running scripts." },
  { name: "pnpm", url: "https://pnpm.io/", category: "Languages & Runtimes", usedIn: "Relay", summary: "Fast, disk-efficient Node.js package manager with strict node_modules isolation and pnpm-lock.yaml." },
  { name: "Bun", url: "https://bun.sh/", category: "Languages & Runtimes", usedIn: "Relay", summary: "All-in-one fast JavaScript/TypeScript runtime and package manager track (bun add, bunx, bun.lock)." },
  { name: "Git", url: "https://git-scm.com/", category: "Testing & Deployment", usedIn: "Both", summary: "Distributed version control used to initialize Relay, manage .gitignore, and track commit history." },
  { name: "Rust", url: "https://www.rust-lang.org/", category: "Languages & Runtimes", usedIn: "Relay", summary: "Systems language (Edition 2024) powering the native 120fps GPUI desktop client track." },
  { name: "PowerShell", url: "https://learn.microsoft.com/powershell/", category: "Languages & Runtimes", usedIn: "Relay", summary: "Cross-platform & Windows shell alternative to Bash for Relay's curl verification and deployment scripts." },
  { name: "Zod", url: "https://zod.dev/", category: "Languages & Runtimes", usedIn: "Relay", summary: "TypeScript-first runtime schema validator (v4) securing API inputs and inferring static types." },

  // Frontend & Native UI
  { name: "React", url: "https://react.dev/", category: "Frontend & Native UI", usedIn: "Both", summary: "Primary UI track (React 19) with Actions, useOptimistic, and the React Compiler." },
  { name: "Svelte", url: "https://svelte.dev/", category: "Frontend & Native UI", usedIn: "Relay", summary: "Optional UI track (Svelte 5) using compiled fine-grained Runes ($state, $derived, $props)." },
  { name: "SolidJS", url: "https://www.solidjs.com/", category: "Frontend & Native UI", usedIn: "Relay", summary: "Optional UI track (SolidJS 2) with fine-grained signals and zero Virtual DOM overhead." },
  { name: "Vue.js", url: "https://vuejs.org/", category: "Frontend & Native UI", usedIn: "Relay", summary: "Optional UI track (Vue 3.6) powered by Alien Signals and opt-in Vapor Mode." },
  { name: "Angular", url: "https://angular.dev/", category: "Frontend & Native UI", usedIn: "Relay", summary: "Optional UI track (Angular 22) featuring zoneless OnPush, Signal Forms, and httpResource()." },
  { name: "GPUI", url: "https://gpui.rs/", category: "Frontend & Native UI", usedIn: "Relay", summary: "GPU-accelerated Rust UI framework from Zed powering Relay's native desktop client track." },
  { name: "Vite", url: "https://vite.dev/", category: "Frontend & Native UI", usedIn: "Both", summary: "Fast dev server (HMR + /api proxy) and production bundler for Relay and WebDev Wormhole." },
  { name: "React Router", url: "https://reactrouter.com/", category: "Frontend & Native UI", usedIn: "Guide Site", summary: "Client-side routing powering navigation across lessons, labs, sandbox, and guides." },

  // Styling & Components
  { name: "Tailwind CSS", url: "https://tailwindcss.com/", category: "Styling & Components", usedIn: "Both", summary: "Utility-first CSS framework (v4) with CSS-first @theme inline tokens and container queries." },
  { name: "shadcn/ui", url: "https://ui.shadcn.com/", category: "Styling & Components", usedIn: "Guide Site", summary: "Accessible, copy-owned React component primitives used to construct this teaching tool." },
  { name: "Radix UI", url: "https://www.radix-ui.com/", category: "Styling & Components", usedIn: "Guide Site", summary: "Unstyled, WAI-ARIA accessible primitives (dialogs, tabs, sheets, popovers, accordions)." },
  { name: "Lucide", url: "https://lucide.dev/", category: "Styling & Components", usedIn: "Guide Site", summary: "Crisp open-source SVG icon set used throughout navigation, labs, and Relay UI." },

  // Backend & Edge
  { name: "Cloudflare Workers", url: "https://workers.cloudflare.com/", category: "Backend & Edge", usedIn: "Relay", summary: "V8 Isolate serverless platform running Relay's Web Standard API natively at the global edge." },
  { name: "Cloudflare Durable Objects", url: "https://developers.cloudflare.com/durable-objects/", category: "Backend & Edge", usedIn: "Relay", summary: "Strongly consistent edge coordinators powering Relay's hibernatable WebSocket chat rooms." },
  { name: "Wrangler", url: "https://developers.cloudflare.com/workers/wrangler/", category: "Backend & Edge", usedIn: "Relay", summary: "Cloudflare CLI & Miniflare local simulator for D1 migrations, secrets, and edge deploys." },
  { name: "Express", url: "https://expressjs.com/", category: "Backend & Edge", usedIn: "Relay", summary: "Optional Node.js web framework track (Express 5) with async error forwarding and middleware." },

  // Databases & Storage
  { name: "SQLite", url: "https://www.sqlite.org/", category: "Databases & Storage", usedIn: "Both", summary: "Primary relational database engine covering DDL, joins, CTEs, window functions, and FTS5." },
  { name: "Cloudflare D1", url: "https://developers.cloudflare.com/d1/", category: "Databases & Storage", usedIn: "Relay", summary: "Serverless SQLite database with global read replication and 30-day Time Travel backups." },
  { name: "Cloudflare R2", url: "https://developers.cloudflare.com/r2/", category: "Databases & Storage", usedIn: "Relay", summary: "Zero-egress S3-compatible object storage serving Relay images and HTTP 206 Range audio." },
  { name: "Drizzle ORM", url: "https://orm.drizzle.team/", category: "Databases & Storage", usedIn: "Relay", summary: "Optional type-safe TypeScript SQL ORM supporting D1 batch transactions and schema migrations." },
  { name: "PostgreSQL", url: "https://www.postgresql.org/", category: "Databases & Storage", usedIn: "Relay", summary: "Optional relational database path featuring native ENUMs, unnest(), tsvector, and GIN indexes." },
  { name: "Prisma", url: "https://www.prisma.io/", category: "Databases & Storage", usedIn: "Relay", summary: "Optional Postgres ORM & pooled edge database path (Prisma 7 Rust-free client + prisma.config.ts)." },
  { name: "sql.js", url: "https://sql.js.org/", category: "Databases & Storage", usedIn: "Guide Site", summary: "WebAssembly build of SQLite powering the Live SQLite Workbench directly inside your browser." },

  // Auth & Rust Networking
  { name: "SimpleWebAuthn", url: "https://simplewebauthn.dev/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "TypeScript WebAuthn/FIDO2 server library verifying passkey registrations and assertions." },
  { name: "WebAuthn Guide", url: "https://webauthn.guide/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "Interactive specification guide for hardware-backed passwordless passkey ceremonies." },
  { name: "Tokio", url: "https://tokio.rs/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "Asynchronous Rust runtime driving HTTPS requests and WebSocket streams in the GPUI client." },
  { name: "Serde", url: "https://serde.rs/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "Rust serialization framework mapping JSON DTOs cleanly between Workers and GPUI." },
  { name: "reqwest", url: "https://docs.rs/reqwest/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "Rust HTTPS client with rustls and persistent cookie jars for Relay session auth." },
  { name: "tokio-tungstenite", url: "https://docs.rs/tokio-tungstenite/", category: "Auth & Rust Networking", usedIn: "Relay", summary: "Async Rust WebSocket client connecting GPUI to Relay's wss:// Durable Object rooms." },

  // Testing & Deployment
  { name: "Vitest", url: "https://vitest.dev/", category: "Testing & Deployment", usedIn: "Both", summary: "Vite-native TypeScript unit & integration test runner verifying search, curriculum, and API logic." },
  { name: "curl", url: "https://curl.se/", category: "Testing & Deployment", usedIn: "Relay", summary: "Command-line HTTP client used in Module 3 shell scripts to test auth cookies, REST routes, and IDOR guards." },
  { name: "Cloudflare Pages", url: "https://pages.cloudflare.com/", category: "Testing & Deployment", usedIn: "Relay", summary: "Global static CDN hosting option for standalone Relay frontend deployments." },
  { name: "GitHub Pages", url: "https://pages.github.com/", category: "Testing & Deployment", usedIn: "Guide Site", summary: "Static site host serving WebDev Wormhole directly from the repository." },
  { name: "GitHub Actions", url: "https://github.com/features/actions", category: "Testing & Deployment", usedIn: "Guide Site", summary: "CI/CD workflow running typecheck, tests, Vite builds, and automated GitHub Pages deploys." },
];

const CATEGORIES: Array<Category | "All"> = [
  "All",
  "Languages & Runtimes",
  "Frontend & Native UI",
  "Styling & Components",
  "Backend & Edge",
  "Databases & Storage",
  "Auth & Rust Networking",
  "Testing & Deployment",
];

export function ResourcesPage() {
  const [category, setCategory] = useState<Category | "All">("All");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = TOOLS.filter(
    (t) =>
      (category === "All" || t.category === category) &&
      (!q || t.name.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
  );

  const visibleCategories = CATEGORIES.filter((c): c is Category => c !== "All" && filtered.some((t) => t.category === c));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <header className="space-y-4">
        <div className="space-y-1 max-w-3xl">
          <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider">
            <Layers className="h-4 w-4" />
            <span>Official Documentation &amp; Homepages</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Frameworks &amp; Software Directory</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Direct homepage links for all {TOOLS.length} languages, frameworks, databases, libraries, and platforms used to build <strong>Relay</strong> and this interactive teaching guide.
          </p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by framework, database, or library..." className="pl-9" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-all ${
                category === c
                  ? "border-primary bg-primary text-primary-foreground starlight-btn-primary"
                  : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      {visibleCategories.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">No tools matched "{query}".</p>
      ) : (
        <div className="space-y-8">
          {visibleCategories.map((cat) => (
            <section key={cat} className="space-y-3">
              <h2 className="text-base font-bold tracking-tight border-b border-border pb-2">{cat}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.filter((t) => t.category === cat).map((tool) => (
                  <a
                    key={tool.name}
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl border border-border bg-card nebula-glass-sm p-4 flex flex-col justify-between gap-3 hover:border-primary/60 transition-colors min-w-0"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold group-hover:text-primary transition-colors flex items-center gap-1.5 truncate">
                          {tool.name}
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                        </span>
                        <Badge variant={tool.usedIn === "Relay" ? "indigo" : tool.usedIn === "Both" ? "emerald" : "secondary"} className="text-[10px] shrink-0">
                          {tool.usedIn}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{tool.summary}</p>
                    </div>
                    <span className="text-[11px] font-mono text-primary/80 truncate">{tool.url.replace(/^https?:\/\//, "")}</span>
                  </a>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
