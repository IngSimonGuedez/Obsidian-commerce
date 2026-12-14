"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, ShieldCheck, UserCheck, Users } from "lucide-react";
import type { MerchantCustomerDirectoryPayload } from "@/modules/customers/customers.service";
import { HairlineInput } from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

type CustomerSegment = "all" | "registered" | "guest" | "repeat";

const SEGMENTS: ReadonlyArray<{ id: CustomerSegment; label: string }> = [
  { id: "all", label: "Directorio completo" },
  { id: "registered", label: "Cuenta activa" },
  { id: "guest", label: "Invitados (Guest)" },
  { id: "repeat", label: "Recurrentes (2+ compras)" },
];

/**
 * `#046` Merchant Customer Directory View.
 * Features a bespoke single-slab Cohort & LTV Monolith Ribbon (`overlapContent`)
 * rather than repeating 4 individual KPI cards.
 */
export function MerchantCustomersView({
  initialData,
}: {
  initialData: MerchantCustomerDirectoryPayload;
}) {
  const [segment, setSegment] = useState<CustomerSegment>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialData.customers.filter((c) => {
      if (segment === "registered" && !c.hasAccount) return false;
      if (segment === "guest" && c.hasAccount) return false;
      if (segment === "repeat" && c.ordersCount < 2) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        (c.city ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialData.customers, search, segment]);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8E989C]">
              .04 Clientes · Aislamiento Estricto por Comercio · #046
            </span>
            <h1 className="text-[26px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Relaciones comerciales y{" "}
              <span className="font-editorial italic font-normal text-[#7FE0F5]">
                valor de vida
              </span>
            </h1>
          </div>

          <Link
            href={`/s/${initialData.store.slug}/account/register`}
            target="_blank"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[12px] font-semibold text-white hover:bg-white/18"
          >
            <UserCheck className="size-3.5 text-[#7FE0F5]" aria-hidden="true" />
            <span>Ver portal de comprador #103</span>
          </Link>
        </div>
      }
      overlapContent={
        /* Bespoke Single-Slab Cohort & LTV Monolith Ribbon */
        <div className="split-card-floating grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-color)] overflow-hidden">
          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              LTV acumulado tienda
            </p>
            <p className="mt-1.5 text-[24px] font-bold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {initialData.summary.totalLtvFormatted}
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--accent-teal-text)] font-medium">
              Promedio: {initialData.summary.averageLtvFormatted} / cliente
            </p>
          </div>

          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Compradores únicos
            </p>
            <p className="mt-1.5 text-[24px] font-bold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {initialData.summary.totalCustomers}
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
              Aislados en {initialData.store.name}
            </p>
          </div>

          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Tasa de recompra
            </p>
            <p className="mt-1.5 text-[24px] font-bold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {initialData.summary.repeatRatePercent}%
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
              {initialData.summary.repeatCustomersCount} clientes con 2+ pedidos
            </p>
          </div>

          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Cuentas vs Guest
            </p>
            <p className="mt-1.5 text-[24px] font-bold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {initialData.summary.registeredCount}{" "}
              <span className="text-[15px] font-normal text-[var(--text-secondary)]">
                / {initialData.summary.guestCount} guest
              </span>
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-[var(--accent-teal-text)] font-medium">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Sesiones por store_id</span>
            </p>
          </div>
        </div>
      }
    >
      <div className="split-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[var(--border-color)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {SEGMENTS.map((seg) => {
              const active = segment === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegment(seg.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--bg-header)] text-white font-semibold"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium",
                  )}
                >
                  {seg.label}
                </button>
              );
            })}
          </div>

          <div className="w-full lg:w-80">
            <HairlineInput
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nombre, correo o ciudad…"
              aria-label="Buscar clientes"
              leadingIcon={<Search className="size-4" />}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <Users className="size-6" aria-hidden="true" />
            </div>
            <p className="text-[15px] font-bold text-[var(--text-primary)]">
              Sin compradores en este segmento
            </p>
            <p className="max-w-md text-[13px] text-[var(--text-secondary)]">
              Cada compra (invitado o cuenta) consolida automáticamente el perfil y LTV del comprador en esta tienda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/65 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <th className="py-3.5 pl-5 pr-3">Cliente</th>
                  <th className="px-3 py-3.5">Modalidad</th>
                  <th className="px-3 py-3.5">Ubicación</th>
                  <th className="px-3 py-3.5 text-right">Pedidos</th>
                  <th className="px-3 py-3.5 text-right">LTV Acumulado</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Perfil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                {filtered.map((customer) => {
                  const initials = customer.fullName
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? "")
                    .join("");
                  return (
                    <tr
                      key={customer.id}
                      className="transition-colors hover:bg-[var(--bg-subtle)]/55"
                    >
                      <td className="py-4 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-header)] font-mono-tech text-[12px] font-bold text-white">
                            {initials || "CL"}
                          </span>
                          <div>
                            <Link
                              href={`/stores/${initialData.store.slug}/customers/${customer.id}`}
                              className="font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)]"
                            >
                              {customer.fullName}
                            </Link>
                            <p className="text-[11.5px] text-[var(--text-secondary)]">
                              {customer.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            customer.hasAccount
                              ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-color)]",
                          )}
                        >
                          {customer.hasAccount ? "Cuenta registrada" : "Guest"}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-[var(--text-secondary)]">
                        {customer.city
                          ? `${customer.city}${customer.countryCode ? ` · ${customer.countryCode}` : ""}`
                          : "—"}
                      </td>

                      <td className="px-3 py-4 text-right font-mono-tech font-semibold tabular-nums">
                        {customer.ordersCount}
                      </td>

                      <td className="px-3 py-4 text-right font-bold tabular-nums text-[var(--text-primary)]">
                        {customer.totalSpentFormatted}
                      </td>

                      <td className="py-4 pl-3 pr-5 text-right">
                        <Link
                          href={`/stores/${initialData.store.slug}/customers/${customer.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-3.5 text-[11.5px] font-semibold text-[var(--accent-teal-text)] hover:brightness-95"
                        >
                          <span>Ver ficha</span>
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SplitPageFrame>
  );
}
