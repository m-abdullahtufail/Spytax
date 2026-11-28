import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF2638] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#FF2638] text-white shadow-[0_0_20px_rgba(255,38,56,0.35)] hover:bg-[#e01e2f] hover:shadow-[0_0_26px_rgba(255,38,56,0.5)] font-semibold",
        destructive:
          "bg-[#C91528] text-white shadow-sm hover:bg-[#FF2638]",
        outline:
          "border border-white/10 bg-[#11151D]/85 text-[#A7AFBC] backdrop-blur-md shadow-sm hover:border-[#FF2638]/50 hover:bg-[#151A23] hover:text-white",
        secondary:
          "bg-[#151A23] text-white border border-white/10 shadow-sm hover:bg-[#1A202A] hover:border-white/20",
        ghost:
          "text-[#A7AFBC] hover:bg-white/5 hover:text-white",
        link:
          "text-[#FF2638] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 px-3.5 py-1.5",
        sm: "h-7 rounded-[8px] px-2.5 text-[11px]",
        lg: "h-10 rounded-[12px] px-5 text-sm",
        icon: "h-8 w-8 rounded-[9px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
