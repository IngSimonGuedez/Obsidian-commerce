"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Pencil, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import {
  editableStringToMinorUnits,
  formatMinorForPreview,
  minorUnitsToEditableString,
} from "@/modules/catalog/ui/price-input-utils";
import type { ProductStatus } from "@/shared/db/schema";
import type { CurrencyCode } from "@/shared/domain/money";
import { buttonClassName } from "@/shared/ui/button";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

export interface StoreVariantRow {
  id: string;
  productId: string;
  productTitle: string;
  productStatus: ProductStatus;
  variantTitle: string;
  sku: string;
  optionValues: Record<string, string>;
  priceMinor: number;
  formattedPrice: string;
  compareAtPriceMinor: number | null;
  stockOnHand: number;
  lowStockThreshold: number;
  weightGrams: number | null;
  isDefault: boolean;
}

export interface VariantsMatrixViewProps {
  storeSlug: string;
  currencyCode: CurrencyCode;
  canEdit: boolean;
  initialVariants: readonly StoreVariantRow[];
}

/**
 * `#036` Split Enterprise Cross-Store Variant & SKU Precision Matrix
 */
export function VariantsMatrixView({
  storeSlug,
  currencyCode,
  canEdit,
  initialVariants,
}: VariantsMatrixViewProps) {
  const router = useRouter();
  const [rows, setRows] = useState<StoreVariantRow[]>([...initialVariants]);
  const [query, setQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<"ALL" | "DISCOUNT" | "LOW_STOCK">("ALL");
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [draftSku, setDraftSku] = useState("");
  const [draftPrice, setDraftPrice] = useState("");
  const [draftCompare, setDraftCompare] = useState("");
  const [draftThreshold, setDraftThreshold] = useState("5");
  const [draftWeight, setDraftWeight] = useState("");
  const [saving, setSaving] = useState(false);

  const telemetry = useMemo(() => {
    const prices = rows.map((r) => r.priceMinor);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    const discountedCount = rows.filter(
      (r) => r.compareAtPriceMinor !== null && r.compareAtPriceMinor > r.priceMinor,
    ).length;
    const lowStockCount = rows.filter(
      (r) => r.stockOnHand <= r.lowStockThreshold,
    ).length;
    return {
      minFormatted: formatMinorForPreview(minPrice, currencyCode),
      maxFormatted: formatMinorForPreview(maxPrice, currencyCode),
      hasSpread: maxPrice > minPrice,
      discountedCount,
      lowStockCount,
    };
  }, [currencyCode, rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (
        quickFilter === "DISCOUNT" &&
        !(r.compareAtPriceMinor !== null && r.compareAtPriceMinor > r.priceMinor)
      ) {
        return false;
      }
      if (quickFilter === "LOW_STOCK" && r.stockOnHand > r.lowStockThreshold) {
        return false;
      }
      if (!q) return true;
      return (
        r.sku.toLowerCase().includes(q) ||
        r.productTitle.toLowerCase().includes(q) ||
        r.variantTitle.toLowerCase().includes(q)
      );
    });
  }, [quickFilter, rows, query]);

  const startEdit = (row: StoreVariantRow) => {
    setEditingRowId(row.id);
    setDraftSku(row.sku);
    setDraftPrice(minorUnitsToEditableString(row.priceMinor, currencyCode));
    setDraftCompare(
      minorUnitsToEditableString(row.compareAtPriceMinor, currencyCode),
    );
    setDraftThreshold(String(row.lowStockThreshold));
    setDraftWeight(row.weightGrams !== null ? String(row.weightGrams) : "");
  };

  const handleSaveRow = async (rowId: string) => {
    const priceMinor = editableStringToMinorUnits(draftPrice, currencyCode);
    if (priceMinor === null) {
      toast.error("Ingresa un precio válido.");
      return;
    }
    const compareAtPriceMinor = draftCompare.trim()
      ? editableStringToMinorUnits(draftCompare, currencyCode)
      : null;

    setSaving(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/catalog/variants`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: rowId,
          sku: draftSku.trim().toUpperCase(),
          priceMinor,
          compareAtPriceMinor,
          lowStockThreshold: Number.parseInt(draftThreshold, 10) || 0,
          weightGrams: draftWeight.trim()
            ? Number.parseInt(draftWeight, 10)
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo actualizar la variante.");
        return;
      }

      setRows((prev) =>
        prev.map((item) =>
          item.id === rowId
            ? {
                ...item,
                sku: data.variant.sku,
                priceMinor: data.variant.priceMinor,
                formattedPrice: formatMinorForPreview(
                  data.variant.priceMinor,
                  currencyCode,
                ),
                compareAtPriceMinor: data.variant.compareAtPriceMinor,
                lowStockThreshold: data.variant.lowStockThreshold,
                weightGrams: data.variant.weightGrams,
              }
            : item,
        ),
      );
      setEditingRowId(null);
      toast.success(`SKU ${data.variant.sku} actualizado.`);
      router.refresh();
    } catch {
      toast.error("Error de red al guardar la variante.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors w-fit"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver a Productos</span>
            </Link>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Matriz de{" "}
              <span className="font-editorial italic font-normal text-[#D8E2E6]">
                Variantes y SKUs
              </span>
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-xl">
              Edición rápida de precios en {currencyCode}, códigos SKU únicos por tienda y umbrales de alerta sin abandonar la tabla.
            </p>
          </div>

          {canEdit ? (
            <Link
              href={`/stores/${storeSlug}/products/new`}
              className={buttonClassName({ variant: "white-pill" })}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Nueva pieza</span>
            </Link>
          ) : null}
        </div>
      }
      overlapContent={
        <div className="split-card-floating p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 flex-1">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                Banda de precios ({currencyCode})
              </span>
              <span className="font-mono-tech text-[19px] font-bold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                {telemetry.hasSpread
                  ? `${telemetry.minFormatted} — ${telemetry.maxFormatted}`
                  : telemetry.minFormatted}
              </span>
            </div>

            <div className="flex flex-col gap-1 sm:border-l sm:border-[var(--border-color)] sm:pl-5">
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                SKUs con oferta activa
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tech text-[19px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  {telemetry.discountedCount}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  de {rows.length} variantes
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1 sm:border-l sm:border-[var(--border-color)] sm:pl-5">
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                Alerta de reposición
              </span>
              <div className="flex items-baseline gap-2">
                <span
                  className={cn(
                    "font-mono-tech text-[19px] font-bold tabular-nums",
                    telemetry.lowStockCount > 0
                      ? "text-[var(--accent-coral-text)]"
                      : "text-[var(--text-primary)]",
                  )}
                >
                  {telemetry.lowStockCount}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  bajo umbral mínimo
                </span>
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filtro rápido de variantes"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-1 w-fit shrink-0"
          >
            {(
              [
                { id: "ALL", label: `Todas (${rows.length})` },
                { id: "DISCOUNT", label: `Con oferta (${telemetry.discountedCount})` },
                { id: "LOW_STOCK", label: `Stock bajo (${telemetry.lowStockCount})` },
              ] as const
            ).map((pill) => {
              const active = quickFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setQuickFilter(pill.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer tabular-nums",
                    active
                      ? "bg-[var(--bg-header)] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filtrar variantes por SKU o producto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar por SKU, producto o combinación…"
              className="h-10 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>

          <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
            {filtered.length} {filtered.length === 1 ? "variante" : "variantes"}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="split-card p-12 text-center flex flex-col items-center gap-3">
            <p className="text-[16px] font-bold text-[var(--text-primary)]">
              Sin variantes coincidentes
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] max-w-md">
              Crea un producto con ejes de color, talla o material en el Estudio de Pieza para generar su matriz combinatoria automáticamente.
            </p>
            <Link
              href={`/stores/${storeSlug}/products/new`}
              className={buttonClassName({ variant: "teal" })}
            >
              Abrir Estudio de Pieza
            </Link>
          </div>
        ) : (
          <div className="split-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="py-3.5 px-4">SKU</th>
                    <th className="py-3.5 px-4">Pieza / Combinación</th>
                    <th className="py-3.5 px-4">Precio ({currencyCode})</th>
                    <th className="py-3.5 px-4">Antes / Dto.</th>
                    <th className="py-3.5 px-4">Umbral alerta</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4 text-right">Ajuste</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {filtered.map((row) => {
                    const isEditing = editingRowId === row.id;
                    const optionEntries = Object.entries(row.optionValues);
                    const discountPct =
                      row.compareAtPriceMinor !== null &&
                      row.compareAtPriceMinor > row.priceMinor
                        ? Math.round(
                            ((row.compareAtPriceMinor - row.priceMinor) /
                              row.compareAtPriceMinor) *
                              100,
                          )
                        : null;
                    const isOut = row.stockOnHand <= 0;
                    const isLow = !isOut && row.stockOnHand <= row.lowStockThreshold;

                    return (
                      <tr
                        key={row.id}
                        className={cn(
                          "transition-colors",
                          isEditing
                            ? "bg-[var(--accent-teal-soft)]/35"
                            : "hover:bg-[var(--bg-subtle)]/65",
                        )}
                      >
                        <td className="py-3.5 px-4 font-mono-tech text-[12px]">
                          {isEditing ? (
                            <input
                              aria-label="Editar SKU"
                              value={draftSku}
                              onChange={(e) => setDraftSku(e.target.value)}
                              className="w-36 border-b border-[var(--accent-teal)] bg-transparent py-1 text-[12px] uppercase text-[var(--text-primary)] focus:outline-none"
                            />
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                              {row.sku}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <Link
                            href={`/stores/${storeSlug}/products/${row.productId}`}
                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal)]"
                          >
                            {row.productTitle}
                          </Link>
                          {optionEntries.length > 0 ? (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {optionEntries.map(([axis, val]) => (
                                <span
                                  key={`${axis}-${val}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                                >
                                  <span className="opacity-70">{axis}:</span>
                                  <strong className="font-semibold text-[var(--text-primary)]">
                                    {val}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {row.variantTitle}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono-tech font-bold tabular-nums">
                          {isEditing ? (
                            <input
                              aria-label="Editar precio"
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(e.target.value)}
                              className="w-28 border-b border-[var(--accent-teal)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:outline-none"
                            />
                          ) : (
                            <span className="text-[var(--text-primary)]">
                              {row.formattedPrice}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 tabular-nums text-[var(--text-secondary)]">
                          {isEditing ? (
                            <input
                              aria-label="Editar precio comparación"
                              value={draftCompare}
                              onChange={(e) => setDraftCompare(e.target.value)}
                              placeholder="—"
                              className="w-24 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                            />
                          ) : row.compareAtPriceMinor !== null ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="font-mono-tech line-through opacity-75">
                                {formatMinorForPreview(
                                  row.compareAtPriceMinor,
                                  currencyCode,
                                )}
                              </span>
                              {discountPct && discountPct > 0 ? (
                                <span className="rounded-full bg-[var(--accent-teal-soft)] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[var(--accent-teal-text)]">
                                  -{discountPct}%
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono-tech tabular-nums text-[var(--text-secondary)]">
                          {isEditing ? (
                            <input
                              aria-label="Editar umbral de stock bajo"
                              type="number"
                              min={0}
                              value={draftThreshold}
                              onChange={(e) => setDraftThreshold(e.target.value)}
                              className="w-16 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                            />
                          ) : (
                            `<= ${row.lowStockThreshold}`
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono-tech font-bold tabular-nums">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px]",
                              isOut
                                ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                                : isLow
                                  ? "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]"
                                  : "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
                            )}
                          >
                            {row.stockOnHand} uds.
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {canEdit ? (
                            isEditing ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label="Guardar cambios de variante"
                                  disabled={saving}
                                  onClick={() => void handleSaveRow(row.id)}
                                  className="flex size-8 items-center justify-center rounded-lg bg-[var(--accent-teal)] text-white hover:opacity-90 cursor-pointer"
                                >
                                  <Check className="size-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Cancelar edición de variante"
                                  onClick={() => setEditingRowId(null)}
                                  className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--accent-coral-text)] cursor-pointer"
                                >
                                  <X className="size-4" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Editar variante ${row.sku}`}
                                onClick={() => startEdit(row)}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                              </button>
                            )
                          ) : (
                            <span className="text-[12px] text-[var(--text-muted)]">
                              Solo lectura
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </SplitPageFrame>
  );
}
