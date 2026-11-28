import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[8px] border px-2 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[#FF2638]/40 bg-[#FF2638]/15 text-[#FF2638] shadow-[0_0_12px_rgba(255,38,56,0.2)]",
        secondary:
          "border-white/10 bg-[#151A23] text-[#A7AFBC]",
        destructive:
          "border-[#C91528]/40 bg-[#C91528]/20 text-[#FF2638]",
        outline:
          "text-[#A7AFBC] border-white/15 bg-black/30",
        emerald:
          "border-[#35D07F]/35 bg-[#35D07F]/15 text-[#35D07F]",
        blue:
          "border-[#F5B84B]/35 bg-[#F5B84B]/15 text-[#F5B84B]",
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
