import { AlertTriangle, BookOpen, Info, Lightbulb, Terminal } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CodeBlock } from "./CodeBlock";
import { renderInlineText } from "./inlineText";

interface BeginnerCalloutProps {
  variant: "beginner-ts" | "beginner-node" | "info" | "warning" | "tip";
  title: string;
  body: string;
  collapsible?: boolean;
  codeExample?: { language: string; filename?: string; code: string };
}

const META = {
  "beginner-ts": { icon: BookOpen, alertVariant: "info" as const, tag: "TS Primer" },
  "beginner-node": { icon: Terminal, alertVariant: "info" as const, tag: "Node.js Primer" },
  info: { icon: Info, alertVariant: "info" as const, tag: "Note" },
  warning: { icon: AlertTriangle, alertVariant: "warning" as const, tag: "Watch Out" },
  tip: { icon: Lightbulb, alertVariant: "success" as const, tag: "Pro Tip" },
};

export function BeginnerCallout({
  variant,
  title,
  body,
  collapsible,
  codeExample,
}: BeginnerCalloutProps) {
  const { icon: Icon, alertVariant, tag } = META[variant];

  if (collapsible) {
    return (
      <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/8 px-4">
        <Accordion type="single" collapsible defaultValue="item-1">
          <AccordionItem value="item-1" className="border-none">
            <AccordionTrigger className="hover:no-underline py-3.5">
              <span className="flex items-center gap-2.5 text-sm font-semibold">
                <Icon className="h-4 w-4 text-cyan-500" />
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  {tag}
                </span>
                {title}
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>{renderInlineText(body)}</p>
              {codeExample && (
                <CodeBlock
                  code={codeExample.code}
                  language={codeExample.language}
                  filename={codeExample.filename}
                />
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    );
  }

  return (
    <Alert variant={alertVariant}>
      <Icon className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3 mt-1">
        <p>{renderInlineText(body)}</p>
        {codeExample && (
          <CodeBlock
            code={codeExample.code}
            language={codeExample.language}
            filename={codeExample.filename}
          />
        )}
      </AlertDescription>
    </Alert>
  );
}
