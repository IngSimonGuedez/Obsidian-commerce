import React from "react";
import { cn } from "@/shared/lib/cn";

export type ButtonVariant =
  | "turquoise"
  | "architectural"
  | "ghost"
  | "amber-line"
  | "white-pill"
  | "teal"
  | "teal-soft"
  | "dark-pill";
export type ButtonSize = "sm" | "md" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  turquoise:
    "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)] font-semibold hover:brightness-110",
  teal:
    "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)] font-semibold hover:brightness-110",
  "teal-soft":
    "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] font-semibold hover:brightness-95",
  "white-pill":
    "bg-white text-[#171B1D] font-semibold hover:bg-[#F3F5F6] shadow-xs",
  "dark-pill":
    "bg-[#161A1C] text-white font-semibold hover:bg-[#23292C]",
  architectural:
    "bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] font-medium",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent font-medium",
  "amber-line":
    "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)] border border-[var(--accent-coral)]/35 hover:border-[var(--accent-coral)] font-semibold",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-4 text-xs rounded-full gap-1.5",
  md: "min-h-10 px-5 text-[13px] rounded-full gap-2",
  icon: "size-9 rounded-lg p-0 justify-center",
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
    "obsidian-pressable inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer tracking-[-0.01em] disabled:opacity-45 disabled:pointer-events-none",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

/**
 * Clean enterprise pill controls following the Split Dark Header + Clean White system
 * with Emil Kowalski 150ms tactile scale feedback.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "architectural",
      size = "md",
      type = "button",
      children,
      ...props
    },
    ref,
  ) => {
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
