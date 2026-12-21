import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex max-w-full items-center rounded-sm border-2 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-normal break-words",
  {
    variants: {
      variant: {
        default: "border-border bg-primary text-primary-foreground",
        secondary: "border-border/70 bg-secondary text-secondary-foreground",
        destructive: "border-destructive bg-destructive text-destructive-foreground",
        outline: "text-foreground border-border bg-card/60",
        indigo: "border-slate-700/70 bg-slate-800/12 text-slate-900 dark:border-slate-400/50 dark:bg-slate-400/15 dark:text-slate-100",
        cyan: "border-cyan-800/70 bg-cyan-800/12 text-cyan-950 dark:border-cyan-400/50 dark:bg-cyan-400/15 dark:text-cyan-200",
        emerald: "border-emerald-800/70 bg-emerald-800/12 text-emerald-950 dark:border-emerald-400/50 dark:bg-emerald-400/15 dark:text-emerald-200",
        amber: "border-amber-800/70 bg-amber-800/15 text-amber-950 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200",
        rose: "border-red-800/70 bg-red-800/12 text-red-950 dark:border-red-400/50 dark:bg-red-400/15 dark:text-red-200",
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
