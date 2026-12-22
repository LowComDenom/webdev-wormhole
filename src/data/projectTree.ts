import type { StackSelection } from "@/context/StackContext";
import { ALL_LESSONS, getVisibleLessons, matchesStack } from "./curriculum";

export type FileStatus = "created" | "modified" | "existing";
export interface ResolvedFileEntry { path: string; name: string; note: string; status: FileStatus; introducedIn: string }
export interface TreeFolderNode { kind: "folder"; name: string; path: string; hasActivity: boolean; children: TreeNode[] }
export interface TreeFileNode { kind: "file"; name: string; path: string; note: string; status: FileStatus; introducedIn: string }
export type TreeNode = TreeFolderNode | TreeFileNode;
export interface RelayTreeSnapshot { root: TreeFolderNode; filesSoFar: number; totalProjectFiles: number; createdCount: number; modifiedCount: number; activeFiles: ResolvedFileEntry[] }

const GPUI_MAP: Record<string, string> = {
  "frontend/package.json": "gpui/Cargo.toml", "frontend/tsconfig.json": "gpui/Cargo.toml",
  "frontend/vite.config.ts": "gpui/README.md", "frontend/index.html": "gpui/src/theme.rs",
  "frontend/src/main.tsx": "gpui/src/main.rs", "frontend/src/App.tsx": "gpui/src/app.rs",
  "frontend/src/lib/api.ts": "gpui/src/api.rs", "frontend/src/lib/waveform.ts": "gpui/src/waveform.rs",
  "frontend/src/lib/parseSearch.ts": "gpui/src/search.rs", "frontend/src/index.css": "gpui/src/theme.rs",
  "frontend/src/styles/motion.css": "gpui/src/theme.rs", "frontend/.env.example": "gpui/.env.example",
};

export function resolveStackFilePath(templatePath: string, stack: StackSelection): string {
  const uiExt = { react: "tsx", solid: "tsx", svelte: "svelte", vue: "vue", angular: "component.ts", gpui: "rs" }[stack.frontend];
  const dbInit = { drizzle: "src/db/schema.ts", postgres: "migrations/0001_init_pg.sql", sqlite: "migrations/0001_init.sql" }[stack.database];
  const dbQueries = { drizzle: "src/db/queries.drizzle.ts", postgres: "src/db/queries.pg.sql", sqlite: "src/db/queries.ts" }[stack.database];
  const dbFts = { drizzle: "src/db/search.ts", postgres: "migrations/0002_fts_pg.sql", sqlite: "migrations/0002_fts5.sql" }[stack.database];

  let out = templatePath
    .replaceAll("{uiExt}", uiExt)
    .replaceAll("{shellExt}", stack.shell === "powershell" ? "ps1" : "sh")
    .replaceAll("{routerFile}", stack.backend === "express" ? "app.express.ts" : "router.ts")
    .replaceAll("{backendSuffix}", stack.backend === "express" ? ".express.ts" : ".ts")
    .replaceAll("{dbInitFile}", dbInit)
    .replaceAll("{dbQueriesFile}", dbQueries)
    .replaceAll("{dbFtsFile}", dbFts);

  if (stack.frontend === "gpui") {
    if (out in GPUI_MAP) return GPUI_MAP[out];
    if (out.startsWith("frontend/src/components/") && out.endsWith(".rs")) {
      const snake = out.split("/").pop()!.replace(/\.rs$/, "").replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
      return `gpui/src/components/${snake}.rs`;
    }
  }
  if (stack.frontend === "angular" && out.endsWith(".component.ts")) {
    const parts = out.split("/");
    const kebab = parts.pop()!.replace(/\.component\.ts$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    return [...parts, `${kebab}.component.ts`].join("/");
  }
  return out;
}

export function resolveStackText(text: string, stack: StackSelection): string {
  return text.replace(/`([^`]+)`/g, (_m, inner: string) => `\`${resolveStackFilePath(inner, stack)}\``);
}

function insertPath(root: TreeFolderNode, entry: ResolvedFileEntry) {
  const segs = entry.path.split("/").filter(Boolean);
  let cur = root;
  for (let i = 0; i < segs.length - 1; i++) {
    const folderPath = segs.slice(0, i + 1).join("/");
    let next = cur.children.find((c): c is TreeFolderNode => c.kind === "folder" && c.name === segs[i]);
    if (!next) { next = { kind: "folder", name: segs[i], path: folderPath, hasActivity: false, children: [] }; cur.children.push(next); }
    if (entry.status !== "existing") next.hasActivity = true;
    cur = next;
  }
  cur.children.push({ kind: "file", name: segs[segs.length - 1], path: entry.path, note: entry.note, status: entry.status, introducedIn: entry.introducedIn });
}

function sortTree(node: TreeFolderNode) {
  node.children.sort((a, b) => (a.kind !== b.kind ? (a.kind === "folder" ? -1 : 1) : a.name.localeCompare(b.name)));
  node.children.forEach((c) => c.kind === "folder" && sortTree(c));
}

export function buildRelayTreeForLesson(lessonSlug: string, stack: StackSelection): RelayTreeSnapshot {
  const visible = getVisibleLessons(stack);
  const directIdx = visible.findIndex((l) => l.slug === lessonSlug);
  // If viewing a track-exclusive lesson directly while on another stack, fall back to its global position
  const effectiveList = directIdx !== -1 ? visible : ALL_LESSONS.filter((l) => matchesStack(l.when, stack) || l.slug === lessonSlug);
  const effectiveIdx = Math.max(0, effectiveList.findIndex((l) => l.slug === lessonSlug));
  const totalSet = new Set(
    effectiveList.flatMap((l) =>
      l.walkthrough.createdFiles.filter((f) => matchesStack(f.when, stack)).map((f) => resolveStackFilePath(f.path, stack))
    )
  );
  const map = new Map<string, ResolvedFileEntry>();

  for (let i = 0; i <= effectiveIdx; i++) {
    const lesson = effectiveList[i];
    const isCurrent = i === effectiveIdx;
    for (const f of lesson.walkthrough.createdFiles.filter((x) => matchesStack(x.when, stack))) {
      const p = resolveStackFilePath(f.path, stack);
      const prev = map.get(p);
      map.set(p, { path: p, name: p.split("/").pop() ?? p, note: f.note, status: isCurrent ? "created" : "existing", introducedIn: prev?.introducedIn ?? lesson.number });
    }
    if (isCurrent) {
      for (const f of (lesson.walkthrough.modifiedFiles ?? []).filter((x) => matchesStack(x.when, stack))) {
        const p = resolveStackFilePath(f.path, stack);
        const prev = map.get(p);
        map.set(p, { path: p, name: p.split("/").pop() ?? p, note: f.note, status: prev ? "modified" : "created", introducedIn: prev?.introducedIn ?? lesson.number });
      }
    }
  }

  const root: TreeFolderNode = { kind: "folder", name: "relay", path: "", hasActivity: true, children: [] };
  let createdCount = 0;
  let modifiedCount = 0;
  const activeFiles: ResolvedFileEntry[] = [];
  for (const e of map.values()) {
    insertPath(root, e);
    if (e.status === "created") { createdCount++; activeFiles.push(e); }
    else if (e.status === "modified") { modifiedCount++; activeFiles.push(e); }
  }
  sortTree(root);
  return { root, filesSoFar: map.size, totalProjectFiles: totalSet.size, createdCount, modifiedCount, activeFiles };
}
