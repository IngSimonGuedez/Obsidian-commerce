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
  { defaultLabel: string; dotColor: string; textColor: string }
> = {
  delivered: {
    defaultLabel: "Liquidada",
    dotColor: "#19C8C0",
    textColor: "#D9DEE5",
  },
  shipping: {
    defaultLabel: "En tránsito",
    dotColor: "#19C8C0",
    textColor: "#929CA9",
  },
  pending: {
    defaultLabel: "Por confirmar",
    dotColor: "#D6A36F",
    textColor: "#D6A36F",
  },
  cancelled: {
    defaultLabel: "Anulada",
    dotColor: "#4C5560",
    textColor: "#65707D",
  },
};

/**
 * Minimalist architectural presence signal (6px mineral dot + restrained typography),
 * replacing conventional loud SaaS candy-colored pills.
 */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const cfg = statusMap[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs tracking-wide select-none",
        className,
      )}
      style={{ color: cfg.textColor }}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full shrink-0"
        style={{ backgroundColor: cfg.dotColor }}
      />
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
}
