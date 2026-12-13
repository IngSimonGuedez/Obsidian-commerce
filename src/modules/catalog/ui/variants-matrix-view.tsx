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
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [draftSku, setDraftSku] = useState("");
  const [draftPrice, setDraftPrice] = useState("");
  const [draftCompare, setDraftCompare] = useState("");
  const [draftThreshold, setDraftThreshold] = useState("5");
  const [draftWeight, setDraftWeight] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.sku.toLowerCase().includes(q) ||
        r.productTitle.toLowerCase().includes(q) ||
        r.variantTitle.toLowerCase().includes(q),
    );
  }, [rows, query]);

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
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver a Productos</span>
            </Link>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Matriz de Variantes y SKUs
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
              <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="py-3.5 px-4">SKU</th>
                    <th className="py-3.5 px-4">Pieza / Combinación</th>
                    <th className="py-3.5 px-4">Precio ({currencyCode})</th>
                    <th className="py-3.5 px-4">Antes</th>
                    <th className="py-3.5 px-4">Umbral alerta</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4 text-right">Ajuste</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {filtered.map((row) => {
                    const isEditing = editingRowId === row.id;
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
                            <span className="font-semibold text-[var(--text-primary)]">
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
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {row.variantTitle}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 font-bold tabular-nums">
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
                            formatMinorForPreview(row.compareAtPriceMinor, currencyCode)
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="py-3.5 px-4 tabular-nums text-[var(--text-secondary)]">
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

                        <td className="py-3.5 px-4 font-bold tabular-nums text-[var(--accent-teal-text)]">
                          {row.stockOnHand}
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
