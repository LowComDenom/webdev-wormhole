import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex max-w-full items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-normal break-words nebula-well",
  {
    variants: {
      variant: {
        default: "border-primary/50 bg-primary/18 text-primary",
        secondary: "border-border bg-secondary/75 text-secondary-foreground",
        destructive: "border-destructive/50 bg-destructive/15 text-destructive",
        outline: "text-foreground border-border bg-muted/65",
        indigo: "border-indigo-400/40 bg-indigo-500/14 text-indigo-700 dark:text-indigo-200",
        cyan: "border-sky-400/40 bg-sky-500/14 text-sky-800 dark:text-sky-200",
        emerald: "border-emerald-400/40 bg-emerald-500/14 text-emerald-800 dark:text-emerald-200",
        amber: "border-amber-400/40 bg-amber-500/14 text-amber-800 dark:text-amber-200",
        rose: "border-fuchsia-400/40 bg-fuchsia-500/14 text-fuchsia-800 dark:text-fuchsia-200",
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
