/**
 * Badge Primitive
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--hv-button-bg)]/20 text-[var(--hv-button-bg)]",
        secondary:
          "border-transparent bg-surface-raised text-foreground-secondary",
        outline:
          "border-[var(--border-default)] text-foreground-secondary",
        success:
          "border-transparent bg-[var(--status-verified)]/15 text-[var(--status-verified)]",
        warning:
          "border-transparent bg-[var(--hv-text-secondary)]/15 text-[var(--hv-text-secondary)]",
        error:
          "border-transparent bg-[var(--hv-text-primary)]/15 text-[var(--hv-text-primary)]",
        info:
          "border-transparent bg-[var(--hv-button-bg)]/15 text-[var(--hv-button-bg)]",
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
