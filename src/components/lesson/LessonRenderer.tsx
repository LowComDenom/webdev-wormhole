import type { LabId, Lesson } from "@/data/types";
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

export function renderLab(labId: LabId) {
  switch (labId) {
    case "ts-event-loop":
      return <TsEventLoopLab />;
    case "sql-workbench":
      return <SqlWorkbench />;
    case "middleware-pipeline":
      return <MiddlewarePipelineLab />;
    case "auth-ceremony":
      return <AuthCeremonyLab />;
    case "framework-comparator":
      return <FrameworkComparatorLab />;
    case "media-waveform":
      return <MediaWaveformLab />;
    case "animation-studio":
      return <AnimationStudioLab />;
    case "search-algorithm":
      return <SearchAlgorithmLab />;
    case "deploy-config":
      return <DeployConfigLab />;
  }
}

export function LessonRenderer({ lesson }: { lesson: Lesson }) {
  return (
    <div className="space-y-7">
      {lesson.sections.map((section, idx) => {
        switch (section.type) {
          case "prose":
            return (
              <section key={section.id} id={section.id} className="space-y-3 scroll-mt-24">
                <h2 className="text-xl font-bold tracking-tight">
                  {renderInlineText(section.heading)}
                </h2>
                {section.paragraphs.map((p, i) => (
                  <p key={i} className="text-[15px] leading-relaxed text-foreground/90">
                    {renderInlineText(p)}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="space-y-1.5 pl-5 list-disc text-[14.5px] text-foreground/85 marker:text-primary">
                    {section.bullets.map((b, i) => (
                      <li key={i}>{renderInlineText(b)}</li>
                    ))}
                  </ul>
                )}
              </section>
            );

          case "callout":
            return (
              <BeginnerCallout
                key={idx}
                variant={section.variant}
                title={section.title}
                body={section.body}
                collapsible={section.collapsible}
                codeExample={section.codeExample}
              />
            );

          case "code":
            return (
              <div key={idx} className="space-y-2">
                <h3 className="text-sm font-semibold">{section.title}</h3>
                <CodeBlock
                  code={section.code}
                  language={section.language}
                  filename={section.filename}
                  caption={section.caption}
                />
              </div>
            );

          case "adaptiveCode":
            return (
              <AdaptiveCodeBlock
                key={idx}
                title={section.title}
                description={section.description}
                dimension={section.dimension}
                variants={section.variants}
              />
            );

          case "comparisonTable":
            return (
              <div key={idx} className="space-y-2">
                <h3 className="text-sm font-semibold">{section.title}</h3>
                <div className="overflow-x-auto rounded-xl border border-border bg-card">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        {section.headers.map((h) => (
                          <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {section.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-muted/30 transition-colors">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-2.5 text-xs sm:text-[13px] ${
                                cIdx === 0 ? "font-semibold text-foreground whitespace-nowrap" : "text-muted-foreground"
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );

          case "diagram":
            return (
              <ArchitectureDiagram
                key={idx}
                diagramId={section.diagramId}
                title={section.title}
                caption={section.caption}
              />
            );

          case "steps":
            return (
              <div key={idx} className="space-y-3">
                <h3 className="text-base font-bold">{section.title}</h3>
                <ol className="space-y-3">
                  {section.items.map((item, sIdx) => (
                    <li
                      key={sIdx}
                      className="flex gap-3.5 rounded-xl border border-border bg-card p-4"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {sIdx + 1}
                      </span>
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">{renderInlineText(item.detail)}</p>
                        {item.command && (
                          <code className="block overflow-x-auto rounded-md border border-border bg-muted/70 px-3 py-1.5 text-xs font-mono text-foreground">
                            {item.command}
                          </code>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            );
        }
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

      <QuizCard lessonId={lesson.id} questions={lesson.quiz} />
    </div>
  );
}
