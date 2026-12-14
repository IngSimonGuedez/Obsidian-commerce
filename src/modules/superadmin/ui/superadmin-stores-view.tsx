"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type { SuperadminStoreListItem } from "@/modules/superadmin/superadmin.service";
import type { StoreStatus } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminStoresViewProps {
  stores: ReadonlyArray<SuperadminStoreListItem>;
}

export function SuperadminStoresView({ stores }: SuperadminStoresViewProps) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | StoreStatus>("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stores.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.ownerEmail.toLowerCase().includes(q)
      );
    });
  }, [stores, statusFilter, query]);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Comercios y tiendas en plataforma ({stores.length})
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Inspecciona el parque completo de tiendas creadas, su nivel de suscripción, catálogo activo y estado público sin invadir sesiones privadas.
            </p>
          </div>

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--text-header-muted)]" />
            <input
              type="search"
              aria-label="Buscar comercio por nombre, slug o titular"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar tienda o titular..."
              className="h-10 w-full rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] pl-10 pr-4 text-[13px] text-white placeholder:text-[var(--text-header-muted)] focus:border-[#7FE0F5] focus:outline-none"
            />
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Todos" },
                { id: "ACTIVE", label: "Activos" },
                { id: "DRAFT", label: "En borrador" },
                { id: "SUSPENDED", label: "Suspendidos" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12.5px] cursor-pointer transition-colors",
                  statusFilter === tab.id
                    ? "bg-[var(--accent-teal)] text-white font-semibold"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
            {filtered.length} comercios
          </span>
        </div>
      }
    >
      <section className="split-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                <th className="px-6 py-3.5">Comercio</th>
                <th className="px-4 py-3.5">Titular</th>
                <th className="px-4 py-3.5">Plan</th>
                <th className="px-4 py-3.5">Catálogo / Pedidos</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-6 py-3.5 text-right">Expediente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="font-bold text-[var(--text-primary)]">
                      {s.name}
                    </p>
                    <p className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
                      /s/{s.slug} · {s.countryCode} ({s.currencyCode})
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-[var(--text-primary)]">
                      {s.ownerFullName}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {s.ownerEmail}
                    </p>
                  </td>
                  <td className="px-4 py-4 font-mono-tech text-[12px] font-semibold">
                    {s.planTier}
                  </td>
                  <td className="px-4 py-4 font-mono-tech text-[12px] tabular-nums">
                    {s.productsCount} piezas · {s.paidOrdersCount} ventas
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        s.status === "SUSPENDED"
                          ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                          : s.status === "ACTIVE"
                            ? "bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                      )}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/admin/stores/${s.id}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-1 text-[12px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                    >
                      <span>Inspeccionar</span>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </SplitPageFrame>
  );
}
