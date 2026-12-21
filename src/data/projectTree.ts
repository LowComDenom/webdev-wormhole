import type { StackSelection } from "@/context/StackContext";
import { ALL_LESSONS } from "./curriculum";

export type FileStatus = "created" | "modified" | "existing";

export interface ResolvedFileEntry {
  path: string;
  name: string;
  note: string;
  status: FileStatus;
  introducedIn: string;
}

export interface TreeFolderNode {
  kind: "folder";
  name: string;
  path: string;
  hasActivity: boolean;
  children: TreeNode[];
}

export interface TreeFileNode {
  kind: "file";
  name: string;
  path: string;
  note: string;
  status: FileStatus;
  introducedIn: string;
}

export type TreeNode = TreeFolderNode | TreeFileNode;

export interface RelayTreeSnapshot {
  root: TreeFolderNode;
  filesSoFar: number;
  totalProjectFiles: number;
  createdCount: number;
  modifiedCount: number;
  activeFiles: ResolvedFileEntry[];
}

/**
 * Resolves stack-aware file path tokens so the user's running Relay directory
 * tree reflects their chosen Frontend, Backend, and Database path.
 */
export function resolveStackFilePath(templatePath: string, stack: StackSelection): string {
  const uiExt =
    stack.frontend === "svelte"
      ? "svelte"
      : stack.frontend === "vue"
        ? "vue"
        : stack.frontend === "angular"
          ? "component.ts"
          : "tsx";

  const routerFile = stack.backend === "express" ? "app.express.ts" : "router.ts";
  const backendSuffix = stack.backend === "express" ? ".express.ts" : ".ts";
  const dbInitFile =
    stack.database === "drizzle"
      ? "src/db/schema.ts"
      : stack.database === "postgres"
        ? "migrations/0001_init_pg.sql"
        : "migrations/0001_init.sql";
  const dbQueriesFile =
    stack.database === "drizzle"
      ? "src/db/queries.drizzle.ts"
      : stack.database === "postgres"
        ? "src/db/queries.pg.sql"
        : "src/db/queries.ts";
  const dbThreadFile =
    stack.database === "drizzle"
      ? "src/db/messages.ts"
      : stack.database === "postgres"
        ? "queries/thread-page.pg.sql"
        : "queries/thread-page.sql";
  const dbStatsFile =
    stack.database === "drizzle"
      ? "src/db/stats.ts"
      : stack.database === "postgres"
        ? "queries/user-stats.pg.sql"
        : "queries/user-stats.sql";
  const dbFtsFile =
    stack.database === "drizzle"
      ? "src/db/search.ts"
      : stack.database === "postgres"
        ? "migrations/0002_fts_pg.sql"
        : "migrations/0002_fts5.sql";

  let out = templatePath
    .replaceAll("{uiExt}", uiExt)
    .replaceAll("{routerFile}", routerFile)
    .replaceAll("{backendSuffix}", backendSuffix)
    .replaceAll("{dbInitFile}", dbInitFile)
    .replaceAll("{dbQueriesFile}", dbQueriesFile)
    .replaceAll("{dbThreadFile}", dbThreadFile)
    .replaceAll("{dbStatsFile}", dbStatsFile)
    .replaceAll("{dbFtsFile}", dbFtsFile);

  // Convert PascalCase component filenames to kebab-case for Angular 22 convention
  if (stack.frontend === "angular" && out.endsWith(".component.ts")) {
    const parts = out.split("/");
    const file = parts.pop()!;
    const kebab = file
      .replace(/\.component\.ts$/, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .toLowerCase();
    parts.push(`${kebab}.component.ts`);
    out = parts.join("/");
  }

  return out;
}

function insertPath(root: TreeFolderNode, entry: ResolvedFileEntry) {
  const segments = entry.path.split("/").filter(Boolean);
  let cursor = root;

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    const folderPath = segments.slice(0, i + 1).join("/");
    let next = cursor.children.find(
      (c): c is TreeFolderNode => c.kind === "folder" && c.name === seg
    );
    if (!next) {
      next = { kind: "folder", name: seg, path: folderPath, hasActivity: false, children: [] };
      cursor.children.push(next);
    }
    if (entry.status !== "existing") next.hasActivity = true;
    cursor = next;
  }

  const fileName = segments[segments.length - 1];
  cursor.children.push({
    kind: "file",
    name: fileName,
    path: entry.path,
    note: entry.note,
    status: entry.status,
    introducedIn: entry.introducedIn,
  });
}

function sortTree(node: TreeFolderNode) {
  node.children.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const child of node.children) {
    if (child.kind === "folder") sortTree(child);
  }
}

export function buildRelayTreeForLesson(
  lessonSlug: string,
  stack: StackSelection
): RelayTreeSnapshot {
  const targetIdx = ALL_LESSONS.findIndex((l) => l.slug === lessonSlug);
  const effectiveIdx = targetIdx === -1 ? ALL_LESSONS.length - 1 : targetIdx;

  // Count total unique files across the whole course
  const allFilePaths = new Set<string>();
  for (const l of ALL_LESSONS) {
    for (const f of l.walkthrough.createdFiles) {
      allFilePaths.add(resolveStackFilePath(f.path, stack));
    }
  }

  const fileMap = new Map<string, ResolvedFileEntry>();

  for (let i = 0; i <= effectiveIdx; i++) {
    const lesson = ALL_LESSONS[i];
    const isCurrent = i === effectiveIdx;

    for (const created of lesson.walkthrough.createdFiles) {
      const resolvedPath = resolveStackFilePath(created.path, stack);
      const existing = fileMap.get(resolvedPath);
      fileMap.set(resolvedPath, {
        path: resolvedPath,
        name: resolvedPath.split("/").pop() ?? resolvedPath,
        note: created.note,
        status: isCurrent ? "created" : existing?.status === "created" ? "existing" : "existing",
        introducedIn: existing?.introducedIn ?? lesson.number,
      });
    }

    if (isCurrent && lesson.walkthrough.modifiedFiles) {
      for (const mod of lesson.walkthrough.modifiedFiles) {
        const resolvedPath = resolveStackFilePath(mod.path, stack);
        const existing = fileMap.get(resolvedPath);
        fileMap.set(resolvedPath, {
          path: resolvedPath,
          name: resolvedPath.split("/").pop() ?? resolvedPath,
          note: mod.note,
          status: existing ? "modified" : "created",
          introducedIn: existing?.introducedIn ?? lesson.number,
        });
      }
    }
  }

  const root: TreeFolderNode = {
    kind: "folder",
    name: "relay",
    path: "",
    hasActivity: true,
    children: [],
  };

  let createdCount = 0;
  let modifiedCount = 0;
  const activeFiles: ResolvedFileEntry[] = [];

  for (const entry of fileMap.values()) {
    insertPath(root, entry);
    if (entry.status === "created") {
      createdCount += 1;
      activeFiles.push(entry);
    } else if (entry.status === "modified") {
      modifiedCount += 1;
      activeFiles.push(entry);
    }
  }

  sortTree(root);

  return {
    root,
    filesSoFar: fileMap.size,
    totalProjectFiles: allFilePaths.size,
    createdCount,
    modifiedCount,
    activeFiles,
  };
}
