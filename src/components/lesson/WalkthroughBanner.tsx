import { useState } from "react";
import { CheckCircle2, FolderTree, GitCommitHorizontal, Hammer } from "lucide-react";
import type { Lesson } from "@/data/types";
import { useStack } from "@/context/StackContext";
import { resolveStackFilePath } from "@/data/projectTree";
import { ProjectTreeCard } from "./ProjectTreeCard";
import { renderInlineText } from "./inlineText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function WalkthroughBanner({ lesson }: { lesson: Lesson }) {
  const { stack } = useStack();
  const [showTreeInline, setShowTreeInline] = useState(false);
  const { walkthrough } = lesson;

  return (
    <div className="rounded-xl border border-primary/45 bg-card console-panel p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="status-led shrink-0" />
          <Hammer className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-display font-bold uppercase tracking-wider text-primary">
            Relay Build Walkthrough · Step {lesson.number}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowTreeInline((v) => !v)}
          className="h-7 text-[11px] gap-1.5"
        >
          <FolderTree className="h-3.5 w-3.5" />
          {showTreeInline ? "Hide Directory Tree" : "Inspect Relay Directory Tree"}
        </Button>
      </div>

      <div className="space-y-2 text-xs leading-relaxed">
        {walkthrough.previousRecap && (
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">Previously: </span>
            {renderInlineText(walkthrough.previousRecap)}
          </p>
        )}

        <p className="text-foreground/95">
          <span className="font-semibold text-foreground">In this step: </span>
          {renderInlineText(resolveStackFilePath(walkthrough.buildGoal, stack))}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mr-1">
            <GitCommitHorizontal className="h-3.5 w-3.5" />
            Files touched:
          </span>
          {walkthrough.createdFiles.map((f) => {
            const resolved = resolveStackFilePath(f.path, stack);
            return (
              <Badge key={f.path} variant="emerald" className="font-mono text-[10.5px] gap-1 break-all">
                <span>+</span>
                <span>{resolved}</span>
              </Badge>
            );
          })}
          {walkthrough.modifiedFiles?.map((f) => {
            const resolved = resolveStackFilePath(f.path, stack);
            return (
              <Badge key={f.path} variant="amber" className="font-mono text-[10.5px] gap-1 break-all">
                <span>~</span>
                <span>{resolved}</span>
              </Badge>
            );
          })}
        </div>

        <p className="flex items-start gap-1.5 rounded-lg bg-muted/75 border border-border/80 bezel-inset px-3 py-2 text-[11.5px] text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
          <span>
            <strong className="text-foreground">Milestone unlocked: </strong>
            {renderInlineText(walkthrough.milestoneAfter)}
          </span>
        </p>
      </div>

      {showTreeInline && (
        <div className="pt-1">
          <ProjectTreeCard
            lessonSlug={lesson.slug}
            lessonNumber={lesson.number}
            compact
          />
        </div>
      )}
    </div>
  );
}
