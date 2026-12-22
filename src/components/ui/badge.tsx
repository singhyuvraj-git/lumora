import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-paper-warm text-ink border border-border",
        teal: "bg-teal-soft text-teal",
        saffron: "bg-saffron-soft text-saffron-text",
        success: "bg-success-soft text-success-text",
        danger: "bg-danger-soft text-danger-text",
        info: "bg-info-soft text-info",
        muted: "bg-paper-warm text-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
