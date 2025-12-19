import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground border border-border",
        success: "bg-success/20 text-success border border-success/30",
        warning: "bg-warning/20 text-warning border border-warning/30",
        info: "bg-info/20 text-info border border-info/30",
        get: "bg-success/20 text-success border border-success/30 font-mono",
        post: "bg-info/20 text-info border border-info/30 font-mono",
        put: "bg-warning/20 text-warning border border-warning/30 font-mono",
        patch: "bg-warning/20 text-warning border border-warning/30 font-mono",
        delete: "bg-destructive/20 text-destructive border border-destructive/30 font-mono",
        positive: "bg-success/20 text-success border border-success/30",
        negative: "bg-destructive/20 text-destructive border border-destructive/30",
        boundary: "bg-warning/20 text-warning border border-warning/30",
        security: "bg-info/20 text-info border border-info/30",
        passed: "bg-success/20 text-success border border-success/30",
        failed: "bg-destructive/20 text-destructive border border-destructive/30",
        skipped: "bg-muted text-muted-foreground border border-border",
        not_implemented: "bg-muted text-muted-foreground border border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
