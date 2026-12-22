import type { ReactNode } from "react";
import type { LabId, Lesson } from "@/data/types";
import { matchesStack } from "@/data/curriculum";
import { useStack, type StackSelection } from "@/context/StackContext";
import { formatPackageCommand } from "@/lib/packageManager";
import { CodeBlock } from "./CodeBlock";
import { AdaptiveCodeBlock } from "./AdaptiveCodeBlock";
import { BeginnerCallout } from "./BeginnerCallout";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { QuizCard } from "./QuizCard";
import { renderInlineText } from "./inlineText";
import { TsEventLoopLab } from "@/components/labs/TsEventLoopLab";
import { SqlWorkbench } from "@/components/labs/SqlWorkbench";
import { MiddlewarePipelineLab } from "@/components/labs/MiddlewarePipelineLab";
import { AuthCeremonyLab } from "@/components/labs/AuthCeremonyLab";
import { FrameworkComparatorLab } from "@/components/labs/FrameworkComparatorLab";
import { MediaWaveformLab } from "@/components/labs/MediaWaveformLab";
import { AnimationStudioLab } from "@/components/labs/AnimationStudioLab";
import { SearchAlgorithmLab } from "@/components/labs/SearchAlgorithmLab";
import { DeployConfigLab } from "@/components/labs/DeployConfigLab";

const LABS: Record<LabId, () => ReactNode> = {
  "ts-event-loop": () => <TsEventLoopLab />,
  "sql-workbench": () => <SqlWorkbench />,
  "middleware-pipeline": () => <MiddlewarePipelineLab />,
  "auth-ceremony": () => <AuthCeremonyLab />,
  "framework-comparator": () => <FrameworkComparatorLab />,
  "media-waveform": () => <MediaWaveformLab />,
  "animation-studio": () => <AnimationStudioLab />,
  "search-algorithm": () => <SearchAlgorithmLab />,
  "deploy-config": () => <DeployConfigLab />,
};

export const renderLab = (labId: LabId) => LABS[labId]();

export function LessonRenderer({ lesson, stackOverride }: { lesson: Lesson; stackOverride?: StackSelection }) {
  const { stack: currentStack } = useStack();
  const stack = stackOverride ?? currentStack;
  const visibleSections = lesson.sections.filter((s) => matchesStack(s.when, stack));
  const visibleQuiz = lesson.quiz.filter((q) => matchesStack(q.when, stack));

  return (
    <div className="space-y-7">
      {visibleSections.map((section, idx) => {
        if (section.type === "prose") {
          return (
            <section key={section.id} id={section.id} className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold tracking-tight">{renderInlineText(section.heading)}</h2>
              {section.paragraphs.map((p, i) => <p key={i} className="text-[15px] leading-relaxed text-foreground/90">{renderInlineText(p)}</p>)}
              {section.bullets && (
                <ul className="space-y-1.5 pl-5 list-disc text-[14.5px] text-foreground/85 marker:text-primary">
                  {section.bullets.map((b, i) => <li key={i}>{renderInlineText(b)}</li>)}
                </ul>
              )}
            </section>
          );
        }
        if (section.type === "callout") return <BeginnerCallout key={idx} {...section} />;
        if (section.type === "code") {
          return (
            <div key={idx} className="space-y-2">
              <h3 className="text-sm font-semibold">{section.title}</h3>
              <CodeBlock code={section.code} language={section.language} filename={section.filename} caption={section.caption} />
            </div>
          );
        }
        if (section.type === "adaptiveCode") return <AdaptiveCodeBlock key={idx} title={section.title} description={section.description} dimension={section.dimension} variants={section.variants} stackOverride={stackOverride} />;
        if (section.type === "diagram") return <ArchitectureDiagram key={idx} diagramId={section.diagramId} title={section.title} caption={section.caption} />;
        if (section.type === "comparisonTable") {
          return (
            <div key={idx} className="space-y-2">
              <h3 className="text-sm font-semibold">{section.title}</h3>
              <div className="overflow-x-auto rounded-2xl border border-border bg-card nebula-glass-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>{section.headers.map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {section.rows.map((row, r) => (
                      <tr key={r} className="hover:bg-muted/30 transition-colors">
                        {row.map((cell, c) => <td key={c} className={`px-4 py-2.5 text-xs sm:text-[13px] ${c === 0 ? "font-semibold text-foreground whitespace-nowrap" : "text-muted-foreground"}`}>{renderInlineText(cell)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }
        return (
          <div key={idx} className="space-y-3">
            <h3 className="text-base font-bold">{section.title}</h3>
            <ol className="space-y-3">
              {section.items.map((item, s) => (
                <li key={s} className="flex gap-3.5 rounded-2xl border border-border bg-card nebula-glass-sm p-4">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{s + 1}</span>
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{renderInlineText(item.detail)}</p>
                    {item.command && <code className="block overflow-x-auto rounded-md border border-border bg-muted/70 px-3 py-1.5 text-xs font-mono text-foreground">{formatPackageCommand(item.command, stack.packageManager)}</code>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        );
      })}

      {lesson.embeddedLab && (
        <section className="space-y-3 pt-2" id="interactive-lab">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-lg font-bold tracking-tight">Hands-On Interactive Lab</h2>
          </div>
          {renderLab(lesson.embeddedLab)}
        </section>
      )}

      <QuizCard key={`${lesson.id}-${stack.frontend}-${stack.backend}-${stack.database}-${stack.packageManager}-${stack.shell}`} lessonId={lesson.id} questions={visibleQuiz} />
    </div>
  );
}
