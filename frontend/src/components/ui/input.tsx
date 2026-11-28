import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-8 w-full rounded-[9px] border border-white/10 bg-[#080A0F] px-3 py-1 text-xs text-white shadow-sm transition-colors placeholder:text-[#6D7582] focus-visible:outline-none focus-visible:border-[#FF2638] focus-visible:ring-1 focus-visible:ring-[#FF2638] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
