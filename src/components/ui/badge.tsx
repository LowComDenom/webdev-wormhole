import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex max-w-full items-center rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-normal break-words bezel-inset",
  {
    variants: {
      variant: {
        default: "border-primary/60 bg-primary/20 text-primary",
        secondary: "border-border bg-secondary/80 text-secondary-foreground",
        destructive: "border-destructive/60 bg-destructive/15 text-destructive",
        outline: "text-foreground border-border bg-muted/70",
        indigo: "border-indigo-500/45 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
        cyan: "border-cyan-500/45 bg-cyan-500/15 text-cyan-800 dark:text-cyan-300",
        emerald: "border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
        amber: "border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300",
        rose: "border-rose-500/45 bg-rose-500/15 text-rose-800 dark:text-rose-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
