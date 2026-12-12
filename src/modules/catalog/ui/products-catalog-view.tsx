"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type {
  CatalogPlanUsageSummary,
  CatalogProductSummary,
} from "@/modules/catalog/catalog.service";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import type { ProductKind, ProductStatus } from "@/shared/db/schema";
import { Button, buttonClassName } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { cn } from "@/shared/lib/cn";

const STATUS_FILTERS: readonly { id: ProductStatus | "ALL"; label: string }[] = [
  { id: "ALL", label: "Todos" },
  { id: "ACTIVE", label: "Activos" },
  { id: "DRAFT", label: "Borradores" },
  { id: "ARCHIVED", label: "Archivados" },
];

const KIND_FILTERS: readonly { id: ProductKind | "ALL"; label: string }[] = [
  { id: "ALL", label: "Físicos y digitales" },
  { id: "PHYSICAL", label: "Físicos" },
  { id: "DIGITAL", label: "Digitales" },
];

const STATUS_DOT: Record<
  ProductStatus,
  { label: string; dotClass: string }
> = {
  ACTIVE: { label: "Activo", dotClass: "bg-obsidian-turquoise" },
  DRAFT: { label: "Borrador", dotClass: "bg-obsidian-amber" },
  ARCHIVED: { label: "Archivado", dotClass: "bg-obsidian-muted" },
};

export interface ProductsCatalogViewProps {
  storeSlug: string;
  canEdit: boolean;
  initialProducts: readonly CatalogProductSummary[];
  initialPlanUsage: CatalogPlanUsageSummary;
  categories: readonly CatalogCategoryItem[];
}

/**
 * `#031` Curated Product Catalogue Index:
 * - Naked architectural masthead + live SaaS Plan Quota meridian meter
 * - Editorial dash-index filter bar (`— Todos`, `Activos`, `Borradores`, `Archivados`)
 * - Frameless numbered rows with SplitConfirmDialog archive/delete protection (`CB-01`)
 */
export function ProductsCatalogView({
  storeSlug,
  canEdit,
  initialProducts,
  initialPlanUsage,
  categories,
}: ProductsCatalogViewProps) {
  const router = useRouter();
  const [products, setProducts] = useState<CatalogProductSummary[]>([
    ...initialProducts,
  ]);
  const [statusFilter, setStatusFilter] = useState<ProductStatus | "ALL">("ALL");
  const [kindFilter, setKindFilter] = useState<ProductKind | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [pendingRemoval, setPendingRemoval] =
    useState<CatalogProductSummary | null>(null);

  const handleSeedDemoCatalog = async () => {
    setSeedingDemo(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/catalog/demo-seed`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudieron cargar las piezas demo.");
        return;
      }

      const refreshRes = await fetch(`/api/stores/${storeSlug}/catalog/products`);
      if (refreshRes.ok) {
        const refreshed = await refreshRes.json();
        setProducts(refreshed.products);
      }

      toast.success(
        `${data.productsCreated} piezas y ${data.categoriesCreated} categorías cargadas al catálogo.`,
      );
      router.refresh();
    } catch {
      toast.error("Error de red al poblar el catálogo demo.");
    } finally {
      setSeedingDemo(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (kindFilter !== "ALL" && p.productKind !== kindFilter) return false;
      if (categoryFilter !== "ALL" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.leadSku.toLowerCase().includes(q) ||
        (p.brandName ?? "").toLowerCase().includes(q)
      );
    });
  }, [products, statusFilter, kindFilter, categoryFilter, query]);

  const usageRatio = initialPlanUsage.maxProducts
    ? Math.min(
        100,
        Math.round(
          (initialPlanUsage.usedProducts / initialPlanUsage.maxProducts) * 100,
        ),
      )
    : 0;

  const handleConfirmRemoval = async () => {
    if (!pendingRemoval) return;
    const target = pendingRemoval;
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/catalog/products/${target.id}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo procesar el producto.");
        return;
      }

      if (data.action === "ARCHIVED") {
        setProducts((prev) =>
          prev.map((item) =>
            item.id === target.id ? { ...item, status: "ARCHIVED" } : item,
          ),
        );
        toast.message(
          `"${target.title}" tiene pedidos históricos y pasó a estado Archivado.`,
        );
      } else {
        setProducts((prev) => prev.filter((item) => item.id !== target.id));
        toast.success(`Producto "${target.title}" eliminado del catálogo.`);
      }
      router.refresh();
    } catch {
      toast.error("Error de red al actualizar el catálogo.");
    }
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Asymmetrical Naked Header + Plan Entitlement Meridian */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <h1 className="text-3xl sm:text-[42px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke">
            Piezas y{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              catálogo curado
            </span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-obsidian-secondary">
            Administra inventario físico y entregables digitales con precios enteros en moneda nativa, jerarquías de categoría y SKUs únicos.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4">
          <div className="w-full max-w-xs">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-obsidian-muted">
                Cupo Plan {initialPlanUsage.planTier}
              </span>
              <span className="font-mono-tech text-obsidian-smoke tabular-nums">
                {initialPlanUsage.usedProducts} /{" "}
                {initialPlanUsage.maxProducts ?? "∞"} piezas
              </span>
            </div>
            <div className="mt-2 h-[2px] w-full bg-obsidian-slate overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  initialPlanUsage.canCreateMore
                    ? "bg-obsidian-turquoise"
                    : "bg-obsidian-amber",
                )}
                style={{
                  width: initialPlanUsage.maxProducts
                    ? `${Math.max(usageRatio, 4)}%`
                    : "18%",
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canEdit && products.length < 5 ? (
              <Button
                variant="architectural"
                disabled={seedingDemo}
                onClick={() => void handleSeedDemoCatalog()}
              >
                <span>
                  {seedingDemo ? "Cargando 20 piezas..." : "Poblar 20 piezas demo"}
                </span>
              </Button>
            ) : null}

            {canEdit ? (
              initialPlanUsage.canCreateMore ? (
                <Link
                  href={`/stores/${storeSlug}/products/new`}
                  className={buttonClassName({ variant: "turquoise" })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Nueva pieza</span>
                </Link>
              ) : (
                <Button
                  variant="amber-line"
                  onClick={() =>
                    toast.info(
                      `Alcanzaste el límite de ${initialPlanUsage.maxProducts} piezas en plan ${initialPlanUsage.planTier}. La ampliación de plan llega en Épica 008.`,
                    )
                  }
                >
                  <span>Límite del plan alcanzado</span>
                </Button>
              )
            ) : null}
          </div>
        </div>
      </div>

      {/* Editorial Dash Index Filters + Hairline Search */}
      <div className="flex flex-col gap-5 border-t border-b border-[var(--hairline-subtle)] py-5">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div
            role="tablist"
            aria-label="Filtrar catálogo por estado"
            className="flex flex-wrap items-center gap-6"
          >
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(item.id)}
                  className={cn(
                    "inline-flex items-center gap-2 text-xs transition-colors cursor-pointer",
                    active
                      ? "text-obsidian-smoke font-medium"
                      : "text-obsidian-muted hover:text-obsidian-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-[1.5px] transition-all duration-200",
                      active
                        ? "w-4 bg-obsidian-turquoise"
                        : "w-2 bg-obsidian-mid",
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 border border-[var(--hairline-strong)] p-0.5">
              {KIND_FILTERS.map((k) => {
                const active = kindFilter === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKindFilter(k.id)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                      active
                        ? "bg-obsidian-graphite text-obsidian-smoke font-medium"
                        : "text-obsidian-muted hover:text-obsidian-smoke",
                    )}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>

            {categories.length > 0 ? (
              <select
                aria-label="Filtrar por categoría"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border-b border-obsidian-blue-gray bg-transparent py-1.5 pr-6 text-xs text-obsidian-smoke focus:border-obsidian-turquoise focus:outline-none cursor-pointer"
              >
                <option value="ALL" className="bg-obsidian-graphite text-obsidian-smoke">
                  Todas las categorías
                </option>
                {categories.map((cat) => (
                  <option
                    key={cat.id}
                    value={cat.id}
                    className="bg-obsidian-graphite text-obsidian-smoke"
                  >
                    {cat.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-obsidian-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar por título, SKU o marca"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, SKU o marca…"
            className="w-full border-0 border-b border-obsidian-blue-gray bg-transparent py-2 pl-6 text-xs text-obsidian-smoke placeholder:text-obsidian-muted focus:border-obsidian-turquoise focus:outline-none"
          />
        </div>
      </div>

      {/* Curated Frameless Ledger Rows */}
      {filtered.length === 0 ? (
        <EditorialEmptyState
          coordinate=".031"
          title="Catálogo listo para"
          editorialPhrase="tu primera pieza."
          description={
            products.length === 0
              ? "Abre el estudio editorial para cargar imágenes, definir variantes de hasta 3 ejes o adjuntar archivos digitales."
              : "Ningún producto coincide con los filtros activos en este momento."
          }
          actionLabel={
            canEdit && products.length === 0 ? "Crear primera pieza" : undefined
          }
          onAction={
            canEdit && products.length === 0
              ? () => router.push(`/stores/${storeSlug}/products/new`)
              : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline-strong)] font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                <th className="py-3.5 pr-4 font-normal">N.º</th>
                <th className="py-3.5 pr-4 font-normal">Pieza</th>
                <th className="py-3.5 pr-4 font-normal">SKU · Variantes</th>
                <th className="py-3.5 pr-4 font-normal">Categoría</th>
                <th className="py-3.5 pr-4 font-normal">Precio base</th>
                <th className="py-3.5 pr-4 font-normal">Stock</th>
                <th className="py-3.5 pr-4 font-normal">Estado</th>
                <th className="py-3.5 text-right font-normal">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-subtle)]">
              {filtered.map((item, idx) => {
                const st = STATUS_DOT[item.status];
                return (
                  <tr
                    key={item.id}
                    className="group transition-colors hover:bg-obsidian-graphite/40"
                  >
                    <td className="py-4 pr-4 font-mono-tech text-obsidian-amber tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </td>

                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3.5">
                        {item.leadImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.leadImageUrl}
                            alt={item.title}
                            className="size-11 shrink-0 object-cover border border-[var(--hairline-subtle)] bg-obsidian-deep"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="flex size-11 shrink-0 items-center justify-center border border-[var(--hairline-subtle)] bg-obsidian-surface font-mono-tech text-[10px] text-obsidian-muted"
                          >
                            {item.productKind === "DIGITAL" ? "DIG" : "FIS"}
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/stores/${storeSlug}/products/${item.id}`}
                            className="text-sm font-medium text-obsidian-smoke hover:text-obsidian-turquoise transition-colors"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-obsidian-muted truncate">
                            {item.brandName ? `${item.brandName} · ` : ""}
                            {item.productKind === "DIGITAL"
                              ? "Entregable digital"
                              : "Bien físico"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 pr-4">
                      <span className="font-mono-tech text-obsidian-smoke">
                        {item.leadSku}
                      </span>
                      <p className="mt-0.5 text-[11px] text-obsidian-muted tabular-nums">
                        {item.variantCount}{" "}
                        {item.variantCount === 1 ? "variante" : "variantes"}
                      </p>
                    </td>

                    <td className="py-4 pr-4 text-obsidian-secondary">
                      {item.categoryName ?? "Sin categoría"}
                    </td>

                    <td className="py-4 pr-4 font-mono-tech text-obsidian-smoke tabular-nums">
                      {item.formattedMinPrice}
                    </td>

                    <td className="py-4 pr-4 font-mono-tech tabular-nums">
                      {item.trackInventory ? (
                        <span
                          className={
                            item.totalStockOnHand <= 0
                              ? "text-obsidian-amber"
                              : "text-obsidian-secondary"
                          }
                        >
                          {item.totalStockOnHand} uds.
                        </span>
                      ) : (
                        <span className="text-obsidian-muted">Ilimitado</span>
                      )}
                    </td>

                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center gap-2 text-obsidian-secondary">
                        <span
                          className={cn("size-1.5 rounded-full", st.dotClass)}
                          aria-hidden="true"
                        />
                        {st.label}
                      </span>
                    </td>

                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          href={`/stores/${storeSlug}/products/${item.id}`}
                          className="inline-flex items-center gap-1 text-obsidian-turquoise hover:underline"
                        >
                          <span>Editar</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                        {canEdit ? (
                          <button
                            type="button"
                            aria-label={`Eliminar o archivar ${item.title}`}
                            onClick={() => setPendingRemoval(item)}
                            className="p-1.5 text-obsidian-muted hover:text-obsidian-amber transition-colors cursor-pointer"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <SplitConfirmDialog
        open={Boolean(pendingRemoval)}
        onClose={() => setPendingRemoval(null)}
        onConfirm={() => void handleConfirmRemoval()}
        title={
          pendingRemoval?.hasHistoricalOrders
            ? "Archivar pieza con historial"
            : "Eliminar pieza del catálogo"
        }
        entityLabel={pendingRemoval?.title ?? ""}
        consequence={
          pendingRemoval?.hasHistoricalOrders
            ? "Este producto ya registra pedidos históricos: el sistema conservará su ficha intacta en estado ARCHIVED para no romper comprobantes."
            : "Se eliminarán la ficha, las variantes y los movimientos de Kardex asociados en esta tienda de forma permanente."
        }
        confirmationPhrase={
          pendingRemoval?.hasHistoricalOrders ? "ARCHIVAR" : "ELIMINAR"
        }
        confirmButtonLabel={
          pendingRemoval?.hasHistoricalOrders
            ? "Confirmar archivado"
            : "Confirmar eliminación"
        }
      />
    </div>
  );
}
