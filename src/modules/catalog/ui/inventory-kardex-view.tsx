"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  History,
  PackageCheck,
  PackageX,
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
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";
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
 * `#037` Split Enterprise Transactional Inventory & Immutable Kardex Workbench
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
        <div className="flex flex-col gap-2">
          <Link
            href={`/stores/${storeSlug}/products`}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Volver a Productos</span>
          </Link>
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Inventario y Kardex Inmutable
          </h1>
          <p className="text-[13px] text-[#98A2A6] max-w-2xl">
            Controla existencias por SKU con trazabilidad transaccional de cada reposición, merma, devolución o ajuste manual.
          </p>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="SKUs Activos"
            value={String(summary.totalSkus)}
            deltaText="Bajo monitoreo Kardex"
            icon={<Boxes className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[12, 14, 15, 18, 20, Math.max(summary.totalSkus, 22)]}
          />
          <SplitKpiCard
            label="Unidades Totales"
            value={String(summary.totalUnits)}
            deltaText="Existencias físicas"
            icon={<PackageCheck className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[100, 140, 130, 175, 210, Math.max(summary.totalUnits, 220)]}
          />
          <SplitKpiCard
            label="Bajo Stock"
            value={String(summary.lowStockCount)}
            deltaText={
              summary.lowStockCount > 0 ? "Requieren reposición" : "Nivel óptimo"
            }
            trend={summary.lowStockCount > 0 ? "negative" : "positive"}
            icon={<AlertTriangle className="size-5 stroke-[1.75]" />}
            iconTone="peach"
            sparkline={
              summary.lowStockCount > 0
                ? [5, 4, 6, 5, 4, 3]
                : [2, 2, 1, 1, 0, 0]
            }
          />
          <SplitKpiCard
            label="Agotados"
            value={String(summary.outOfStockCount)}
            deltaText={
              summary.outOfStockCount > 0 ? "Sin disponibilidad" : "Sin quiebres"
            }
            trend={summary.outOfStockCount > 0 ? "negative" : "positive"}
            icon={<PackageX className="size-5 stroke-[1.75]" />}
            iconTone="coral"
            sparkline={
              summary.outOfStockCount > 0
                ? [3, 2, 3, 2, 2, 1]
                : [1, 1, 0, 0, 0, 0]
            }
          />
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Filter Pills + Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtrar existencias"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-1"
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
                    "rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer",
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
              placeholder="Buscar SKU o producto…"
              className="h-10 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>
        </div>

        {/* Stock Ledger + Recent Kardex Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
          <div className="split-card xl:col-span-8 overflow-hidden">
            {filteredItems.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-[15px] font-bold text-[var(--text-primary)]">
                  Sin SKUs en este filtro
                </p>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Cuando registres productos en el catálogo aparecerán aquí para ajustar stock y auditar su Kardex.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                      <th className="py-3.5 px-4">SKU</th>
                      <th className="py-3.5 px-4">Pieza / Variante</th>
                      <th className="py-3.5 px-4">Existencias</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-4 text-right">Kardex</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.variantId}
                        className="hover:bg-[var(--bg-subtle)]/65 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono-tech text-[12px] font-semibold text-[var(--text-primary)]">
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
                        <td className="py-3.5 px-4 text-[15px] font-bold tabular-nums text-[var(--text-primary)]">
                          {item.trackInventory ? item.stockOnHand : "∞"}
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
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right 4-Col Recent Kardex Thread */}
          <aside className="split-card xl:col-span-4 p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3.5">
              <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                Últimos movimientos
              </h2>
              <History className="size-4 text-[var(--text-muted)]" aria-hidden="true" />
            </div>

            {recentMovements.length === 0 ? (
              <p className="text-[12px] text-[var(--text-secondary)]">
                Todavía no se registran movimientos en el Kardex de la tienda.
              </p>
            ) : (
              <ol className="flex flex-col gap-4 border-l border-[var(--border-color)] pl-4">
                {recentMovements.slice(0, 8).map((m) => (
                  <li key={m.id} className="relative flex flex-col gap-0.5">
                    <span
                      className={cn(
                        "absolute -left-[20.5px] top-1.5 size-2 rounded-full",
                        m.deltaQuantity >= 0
                          ? "bg-[var(--accent-teal)]"
                          : "bg-[var(--accent-coral)]",
                      )}
                      aria-hidden="true"
                    />
                    <div className="flex items-baseline justify-between gap-2 text-[12px]">
                      <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                        {m.sku}
                      </span>
                      <span
                        className={cn(
                          "font-mono-tech font-bold tabular-nums",
                          m.deltaQuantity >= 0
                            ? "text-[var(--accent-teal-text)]"
                            : "text-[var(--accent-coral-text)]",
                        )}
                      >
                        {m.deltaQuantity >= 0
                          ? `+${m.deltaQuantity}`
                          : m.deltaQuantity}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {REASON_LABELS[m.reason]} · {m.previousStock} → {m.newStock} uds.
                    </p>
                    <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {formatTimestamp(m.createdAt)}
                    </p>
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
                        ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                        : "border-[var(--border-color)] text-[var(--text-secondary)]",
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

              <Button type="submit" variant="teal" disabled={submitting}>
                <span>
                  {submitting ? "Registrando movimiento..." : "Aplicar ajuste al Kardex"}
                </span>
              </Button>
            </form>

            {/* Variant Kardex Timeline */}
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
