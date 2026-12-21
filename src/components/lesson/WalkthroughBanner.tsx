import { useState } from "react";
import { CheckCircle2, FolderTree, GitCommitHorizontal, Hammer } from "lucide-react";
import type { Lesson } from "@/data/types";
import { matchesStack } from "@/data/curriculum";
import { useStack, type StackSelection } from "@/context/StackContext";
import { resolveStackFilePath, resolveStackText } from "@/data/projectTree";
import { ProjectTreeCard } from "./ProjectTreeCard";
import { renderInlineText } from "./inlineText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function WalkthroughBanner({ lesson, stackOverride }: { lesson: Lesson; stackOverride?: StackSelection }) {
  const { stack: currentStack } = useStack();
  const stack = stackOverride ?? currentStack;
  const [showTree, setShowTree] = useState(false);
  const { walkthrough: w } = lesson;
  const createdFiles = w.createdFiles.filter((f) => matchesStack(f.when, stack));
  const modifiedFiles = (w.modifiedFiles ?? []).filter((f) => matchesStack(f.when, stack));

  return (
    <div className="rounded-2xl border border-primary/35 bg-card nebula-glass p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Hammer className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-display font-semibold tracking-wide text-primary">Relay Walkthrough · Step {lesson.number}</span>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowTree((v) => !v)} className="h-7 text-[11px] gap-1.5 xl:hidden">
          <FolderTree className="h-3.5 w-3.5" />{showTree ? "Hide Directory Tree" : "Inspect Project Tree"}
        </Button>
      </div>

      <div className="space-y-2 text-xs leading-relaxed">
        {w.previousRecap && <p className="text-muted-foreground"><span className="font-semibold text-foreground">Previously: </span>{renderInlineText(resolveStackText(w.previousRecap, stack))}</p>}
        <p className="text-foreground/95"><span className="font-semibold text-foreground">In this step: </span>{renderInlineText(resolveStackText(w.buildGoal, stack))}</p>

        {(createdFiles.length > 0 || modifiedFiles.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mr-1"><GitCommitHorizontal className="h-3.5 w-3.5" />Files touched:</span>
            {createdFiles.map((f) => <Badge key={f.path} variant="emerald" className="font-mono text-[10.5px] gap-1 break-all"><span>+</span><span>{resolveStackFilePath(f.path, stack)}</span></Badge>)}
            {modifiedFiles.map((f) => <Badge key={f.path} variant="amber" className="font-mono text-[10.5px] gap-1 break-all"><span>~</span><span>{resolveStackFilePath(f.path, stack)}</span></Badge>)}
          </div>
        )}

        <p className="flex items-start gap-1.5 rounded-xl bg-muted/65 border border-border/70 nebula-well px-3 py-2 text-[11.5px] text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
          <span><strong className="text-foreground">Milestone unlocked: </strong>{renderInlineText(resolveStackText(w.milestoneAfter, stack))}</span>
        </p>
      </div>

      {showTree && <div className="pt-1"><ProjectTreeCard lessonSlug={lesson.slug} lessonNumber={lesson.number} compact stackOverride={stackOverride} /></div>}
    </div>
  );
}
