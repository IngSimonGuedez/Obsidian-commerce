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
    "bg-obsidian-turquoise text-obsidian-ink font-medium hover:brightness-105",
  architectural:
    "bg-transparent text-obsidian-smoke border border-obsidian-blue-gray hover:border-obsidian-mid hover:bg-obsidian-graphite/70 font-normal",
  ghost:
    "bg-transparent text-obsidian-secondary hover:text-obsidian-smoke hover:bg-obsidian-graphite/50 border border-transparent font-normal",
  "amber-line":
    "bg-transparent text-obsidian-amber border border-obsidian-amber/45 hover:border-obsidian-amber hover:bg-obsidian-amber/10 font-normal",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-4 text-xs rounded-full gap-1.5",
  md: "min-h-11 px-5 text-[13px] rounded-full gap-2",
  icon: "size-10 rounded-full p-0 justify-center",
};

export function buttonClassName({
  variant = "architectural",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "obsidian-pressable inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer tracking-[-0.01em] disabled:opacity-40 disabled:pointer-events-none",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

/**
 * Restrained architectural pill controls aligned with OBSIDIAN Art Direction
 * and WCAG touch-target minimums.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "architectural", size = "md", type = "button", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonClassName({ variant, size, className })}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
