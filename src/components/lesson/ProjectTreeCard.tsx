import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen } from "lucide-react";
import { useStack } from "@/context/StackContext";
import {
  buildRelayTreeForLesson,
  type TreeFileNode,
  type TreeNode,
} from "@/data/projectTree";
import { Badge } from "@/components/ui/badge";

interface ProjectTreeCardProps {
  lessonSlug: string;
  lessonNumber: string;
  compact?: boolean;
}

export function ProjectTreeCard({
  lessonSlug,
  lessonNumber,
  compact = false,
}: ProjectTreeCardProps) {
  const { stack } = useStack();
  const snapshot = useMemo(
    () => buildRelayTreeForLesson(lessonSlug, stack),
    [lessonSlug, stack]
  );

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selectedFile, setSelectedFile] = useState<TreeFileNode | null>(null);

  const toggleFolder = (path: string) => {
    setCollapsed((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const renderNode = (node: TreeNode, depth: number) => {
    if (node.kind === "folder") {
      const isClosed = Boolean(collapsed[node.path]);
      return (
        <div key={node.path || "root"}>
          <button
            type="button"
            onClick={() => toggleFolder(node.path)}
            className="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11.5px] font-medium hover:bg-accent/70 transition-colors cursor-pointer"
            style={{ paddingLeft: `${depth * 12 + 6}px` }}
          >
            {isClosed ? (
              <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
            )}
            {isClosed ? (
              <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500/80" />
            ) : (
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            )}
            <span className="truncate font-mono text-foreground">{node.name}/</span>
            {node.hasActivity && node.path !== "" && (
              <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            )}
          </button>
          {!isClosed && (
            <div>{node.children.map((child) => renderNode(child, depth + 1))}</div>
          )}
        </div>
      );
    }

    const isSelected = selectedFile?.path === node.path;
    const isNew = node.status === "created";
    const isMod = node.status === "modified";

    return (
      <button
        key={node.path}
        type="button"
        onClick={() => setSelectedFile(isSelected ? null : node)}
        className={`flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] transition-colors cursor-pointer ${
          isSelected
            ? "bg-primary/18 text-foreground font-semibold"
            : isNew
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium hover:bg-emerald-500/18"
              : isMod
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium hover:bg-amber-500/18"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        }`}
        style={{ paddingLeft: `${depth * 12 + 18}px` }}
        title={`${node.path} — ${node.note}`}
      >
        <FileCode2 className="h-3 w-3 shrink-0 opacity-80" />
        <span className="truncate font-mono">{node.name}</span>
        {isNew && (
          <span className="ml-auto shrink-0 rounded bg-emerald-500/20 px-1 py-px font-mono text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
            NEW
          </span>
        )}
        {isMod && (
          <span className="ml-auto shrink-0 rounded bg-amber-500/20 px-1 py-px font-mono text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
            EDIT
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="rounded-md border-2 border-border bg-card stencil-card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground truncate">
            Relay Project Tree
          </p>
          <p className="text-[10px] text-muted-foreground font-mono">
            By Lesson {lessonNumber} · {snapshot.filesSoFar}/{snapshot.totalProjectFiles} files
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {snapshot.createdCount > 0 && (
            <Badge variant="emerald" className="text-[9.5px] px-1.5 py-0">
              +{snapshot.createdCount}
            </Badge>
          )}
          {snapshot.modifiedCount > 0 && (
            <Badge variant="amber" className="text-[9.5px] px-1.5 py-0">
              ~{snapshot.modifiedCount}
            </Badge>
          )}
        </div>
      </div>

      <div
        className={`p-2 overflow-y-auto ${
          compact ? "max-h-64" : "max-h-[calc(100vh-19rem)]"
        }`}
      >
        {renderNode(snapshot.root, 0)}
      </div>

      <div className="border-t border-border bg-muted/35 px-3 py-2 text-[11px]">
        {selectedFile ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold text-foreground truncate">
                {selectedFile.path}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                L{selectedFile.introducedIn}
              </span>
            </div>
            <p className="text-muted-foreground leading-snug">{selectedFile.note}</p>
          </div>
        ) : (
          <p className="text-muted-foreground">
            Click any file above to inspect its role in Relay.
          </p>
        )}
      </div>
    </div>
  );
}
