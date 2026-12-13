"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  History,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import type {
  InventoryLedgerItem,
  InventoryMovementRecord,
  InventoryStockFilter,
} from "@/modules/catalog/inventory.service";
import type { InventoryMovementReason } from "@/shared/db/schema";
import { ArchitecturalDrawer } from "@/shared/ui/architectural-drawer";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

const FILTER_OPTIONS: readonly { id: InventoryStockFilter; label: string }[] = [
  { id: "ALL", label: "Todo el almacén" },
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
 * `#037` Warehouse Health Diagnostic Console & Immutable Kardex Tape:
 * - Distinct silhouette: Full-width Interactive Warehouse Diagnostic Slab overlapping the dark seam
 *   with a 3-segment proportional Stock Health Bar (Healthy Teal / Low Stock Amber / Depleted Coral).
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

  const healthyCount = Math.max(
    0,
    summary.totalSkus - summary.lowStockCount - summary.outOfStockCount,
  );
  const denom = Math.max(1, summary.totalSkus);
  const healthyPct = Math.round((healthyCount / denom) * 100);
  const lowPct = Math.round((summary.lowStockCount / denom) * 100);
  const outPct = Math.max(0, 100 - healthyPct - lowPct);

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
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver a Productos</span>
            </Link>
            <h1 className="text-[30px] sm:text-[38px] font-bold leading-tight tracking-[-0.03em] text-white">
              Almacén y{" "}
              <span className="font-editorial italic font-normal text-[#67D5EE]">
                Kardex inmutable
              </span>
            </h1>
            <p className="text-[13.5px] text-[#98A2A6] max-w-2xl">
              Trazabilidad transaccional por SKU con bloqueo matemático contra stock negativo y auditoría perpetua.
            </p>
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-baseline gap-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  Unidades Físicas Totales
                </p>
                <p className="mt-1 text-[34px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                  {summary.totalUnits}{" "}
                  <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                    en {summary.totalSkus} SKUs
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] cursor-pointer hover:underline"
              >
                <span className="size-2.5 rounded-full bg-[var(--accent-teal)]" />
                <span>Óptimo ({healthyCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter("LOW_STOCK")}
                className="inline-flex items-center gap-2 font-semibold text-[var(--accent-peach-text)] cursor-pointer hover:underline"
              >
                <span className="size-2.5 rounded-full bg-[#E5993C]" />
                <span>Bajo stock ({summary.lowStockCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter("OUT_OF_STOCK")}
                className="inline-flex items-center gap-2 font-semibold text-[var(--accent-coral-text)] cursor-pointer hover:underline"
              >
                <span className="size-2.5 rounded-full bg-[var(--accent-coral)]" />
                <span>Agotados ({summary.outOfStockCount})</span>
              </button>
            </div>
          </div>

          {/* 3-Segment Proportional Warehouse Health Bar */}
          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] gap-0.5"
            aria-label="Distribución de salud del inventario"
          >
            {healthyPct > 0 ? (
              <div
                className="h-full bg-[var(--accent-teal)] transition-all duration-300"
                style={{ width: `${healthyPct}%` }}
              />
            ) : null}
            {lowPct > 0 ? (
              <div
                className="h-full bg-[#E5993C] transition-all duration-300"
                style={{ width: `${lowPct}%` }}
              />
            ) : null}
            {outPct > 0 ? (
              <div
                className="h-full bg-[var(--accent-coral)] transition-all duration-300"
                style={{ width: `${outPct}%` }}
              />
            ) : null}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtrar existencias"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-1"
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
                    "rounded-full px-4 py-1.5 text-[12px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--bg-header)] text-white font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar SKU en inventario"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar por SKU o pieza…"
              className="h-10 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
          <div className="split-card xl:col-span-8 overflow-hidden">
            {filteredItems.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-[15px] font-bold text-[var(--text-primary)]">
                  Sin SKUs en este filtro
                </p>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Cambia el filtro activo para inspeccionar el resto del inventario.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                      <th className="py-3.5 px-4">SKU</th>
                      <th className="py-3.5 px-4">Pieza / Variante</th>
                      <th className="py-3.5 px-4">Nivel vs Umbral</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-4 text-right">Kardex</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {filteredItems.map((item) => {
                      const gaugePct = item.trackInventory
                        ? Math.min(
                            100,
                            Math.round(
                              (item.stockOnHand /
                                Math.max(item.lowStockThreshold * 4, 20)) *
                                100,
                            ),
                          )
                        : 100;

                      return (
                        <tr
                          key={item.variantId}
                          className="hover:bg-[var(--bg-subtle)]/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono-tech text-[12px] font-bold text-[var(--text-primary)]">
                            {item.sku}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[var(--text-primary)]">
                              {item.productTitle}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {item.variantTitle} · {item.formattedPrice}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col gap-1.5 w-28">
                              <span className="text-[14px] font-bold tabular-nums text-[var(--text-primary)]">
                                {item.trackInventory ? `${item.stockOnHand} uds.` : "∞"}
                              </span>
                              <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full",
                                    item.isOutOfStock
                                      ? "bg-[var(--accent-coral)]"
                                      : item.isLowStock
                                        ? "bg-[#E5993C]"
                                        : "bg-[var(--accent-teal)]",
                                  )}
                                  style={{
                                    width: `${Math.max(gaugePct, item.isOutOfStock ? 100 : 12)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {item.isOutOfStock ? (
                              <span className="inline-flex rounded-full bg-[var(--accent-coral-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-coral-text)]">
                                Agotado
                              </span>
                            ) : item.isLowStock ? (
                              <span className="inline-flex rounded-full bg-[var(--accent-peach-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-peach-text)]">
                                Bajo ({`<=${item.lowStockThreshold}`})
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-teal-text)]">
                                Disponible
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Button
                              variant="teal-soft"
                              size="sm"
                              onClick={() => void openVariantDrawer(item)}
                            >
                              <span>Ajustar stock</span>
                              <ArrowRight className="size-3.5" aria-hidden="true" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right 4-Col Immutable Kardex Audit Tape */}
          <aside className="split-card xl:col-span-4 p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3.5">
              <div>
                <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Cinta de Auditoría Kardex
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Últimas mutaciones verificadas
                </p>
              </div>
              <History className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
            </div>

            {recentMovements.length === 0 ? (
              <p className="text-[12px] text-[var(--text-secondary)]">
                Todavía no se registran movimientos en el Kardex de la tienda.
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {recentMovements.slice(0, 8).map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono-tech text-[12px] font-bold text-[var(--text-primary)] truncate">
                        {m.sku}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {REASON_LABELS[m.reason]} · {m.previousStock} → {m.newStock}
                      </p>
                      <p className="mt-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {formatTimestamp(m.createdAt)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 font-mono-tech text-[11px] font-bold tabular-nums",
                        m.deltaQuantity >= 0
                          ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                          : "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]",
                      )}
                    >
                      {m.deltaQuantity >= 0
                        ? `+${m.deltaQuantity}`
                        : m.deltaQuantity}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>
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
          <div className="flex flex-col gap-7">
            <div className="flex items-baseline justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-3.5">
              <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                Stock actual
              </span>
              <span className="text-[28px] font-bold text-[var(--text-primary)] tabular-nums">
                {selectedVariant.stockOnHand} uds.
              </span>
            </div>

            <form onSubmit={handleApplyAdjustment} className="flex flex-col gap-5">
              {(() => {
                const parsed = Number.parseInt(adjustQty, 10);
                const safeVal = Number.isInteger(parsed) ? parsed : 0;
                const projected =
                  adjustMode === "DELTA"
                    ? selectedVariant.stockOnHand + safeVal
                    : safeVal;
                const invalid = projected < 0;
                return (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input-well)] px-4 py-2.5 text-[12px]">
                    <span className="font-medium text-[var(--text-secondary)]">
                      Proyección tras Kardex
                    </span>
                    <span
                      className={cn(
                        "font-mono-tech font-bold tabular-nums",
                        invalid
                          ? "text-[var(--accent-coral-text)]"
                          : "text-[var(--accent-teal-text)]",
                      )}
                    >
                      {selectedVariant.stockOnHand} → {projected} uds.
                    </span>
                  </div>
                );
              })()}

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
                      "min-h-10 rounded-xl border px-3 text-[12px] font-semibold transition-colors cursor-pointer",
                      adjustMode === m.id
                        ? "border-[var(--bg-header)] bg-[var(--bg-header)] text-white shadow-xs"
                        : "border-[var(--border-input)] bg-[var(--bg-input-well)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <HairlineField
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

                <HairlineField label="Motivo" htmlFor="inv-reason">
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

              <HairlineField label="Nota de auditoría" htmlFor="inv-note">
                <HairlineInput
                  id="inv-note"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Ej. Recepción lote proveedor #204"
                />
              </HairlineField>

              <Button type="submit" variant="teal" disabled={submitting}>
                <span>
                  {submitting ? "Registrando movimiento..." : "Aplicar ajuste al Kardex"}
                </span>
              </Button>
            </form>

            <div className="border-t border-[var(--border-color)] pt-5 flex flex-col gap-3.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Historial inmutable de {selectedVariant.sku}
              </h3>

              {loadingDrawer ? (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Cargando trazabilidad…
                </p>
              ) : drawerMovements.length === 0 ? (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Sin movimientos previos para este SKU.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-color)]">
                  {drawerMovements.map((mov) => (
                    <li
                      key={mov.id}
                      className="flex items-start justify-between gap-4 py-3 text-[12px]"
                    >
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">
                          {REASON_LABELS[mov.reason]}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {mov.note || `${mov.previousStock} → ${mov.newStock} uds.`}
                        </p>
                        <p className="mt-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                          {formatTimestamp(mov.createdAt)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "font-mono-tech font-bold tabular-nums",
                          mov.deltaQuantity >= 0
                            ? "text-[var(--accent-teal-text)]"
                            : "text-[var(--accent-coral-text)]",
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
    </SplitPageFrame>
  );
}
