import React from "react";
import { cn } from "@/shared/lib/cn";

export type ButtonVariant = "turquoise" | "architectural" | "ghost" | "amber-line";
export type ButtonSize = "sm" | "md" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  turquoise:
    "bg-[#19C8C0] text-[#0B1516] font-medium hover:bg-[#22D6CE]",
  architectural:
    "bg-transparent text-[#D9DEE5] border border-[#343D49] hover:border-[#4C5560] hover:bg-[#20242B]/70 font-normal",
  ghost:
    "bg-transparent text-[#929CA9] hover:text-[#D9DEE5] hover:bg-[#20242B]/50 border border-transparent font-normal",
  "amber-line":
    "bg-transparent text-[#D6A36F] border border-[#D6A36F]/45 hover:border-[#D6A36F] hover:bg-[#D6A36F]/8 font-normal",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-4 text-xs rounded-full gap-1.5",
  md: "h-10 px-5 text-[13px] rounded-full gap-2",
  icon: "size-9 rounded-full p-0 justify-center",
};

/**
 * Restrained architectural pill controls aligned with OBSIDIAN Art Direction.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "architectural", size = "md", type = "button", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "obsidian-pressable inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer tracking-[-0.01em] disabled:opacity-40 disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
