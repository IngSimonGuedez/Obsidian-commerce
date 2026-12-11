"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { HairlineInput } from "@/shared/ui/form-controls";
import { StatusBadge, type OrderStatusVariant } from "@/shared/ui/status-badge";
import { cn } from "@/shared/lib/cn";

export interface LedgerOrder {
  id: string;
  code: string;
  ago: string;
  piece: string;
  client: string;
  city: string;
  email: string;
  amount: string;
  status: OrderStatusVariant;
  channel: string;
}

const LEDGER_ORDERS: LedgerOrder[] = [
  {
    id: "1",
    code: "#ORD-1048",
    ago: "Hace 5 min",
    piece: "Lámpara Arquitectónica Akari",
    client: "María González",
    city: "Ciudad de México, MX",
    email: "maria@estudio.mx",
    amount: "$299.00",
    status: "delivered",
    channel: "Stripe · Tarjeta",
  },
  {
    id: "2",
    code: "#ORD-1047",
    ago: "Hace 28 min",
    piece: "Auriculares Monolith Studio",
    client: "Carlos Pérez",
    city: "Bogotá, CO",
    email: "carlos@atelier.co",
    amount: "$420.00",
    status: "shipping",
    channel: "Mercado Pago",
  },
  {
    id: "3",
    code: "#ORD-1046",
    ago: "Hace 1 h",
    piece: "Silla Escultural Grafito 04",
    client: "Ana López",
    city: "Santiago, CL",
    email: "ana@espacio.cl",
    amount: "$1,250.00",
    status: "pending",
    channel: "Transferencia",
  },
  {
    id: "4",
    code: "#ORD-1045",
    ago: "Hace 2 h",
    piece: "Reloj Cronógrafo Pizarra",
    client: "José Rodríguez",
    city: "Lima, PE",
    email: "jose@firma.pe",
    amount: "$640.00",
    status: "delivered",
    channel: "Stripe · Tarjeta",
  },
  {
    id: "5",
    code: "#ORD-1044",
    ago: "Hace 4 h",
    piece: "Difusor Mineral Obsidiana",
    client: "Laura Martínez",
    city: "Buenos Aires, AR",
    email: "laura@casa.ar",
    amount: "$145.00",
    status: "cancelled",
    channel: "Mercado Pago",
  },
];

const FILTER_INDICES: { id: "all" | OrderStatusVariant; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "delivered", label: "Liquidadas" },
  { id: "shipping", label: "En tránsito" },
  { id: "pending", label: "Por confirmar" },
  { id: "cancelled", label: "Anuladas" },
];

/**
 * Editorial Frameless Orders Ledger + Interactive Order Dossier Slab
 * with full keyboard row navigation (`Tab`, `Enter`, `Space`) and WCAG AA contrast.
 */
export function OrdersLedgerView() {
  const [filter, setFilter] = useState<"all" | OrderStatusVariant>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("1");

  const filtered = useMemo(() => {
    return LEDGER_ORDERS.filter((row) => {
      const okStatus = filter === "all" || row.status === filter;
      const q = query.trim().toLowerCase();
      const okText =
        !q ||
        row.code.toLowerCase().includes(q) ||
        row.client.toLowerCase().includes(q) ||
        row.piece.toLowerCase().includes(q);
      return okStatus && okText;
    });
  }, [filter, query]);

  const activeOrder =
    filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="flex flex-col gap-10">
      {/* Editorial Dash Index + Hairline Search */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--hairline-subtle)] pb-4">
        <div
          role="tablist"
          aria-label="Filtrar registro de órdenes por estado"
          className="flex flex-wrap items-center gap-6"
        >
          {FILTER_INDICES.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 text-xs tracking-wide transition-colors cursor-pointer",
                  active ? "text-obsidian-amber" : "text-obsidian-muted hover:text-obsidian-smoke",
                )}
              >
                {active && (
                  <span className="inline-block h-[1px] w-4 bg-obsidian-amber" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute right-0 top-3 size-4 text-obsidian-muted"
            aria-hidden="true"
          />
          <HairlineInput
            aria-label="Buscar orden en el libro mayor"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por código, pieza o cliente..."
            className="pr-6"
          />
        </div>
      </div>

      {/* Asymmetrical Split: Frameless Ledger (8 cols) + Order Dossier Slab (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        <div className="xl:col-span-8 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--hairline-subtle)] text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                <th className="py-3 pr-4 font-normal">Orden</th>
                <th className="py-3 px-4 font-normal">Pieza / Cliente</th>
                <th className="py-3 px-4 font-normal">Pasarela</th>
                <th className="py-3 px-4 font-normal">Estado</th>
                <th className="py-3 pl-4 text-right font-normal">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-subtle)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-sm text-obsidian-muted">
                    No existen registros que coincidan con el criterio actual.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const selected = activeOrder?.id === row.id;
                  return (
                    <tr
                      key={row.id}
                      tabIndex={0}
                      aria-selected={selected}
                      onClick={() => setSelectedId(row.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(row.id);
                        }
                      }}
                      className={cn(
                        "group cursor-pointer transition-colors focus-visible:bg-obsidian-slate/70",
                        selected ? "bg-obsidian-graphite/80" : "hover:bg-obsidian-graphite/40",
                      )}
                    >
                      <td className="py-4 pr-4 pl-2 whitespace-nowrap">
                        <p className="font-mono-tech text-xs text-obsidian-smoke tabular-nums">
                          {row.code}
                        </p>
                        <p className="text-xs text-obsidian-muted mt-0.5">{row.ago}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm font-normal text-obsidian-smoke">{row.piece}</p>
                        <p className="text-xs text-obsidian-secondary mt-0.5">
                          {row.client} · <span className="text-obsidian-muted">{row.city}</span>
                        </p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-xs text-obsidian-secondary">
                        {row.channel}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-4 pl-4 pr-2 text-right whitespace-nowrap font-mono-tech text-sm text-obsidian-smoke tabular-nums">
                        {row.amount}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Elevated Right Dossier Framed in 1px Bronze/Amber */}
        <aside className="xl:col-span-4 border border-[var(--frame-amber)] bg-obsidian-graphite/85 p-6 flex flex-col gap-6">
          {activeOrder ? (
            <>
              <div className="flex items-start justify-between border-b border-[var(--hairline-subtle)] pb-4">
                <div>
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-amber">
                    Dossier de Orden
                  </span>
                  <h3 className="mt-1 font-mono-tech text-xl font-light text-obsidian-smoke tabular-nums">
                    {activeOrder.code}
                  </h3>
                </div>
                <StatusBadge status={activeOrder.status} />
              </div>

              <div className="flex flex-col gap-4 text-xs">
                <div>
                  <p className="text-obsidian-muted uppercase tracking-[0.12em] text-[11px]">
                    Pieza Adquirida
                  </p>
                  <p className="mt-1 text-sm text-obsidian-smoke">{activeOrder.piece}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-obsidian-muted uppercase tracking-[0.12em] text-[11px]">
                      Comprador
                    </p>
                    <p className="mt-1 text-obsidian-smoke">{activeOrder.client}</p>
                    <p className="text-obsidian-muted">{activeOrder.email}</p>
                  </div>
                  <div>
                    <p className="text-obsidian-muted uppercase tracking-[0.12em] text-[11px]">
                      Destino
                    </p>
                    <p className="mt-1 text-obsidian-smoke">{activeOrder.city}</p>
                    <p className="text-obsidian-muted">{activeOrder.channel}</p>
                  </div>
                </div>

                <div className="flex items-baseline justify-between border-t border-[var(--hairline-subtle)] pt-4">
                  <span className="text-obsidian-secondary">Total liquidado</span>
                  <span className="text-2xl font-light text-obsidian-smoke tabular-nums">
                    {activeOrder.amount}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Button
                  variant="turquoise"
                  size="sm"
                  className="flex-1"
                  onClick={() =>
                    toast.success(`Guía de despacho emitida para ${activeOrder.code}`)
                  }
                >
                  <span>Emitir despacho</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="architectural"
                  size="sm"
                  onClick={() =>
                    toast.message(`Comprobante fiscal ${activeOrder.code}`, {
                      description: `${activeOrder.client} · ${activeOrder.amount}`,
                    })
                  }
                >
                  <span>Comprobante</span>
                </Button>
              </div>
            </>
          ) : (
            <p className="text-xs text-obsidian-muted">
              Selecciona una orden del registro para inspeccionar su dossier.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
