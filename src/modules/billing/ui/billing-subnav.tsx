"use client";

import React from "react";
import Link from "next/link";
import {
  CreditCard,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type BillingSectionKey =
  | "overview"
  | "plans"
  | "invoices"
  | "payment-methods";

interface BillingSubnavProps {
  storeSlug: string;
  active: BillingSectionKey;
}

const ITEMS: ReadonlyArray<{
  key: BillingSectionKey;
  label: string;
  path: (slug: string) => string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "overview",
    label: "Mi plan",
    path: (slug) => `/stores/${slug}/billing`,
    icon: ShieldCheck,
  },
  {
    key: "plans",
    label: "Cambiar de plan",
    path: (slug) => `/stores/${slug}/billing/plans`,
    icon: Layers,
  },
  {
    key: "invoices",
    label: "Historial de facturación",
    path: (slug) => `/stores/${slug}/billing/invoices`,
    icon: FileSpreadsheet,
  },
  {
    key: "payment-methods",
    label: "Métodos de pago",
    path: (slug) => `/stores/${slug}/billing/payment-methods`,
    icon: CreditCard,
  },
];

/**
 * Compact dark-header pill navigation shared across `#085`–`#088`.
 */
export function BillingSubnav({ storeSlug, active }: BillingSubnavProps) {
  return (
    <nav
      aria-label="Secciones de suscripción y facturación"
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const isCurrent = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.path(storeSlug)}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "obsidian-pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] tracking-[-0.01em] transition-colors",
              isCurrent
                ? "bg-white text-[#171B1D] font-semibold"
                : "text-[var(--text-header-muted)] hover:text-white font-medium",
            )}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0 stroke-[1.75]",
                isCurrent ? "text-[#0787A4]" : "text-current",
              )}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
