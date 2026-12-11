import React from "react";
import { cn } from "@/shared/lib/cn";

export type OrderStatusVariant = "delivered" | "shipping" | "pending" | "cancelled";

export interface StatusBadgeProps {
  status: OrderStatusVariant;
  label?: string;
  className?: string;
}

const statusMap: Record<
  OrderStatusVariant,
  { defaultLabel: string; dotClass: string; textClass: string }
> = {
  delivered: {
    defaultLabel: "Liquidada",
    dotClass: "bg-obsidian-turquoise",
    textClass: "text-obsidian-smoke",
  },
  shipping: {
    defaultLabel: "En tránsito",
    dotClass: "bg-obsidian-turquoise/80",
    textClass: "text-obsidian-secondary",
  },
  pending: {
    defaultLabel: "Por confirmar",
    dotClass: "bg-obsidian-amber",
    textClass: "text-obsidian-amber",
  },
  cancelled: {
    defaultLabel: "Anulada",
    dotClass: "bg-obsidian-mid",
    textClass: "text-obsidian-muted",
  },
};

/**
 * Minimalist architectural presence signal (6px mineral dot + WCAG AA typography).
 */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const cfg = statusMap[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs tracking-wide select-none",
        cfg.textClass,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full shrink-0", cfg.dotClass)}
      />
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
}
