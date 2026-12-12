"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, History, Search } from "lucide-react";
import { toast } from "sonner";
import type {
  InventoryLedgerItem,
  InventoryMovementRecord,
  InventoryStockFilter,
} from "@/modules/catalog/inventory.service";
import type { InventoryMovementReason } from "@/shared/db/schema";
import { ArchitecturalDrawer } from "@/shared/ui/architectural-drawer";
import { Button } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
} from "@/shared/ui/form-controls";
import { cn } from "@/shared/lib/cn";

const FILTER_OPTIONS: readonly { id: InventoryStockFilter; label: string }[] = [
  { id: "ALL", label: "Todo el inventario" },
  { id: "LOW_STOCK", label: "Bajo stock" },
  { id: "OUT_OF_STOCK", label: "Agotados" },
];

const REASON_LABELS: Record<InventoryMovementReason, string> = {
  INITIAL_SEED: "Carga inicial",
  RESTOCK: "Reposición / Compra",
  MANUAL_CORRECTION: "Corrección manual",
  DAMAGE_LOSS: "Merma o daño",
  RETURN: "Devolución",
  ORDER_RESERVATION: "Reserva de pedido",
};

export interface InventoryKardexViewProps {
  storeSlug: string;
  storeTimezone: string;
  initialItems: readonly InventoryLedgerItem[];
  initialRecentMovements: readonly InventoryMovementRecord[];
  initialSummary: {
    totalSkus: number;
    totalUnits: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}

/**
 * `#037` Transactional Inventory & Immutable Kardex Workbench:
 * - Top naked numeric metrics directly over ground
 * - Interactive `ArchitecturalDrawer` for `DELTA` / `ABSOLUTE_SET` stock adjustments & variant movement timeline
 */
export function InventoryKardexView({
  storeSlug,
  storeTimezone,
  initialItems,
  initialRecentMovements,
  initialSummary,
}: InventoryKardexViewProps) {
  const router = useRouter();
  const [items, setItems] = useState<InventoryLedgerItem[]>([...initialItems]);
  const [recentMovements, setRecentMovements] = useState<InventoryMovementRecord[]>([
    ...initialRecentMovements,
  ]);
  const [summary, setSummary] = useState(initialSummary);
  const [filter, setFilter] = useState<InventoryStockFilter>("ALL");
  const [query, setQuery] = useState("");

  // Drawer state
  const [selectedVariant, setSelectedVariant] =
    useState<InventoryLedgerItem | null>(null);
  const [drawerMovements, setDrawerMovements] = useState<InventoryMovementRecord[]>(
    [],
  );
  const [loadingDrawer, setLoadingDrawer] = useState(false);
  const [adjustMode, setAdjustMode] = useState<"DELTA" | "ABSOLUTE_SET">("DELTA");
  const [adjustQty, setAdjustQty] = useState("5");
  const [adjustReason, setAdjustReason] =
    useState<Exclude<InventoryMovementReason, "INITIAL_SEED" | "ORDER_RESERVATION">>(
      "RESTOCK",
    );
  const [adjustNote, setAdjustNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "LOW_STOCK" && !item.isLowStock) return false;
      if (filter === "OUT_OF_STOCK" && !item.isOutOfStock) return false;
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.productTitle.toLowerCase().includes(q) ||
        item.variantTitle.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const formatTimestamp = (raw: Date | string) => {
    const dt = raw instanceof Date ? raw : new Date(raw);
    return new Intl.DateTimeFormat("es-419", {
      timeZone: storeTimezone,
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  };

  const openVariantDrawer = async (item: InventoryLedgerItem) => {
    setSelectedVariant(item);
    setAdjustMode("DELTA");
    setAdjustQty("5");
    setAdjustReason("RESTOCK");
    setAdjustNote("");
    setLoadingDrawer(true);
    setDrawerMovements([]);
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/catalog/inventory/${item.variantId}/movements`,
      );
      const data = await res.json();
      if (res.ok) {
        setDrawerMovements(data.movements);
      }
    } catch {
      toast.error("No se pudo cargar el historial de movimientos.");
    } finally {
      setLoadingDrawer(false);
    }
  };

  const handleApplyAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariant) return;

    const quantity = Number.parseInt(adjustQty, 10);
    if (!Number.isInteger(quantity)) {
      toast.error("Ingresa una cantidad entera válida.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/catalog/inventory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariant.variantId,
          mode: adjustMode,
          quantity,
          reason: adjustReason,
          note: adjustNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo aplicar el ajuste.");
        return;
      }

      const [invRes, movRes] = await Promise.all([
        fetch(`/api/stores/${storeSlug}/catalog/inventory`),
        fetch(
          `/api/stores/${storeSlug}/catalog/inventory/${selectedVariant.variantId}/movements`,
        ),
      ]);
      if (invRes.ok) {
        const invData = await invRes.json();
        setItems(invData.items);
        setRecentMovements(invData.recentMovements);
        setSummary(invData.summary);
        const updatedSelf = (invData.items as InventoryLedgerItem[]).find(
          (r) => r.variantId === selectedVariant.variantId,
        );
        if (updatedSelf) setSelectedVariant(updatedSelf);
      }
      if (movRes.ok) {
        const movData = await movRes.json();
        setDrawerMovements(movData.movements);
      }

      toast.success(
        `Stock de ${selectedVariant.sku} actualizado (${data.movement.previousStock} → ${data.movement.newStock}).`,
      );
      setAdjustNote("");
      router.refresh();
    } catch {
      toast.error("Error de red al registrar el movimiento.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Asymmetrical Header + Naked Summary Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-end">
        <div className="xl:col-span-5 flex flex-col gap-3">
          <h1 className="text-3xl sm:text-[42px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke">
            Inventario y{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              Kardex inmutable
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-obsidian-secondary">
            Controla existencias por SKU con registro histórico de cada reposición, merma o devolución y alertas automáticas.
          </p>
        </div>

        <dl className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-6 border-t sm:border-t-0 sm:border-l border-[var(--hairline-subtle)] pt-5 sm:pt-0 sm:pl-8">
          <div>
            <dt className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
              SKUs activos
            </dt>
            <dd className="mt-1 text-3xl font-light text-obsidian-smoke tabular-nums">
              {summary.totalSkus}
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
              Unidades
            </dt>
            <dd className="mt-1 text-3xl font-light text-obsidian-smoke tabular-nums">
              {summary.totalUnits}
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
              Bajo stock
            </dt>
            <dd className="mt-1 text-3xl font-light text-obsidian-amber tabular-nums">
              {summary.lowStockCount}
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
              Agotados
            </dt>
            <dd className="mt-1 text-3xl font-light text-obsidian-smoke tabular-nums">
              {summary.outOfStockCount}
            </dd>
          </div>
        </dl>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-5 border-t border-b border-[var(--hairline-subtle)] py-4">
        <div
          role="tablist"
          aria-label="Filtrar existencias"
          className="flex flex-wrap items-center gap-6"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.id)}
                className={cn(
                  "inline-flex items-center gap-2 text-xs transition-colors cursor-pointer",
                  active
                    ? "text-obsidian-smoke font-medium"
                    : "text-obsidian-muted hover:text-obsidian-secondary",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-[1.5px] transition-all",
                    active ? "w-4 bg-obsidian-turquoise" : "w-2 bg-obsidian-mid",
                  )}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-obsidian-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar SKU en inventario"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar SKU o producto…"
            className="w-full border-0 border-b border-obsidian-blue-gray bg-transparent py-2 pl-6 text-xs text-obsidian-smoke placeholder:text-obsidian-muted focus:border-obsidian-turquoise focus:outline-none"
          />
        </div>
      </div>

      {/* Stock Ledger + Recent Movements Vertical Thread */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        <div className="xl:col-span-8">
          {filteredItems.length === 0 ? (
            <EditorialEmptyState
              coordinate=".037"
              title="Sin movimientos o SKUs"
              editorialPhrase="en este filtro."
              description="Cuando registres productos en el catálogo aparecerán aquí para ajustar stock y auditar su Kardex."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--hairline-strong)] font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                    <th className="py-3 pr-4 font-normal">SKU</th>
                    <th className="py-3 pr-4 font-normal">Pieza / Variante</th>
                    <th className="py-3 pr-4 font-normal">Existencias</th>
                    <th className="py-3 pr-4 font-normal">Estado</th>
                    <th className="py-3 text-right font-normal">Kardex</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-subtle)]">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.variantId}
                      className="hover:bg-obsidian-graphite/40 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono-tech text-obsidian-smoke">
                        {item.sku}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-obsidian-smoke">
                          {item.productTitle}
                        </p>
                        <p className="text-[11px] text-obsidian-muted">
                          {item.variantTitle} · {item.formattedPrice}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 font-mono-tech text-sm tabular-nums text-obsidian-smoke">
                        {item.trackInventory ? item.stockOnHand : "∞"}
                      </td>
                      <td className="py-3.5 pr-4">
                        {item.isOutOfStock ? (
                          <span className="inline-flex items-center gap-2 text-obsidian-amber">
                            <span className="size-1.5 rounded-full bg-obsidian-amber" />
                            Agotado
                          </span>
                        ) : item.isLowStock ? (
                          <span className="inline-flex items-center gap-2 text-obsidian-amber">
                            <span className="size-1.5 rounded-full bg-obsidian-amber" />
                            Bajo ({`<=${item.lowStockThreshold}`})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-obsidian-secondary">
                            <span className="size-1.5 rounded-full bg-obsidian-turquoise" />
                            Disponible
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        <Button
                          variant="architectural"
                          size="sm"
                          onClick={() => void openVariantDrawer(item)}
                        >
                          <span>Ajustar stock</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 4-Col Recent Kardex Thread */}
        <aside className="xl:col-span-4 border-l border-[var(--hairline-subtle)] pl-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-obsidian-smoke">
              Últimos movimientos
            </h2>
            <History className="size-4 text-obsidian-muted" aria-hidden="true" />
          </div>

          {recentMovements.length === 0 ? (
            <p className="text-xs text-obsidian-muted">
              Todavía no se registran movimientos en el Kardex de la tienda.
            </p>
          ) : (
            <ol className="flex flex-col gap-4 border-l border-obsidian-slate pl-4">
              {recentMovements.slice(0, 8).map((m) => (
                <li key={m.id} className="relative flex flex-col gap-1">
                  <span
                    className={cn(
                      "absolute -left-[20.5px] top-1.5 size-2 rounded-full",
                      m.deltaQuantity >= 0
                        ? "bg-obsidian-turquoise"
                        : "bg-obsidian-amber",
                    )}
                    aria-hidden="true"
                  />
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono-tech text-obsidian-smoke">
                      {m.sku}
                    </span>
                    <span
                      className={cn(
                        "font-mono-tech tabular-nums",
                        m.deltaQuantity >= 0
                          ? "text-obsidian-turquoise"
                          : "text-obsidian-amber",
                      )}
                    >
                      {m.deltaQuantity >= 0
                        ? `+${m.deltaQuantity}`
                        : m.deltaQuantity}
                    </span>
                  </div>
                  <p className="text-[11px] text-obsidian-secondary">
                    {REASON_LABELS[m.reason]} · {m.previousStock} → {m.newStock} uds.
                  </p>
                  <p className="font-mono-tech text-[10px] text-obsidian-muted">
                    {formatTimestamp(m.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      {/* Transactional Stock Drawer */}
      <ArchitecturalDrawer
        open={Boolean(selectedVariant)}
        onClose={() => setSelectedVariant(null)}
        coordinate=".037"
        title={selectedVariant?.sku ?? "Ajuste de inventario"}
        editorialNote={
          selectedVariant
            ? `${selectedVariant.productTitle} · ${selectedVariant.variantTitle}`
            : undefined
        }
      >
        {selectedVariant ? (
          <div className="flex flex-col gap-8">
            <div className="flex items-baseline justify-between border-b border-[var(--hairline-subtle)] pb-4">
              <span className="text-xs text-obsidian-muted">Stock actual</span>
              <span className="font-mono-tech text-3xl font-light text-obsidian-smoke tabular-nums">
                {selectedVariant.stockOnHand} uds.
              </span>
            </div>

            <form onSubmit={handleApplyAdjustment} className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: "DELTA", label: "Variación (+/-)" },
                    { id: "ABSOLUTE_SET", label: "Conteo exacto" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={adjustMode === m.id}
                    onClick={() => setAdjustMode(m.id)}
                    className={cn(
                      "min-h-10 border px-3 text-xs transition-colors cursor-pointer",
                      adjustMode === m.id
                        ? "border-obsidian-turquoise bg-obsidian-bg text-obsidian-smoke font-medium"
                        : "border-[var(--hairline-strong)] text-obsidian-muted",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <HairlineField
                  index="01"
                  label={adjustMode === "DELTA" ? "Cantidad (+/-)" : "Nuevo total"}
                  htmlFor="inv-qty"
                >
                  <HairlineInput
                    id="inv-qty"
                    type="number"
                    required
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    className="font-mono-tech"
                  />
                </HairlineField>

                <HairlineField index="02" label="Motivo" htmlFor="inv-reason">
                  <HairlineSelect
                    id="inv-reason"
                    value={adjustReason}
                    onChange={(e) =>
                      setAdjustReason(
                        e.target.value as Exclude<
                          InventoryMovementReason,
                          "INITIAL_SEED" | "ORDER_RESERVATION"
                        >,
                      )
                    }
                    options={[
                      { value: "RESTOCK", label: "Reposición / Compra" },
                      { value: "MANUAL_CORRECTION", label: "Corrección manual" },
                      { value: "DAMAGE_LOSS", label: "Merma o daño" },
                      { value: "RETURN", label: "Devolución" },
                    ]}
                  />
                </HairlineField>
              </div>

              <HairlineField index="03" label="Nota de auditoría" htmlFor="inv-note">
                <HairlineInput
                  id="inv-note"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Ej. Recepción lote proveedor #204"
                />
              </HairlineField>

              <Button type="submit" variant="turquoise" disabled={submitting}>
                <span>
                  {submitting ? "Registrando movimiento..." : "Aplicar ajuste al Kardex"}
                </span>
              </Button>
            </form>

            {/* Variant Kardex Timeline */}
            <div className="border-t border-[var(--hairline-subtle)] pt-6 flex flex-col gap-4">
              <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
                Historial inmutable de {selectedVariant.sku}
              </h3>

              {loadingDrawer ? (
                <p className="text-xs text-obsidian-muted">Cargando trazabilidad…</p>
              ) : drawerMovements.length === 0 ? (
                <p className="text-xs text-obsidian-muted">
                  Sin movimientos previos para este SKU.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--hairline-subtle)]">
                  {drawerMovements.map((mov) => (
                    <li
                      key={mov.id}
                      className="flex items-start justify-between gap-4 py-3 text-xs"
                    >
                      <div>
                        <p className="text-obsidian-smoke">
                          {REASON_LABELS[mov.reason]}
                        </p>
                        <p className="mt-0.5 text-[11px] text-obsidian-muted">
                          {mov.note || `${mov.previousStock} → ${mov.newStock} uds.`}
                        </p>
                        <p className="mt-0.5 font-mono-tech text-[10px] text-obsidian-muted">
                          {formatTimestamp(mov.createdAt)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "font-mono-tech tabular-nums",
                          mov.deltaQuantity >= 0
                            ? "text-obsidian-turquoise"
                            : "text-obsidian-amber",
                        )}
                      >
                        {mov.deltaQuantity >= 0
                          ? `+${mov.deltaQuantity}`
                          : mov.deltaQuantity}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </ArchitecturalDrawer>
    </div>
  );
}
