import { useNavigate, useParams } from "react-router-dom";
import type { LabId } from "@/data/types";
import { renderLab } from "@/components/lesson/LessonRenderer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const LAB_CATALOG: Array<{ id: LabId; label: string; desc: string }> = [
  { id: "sql-workbench", label: "SQLite Workbench", desc: "Real in-browser sql.js WASM database with Relay schema, CTEs, window functions, and EXPLAIN QUERY PLAN." },
  { id: "search-algorithm", label: "Search & BM25 Lab", desc: "Compare Substring, TF-IDF, Okapi BM25, and Hybrid fuzzy search across message text, OCR, and transcripts." },
  { id: "auth-ceremony", label: "OAuth & Passkeys", desc: "Real Web Crypto API PKCE S256 bundles and ECDSA P-256 passkey keypair registration & assertion signing." },
  { id: "framework-comparator", label: "6-Framework UI Lab", desc: "Compare React 19, Svelte 5, SolidJS 2, Vue 3.6, Angular 22, and native GPUI (Rust) reactivity models side by side." },
  { id: "media-waveform", label: "Media & Waveform", desc: "Inspect file magic bytes, synthesize playable voice notes, scrub waveforms, and simulate HTTP 206 Range slices." },
  { id: "animation-studio", label: "Tailwind Motion Studio", desc: "Design spring cubic-bezier curves, CSS Houdini @property borders, typing waves, and reduced-motion modes." },
  { id: "middleware-pipeline", label: "Middleware Pipeline", desc: "Trace HTTP 201, 401, 403, and 400 requests through Zero-Framework Web Standard vs Express 5 pipelines." },
  { id: "ts-event-loop", label: "TS & Event Loop", desc: "Step through Node.js Call Stack, Microtask, and Timer queues plus TypeScript discriminated union narrowing." },
  { id: "deploy-config", label: "Deploy Config Gen", desc: "Generate copyable wrangler.jsonc, drizzle.config.ts, prisma/schema.prisma, and prisma.config.ts files live." },
];

export function LabsPage() {
  const { labId } = useParams();
  const navigate = useNavigate();
  const active: LabId = LAB_CATALOG.some((l) => l.id === labId) ? (labId as LabId) : "sql-workbench";
  const currentMeta = LAB_CATALOG.find((l) => l.id === active) ?? LAB_CATALOG[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Interactive Engineering Labs</h1>
        <p className="text-sm text-muted-foreground">
          Hands-on sandboxes embedded across the curriculum—jump directly into any simulator below.
        </p>
      </header>

      <Tabs value={active} onValueChange={(v) => navigate(`/labs/${v}`)}>
        <TabsList className="h-auto p-1.5">
          {LAB_CATALOG.map((lab) => (
            <TabsTrigger key={lab.id} value={lab.id}>
              {lab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <p className="text-xs text-muted-foreground pt-1">{currentMeta.desc}</p>

        {LAB_CATALOG.map((lab) => (
          <TabsContent key={lab.id} value={lab.id}>
            {lab.id === active && renderLab(lab.id)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
