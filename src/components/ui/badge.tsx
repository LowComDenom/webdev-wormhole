import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow-xs",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow-xs",
        outline: "text-foreground border-border",
        indigo: "border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
        cyan: "border-cyan-500/30 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300",
        emerald: "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
        amber: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300",
        rose: "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300",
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
