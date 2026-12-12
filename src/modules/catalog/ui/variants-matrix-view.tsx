"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Pencil, Search, X } from "lucide-react";
import { toast } from "sonner";
import {
  editableStringToMinorUnits,
  formatMinorForPreview,
  minorUnitsToEditableString,
} from "@/modules/catalog/ui/price-input-utils";
import type { ProductStatus } from "@/shared/db/schema";
import type { CurrencyCode } from "@/shared/domain/money";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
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
 * `#036` Cross-Store Variant & SKU Precision Matrix:
 * - High-density tabular ledger with monospace SKU search and row-level inline price/SKU editing.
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
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3 max-w-2xl">
          <h1 className="text-3xl sm:text-[42px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke">
            Matriz de{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              variantes y SKUs
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-obsidian-secondary">
            Edición rápida de precios en {currencyCode}, códigos SKU únicos por tienda y umbrales de alerta sin abandonar la tabla.
          </p>
        </div>

        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-obsidian-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filtrar variantes por SKU o producto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar SKU o variante…"
            className="w-full border-0 border-b border-obsidian-blue-gray bg-transparent py-2 pl-6 text-xs text-obsidian-smoke placeholder:text-obsidian-muted focus:border-obsidian-turquoise focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EditorialEmptyState
          coordinate=".036"
          title="Sin variantes"
          editorialPhrase="coincidentes."
          description="Crea un producto con ejes de color, talla o material en el Estudio de Pieza para generar su matriz combinatoria automáticamente."
          actionLabel="Abrir Estudio de Pieza"
          onAction={() => router.push(`/stores/${storeSlug}/products/new`)}
        />
      ) : (
        <div className="overflow-x-auto border-t border-[var(--hairline-subtle)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline-strong)] font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                <th className="py-3.5 pr-4 font-normal">SKU</th>
                <th className="py-3.5 pr-4 font-normal">Pieza / Combinación</th>
                <th className="py-3.5 pr-4 font-normal">Precio ({currencyCode})</th>
                <th className="py-3.5 pr-4 font-normal">Antes</th>
                <th className="py-3.5 pr-4 font-normal">Umbral alerta</th>
                <th className="py-3.5 pr-4 font-normal">Stock</th>
                <th className="py-3.5 text-right font-normal">Ajuste</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-subtle)]">
              {filtered.map((row) => {
                const isEditing = editingRowId === row.id;
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      "transition-colors",
                      isEditing
                        ? "bg-obsidian-graphite/70"
                        : "hover:bg-obsidian-graphite/35",
                    )}
                  >
                    <td className="py-3.5 pr-4 font-mono-tech">
                      {isEditing ? (
                        <input
                          aria-label="Editar SKU"
                          value={draftSku}
                          onChange={(e) => setDraftSku(e.target.value)}
                          className="w-36 border-b border-obsidian-turquoise bg-transparent py-1 text-xs uppercase text-obsidian-smoke focus:outline-none"
                        />
                      ) : (
                        <span className="text-obsidian-smoke">{row.sku}</span>
                      )}
                    </td>

                    <td className="py-3.5 pr-4">
                      <Link
                        href={`/stores/${storeSlug}/products/${row.productId}`}
                        className="font-medium text-obsidian-smoke hover:text-obsidian-turquoise"
                      >
                        {row.productTitle}
                      </Link>
                      <p className="text-[11px] text-obsidian-muted">
                        {row.variantTitle}
                      </p>
                    </td>

                    <td className="py-3.5 pr-4 font-mono-tech tabular-nums">
                      {isEditing ? (
                        <input
                          aria-label="Editar precio"
                          value={draftPrice}
                          onChange={(e) => setDraftPrice(e.target.value)}
                          className="w-28 border-b border-obsidian-turquoise bg-transparent py-1 text-xs text-obsidian-smoke focus:outline-none"
                        />
                      ) : (
                        <span className="text-obsidian-smoke">
                          {row.formattedPrice}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 pr-4 font-mono-tech tabular-nums text-obsidian-muted">
                      {isEditing ? (
                        <input
                          aria-label="Editar precio comparación"
                          value={draftCompare}
                          onChange={(e) => setDraftCompare(e.target.value)}
                          placeholder="—"
                          className="w-24 border-b border-obsidian-blue-gray bg-transparent py-1 text-xs text-obsidian-smoke focus:border-obsidian-turquoise focus:outline-none"
                        />
                      ) : row.compareAtPriceMinor !== null ? (
                        formatMinorForPreview(row.compareAtPriceMinor, currencyCode)
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="py-3.5 pr-4 font-mono-tech tabular-nums text-obsidian-secondary">
                      {isEditing ? (
                        <input
                          aria-label="Editar umbral de stock bajo"
                          type="number"
                          min={0}
                          value={draftThreshold}
                          onChange={(e) => setDraftThreshold(e.target.value)}
                          className="w-16 border-b border-obsidian-blue-gray bg-transparent py-1 text-xs text-obsidian-smoke focus:border-obsidian-turquoise focus:outline-none"
                        />
                      ) : (
                        `<= ${row.lowStockThreshold}`
                      )}
                    </td>

                    <td className="py-3.5 pr-4 font-mono-tech tabular-nums text-obsidian-secondary">
                      {row.stockOnHand}
                    </td>

                    <td className="py-3.5 text-right">
                      {canEdit ? (
                        isEditing ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Guardar cambios de variante"
                              disabled={saving}
                              onClick={() => void handleSaveRow(row.id)}
                              className="p-1.5 text-obsidian-turquoise hover:opacity-80 cursor-pointer"
                            >
                              <Check className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label="Cancelar edición de variante"
                              onClick={() => setEditingRowId(null)}
                              className="p-1.5 text-obsidian-muted hover:text-obsidian-amber cursor-pointer"
                            >
                              <X className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Editar variante ${row.sku}`}
                            onClick={() => startEdit(row)}
                            className="p-1.5 text-obsidian-secondary hover:text-obsidian-turquoise transition-colors cursor-pointer"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </button>
                        )
                      ) : (
                        <span className="text-obsidian-muted">Solo lectura</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
