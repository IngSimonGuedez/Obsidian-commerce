"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface VariantMatrixRow {
  id: string;
  material: string;
  swatchHex: string;
  edition: string;
  sku: string;
  price: number;
  stock: number;
}

const INITIAL_MATRIX: VariantMatrixRow[] = [
  {
    id: "v1",
    material: "Obsidiana Mate",
    swatchHex: "#1E2229",
    edition: "S · Compacto",
    sku: "OBS-AKR-SM",
    price: 380,
    stock: 18,
  },
  {
    id: "v2",
    material: "Aluminio Cepillado",
    swatchHex: "#7A8491",
    edition: "M · Estudio",
    sku: "OBS-AKR-MD",
    price: 420,
    stock: 4,
  },
  {
    id: "v3",
    material: "Bronce Crudo",
    swatchHex: "#C29263",
    edition: "L · Galería",
    sku: "OBS-AKR-LG",
    price: 540,
    stock: 9,
  },
];

const EDITIONS = ["S · Compacto", "M · Estudio", "L · Galería", "XL · Monolito"] as const;

/**
 * Architectural Product Variant & Stock Matrix (`#036` / `#037`).
 * Replaces nested form boxes with tactile 44px mineral tiles and inline precision counters.
 */
export function VariantMatrixEditor() {
  const [rows, setRows] = useState<VariantMatrixRow[]>(INITIAL_MATRIX);
  const [selectedEdition, setSelectedEdition] = useState<string>("M · Estudio");

  const adjustStock = (id: string, delta: number) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, stock: Math.max(0, row.stock + delta) } : row,
      ),
    );
  };

  const totalUnits = rows.reduce((sum, r) => sum + r.stock, 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Edition Selector Strip + Live Inventory Total */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
        <div className="flex flex-col gap-2">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
            Filtro de Edición / Formato
          </span>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Selector de formato">
            {EDITIONS.map((ed) => {
              const active = ed === selectedEdition;
              return (
                <button
                  key={ed}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedEdition(ed)}
                  className={cn(
                    "min-h-11 px-4 text-xs tracking-wide border transition-colors cursor-pointer",
                    active
                      ? "border-obsidian-turquoise bg-obsidian-graphite text-obsidian-smoke"
                      : "border-obsidian-blue-gray/60 bg-transparent text-obsidian-muted hover:text-obsidian-smoke",
                  )}
                >
                  {ed}
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-right">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
            Existencia combinada
          </span>
          <p
            data-testid="variant-total-stock"
            className="text-2xl font-light text-obsidian-smoke tabular-nums"
          >
            {totalUnits} <span className="text-xs text-obsidian-muted">unidades</span>
          </p>
        </div>
      </div>

      {/* Frameless Spec Rows */}
      <div className="divide-y divide-[var(--hairline-subtle)]">
        {rows.map((row) => {
          const isLowStock = row.stock <= 5;
          return (
            <div
              key={row.id}
              className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 py-4"
            >
              <div className="md:col-span-4 flex items-center gap-3.5">
                <span
                  style={{ backgroundColor: row.swatchHex }}
                  className="size-6 shrink-0 border border-white/20"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm text-obsidian-smoke">{row.material}</p>
                  <p className="text-xs text-obsidian-muted">{row.edition}</p>
                </div>
              </div>

              <div className="md:col-span-3 font-mono-tech text-xs text-obsidian-secondary tabular-nums">
                {row.sku}
              </div>

              <div className="md:col-span-2 font-mono-tech text-sm text-obsidian-smoke tabular-nums">
                ${row.price.toFixed(2)}
              </div>

              <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                {isLowStock && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-obsidian-amber">
                    <span className="size-1.5 rounded-full bg-obsidian-amber" aria-hidden="true" />
                    Bajo
                  </span>
                )}

                <div className="inline-flex items-center border border-obsidian-blue-gray bg-obsidian-bg">
                  <button
                    type="button"
                    aria-label={`Reducir stock de ${row.material}`}
                    onClick={() => adjustStock(row.id, -1)}
                    className="flex size-10 items-center justify-center text-obsidian-secondary hover:bg-obsidian-graphite hover:text-obsidian-smoke cursor-pointer"
                  >
                    <Minus className="size-3.5" aria-hidden="true" />
                  </button>
                  <span
                    data-testid={`stock-count-${row.id}`}
                    className="min-w-12 text-center font-mono-tech text-xs text-obsidian-smoke tabular-nums"
                  >
                    {row.stock}
                  </span>
                  <button
                    type="button"
                    aria-label={`Aumentar stock de ${row.material}`}
                    onClick={() => adjustStock(row.id, 1)}
                    className="flex size-10 items-center justify-center text-obsidian-secondary hover:bg-obsidian-graphite hover:text-obsidian-smoke cursor-pointer"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
