"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Folder,
  Layers,
  LayoutGrid,
  List,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  CatalogPlanUsageSummary,
  CatalogProductSummary,
} from "@/modules/catalog/catalog.service";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import type { ProductKind, ProductStatus } from "@/shared/db/schema";
import { Button, buttonClassName } from "@/shared/ui/button";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

type SortOption = "newest" | "price_asc" | "price_desc" | "stock_desc";

const PAGE_SIZE = 8;

const CATEGORY_BADGE_TONES = [
  "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
  "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
  "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]",
  "bg-[#EEF0FA] text-[#4C56A6]",
] as const;

function getCategoryBadgeTone(name: string | null): string {
  if (!name) return "bg-[var(--bg-subtle)] text-[var(--text-secondary)]";
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % CATEGORY_BADGE_TONES.length;
  }
  return CATEGORY_BADGE_TONES[Math.abs(hash) % CATEGORY_BADGE_TONES.length];
}

function formatApproxCatalogValue(products: readonly CatalogProductSummary[]): string {
  const firstFormatted = products.find((p) => p.formattedMinPrice)?.formattedMinPrice ?? "$0";
  const prefixMatch = firstFormatted.match(/^[^\d-]+/);
  const symbol = prefixMatch ? prefixMatch[0] : "$";

  const totalMajor = products.reduce((acc, p) => {
    const qty = p.trackInventory ? Math.max(p.totalStockOnHand, 0) : 1;
    return acc + (p.minPriceMinor / 100) * qty;
  }, 0);

  return `${symbol}${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(totalMajor)}`;
}

export interface ProductsCatalogViewProps {
  storeSlug: string;
  canEdit: boolean;
  initialProducts: readonly CatalogProductSummary[];
  initialPlanUsage: CatalogPlanUsageSummary;
  categories: readonly CatalogCategoryItem[];
}

/**
 * `#031` Modern Enterprise Split Product Catalogue:
 * - `#161A1C` Dark Carbon header + white pill `+ Nueva pieza` CTA
 * - 4 overlapping white KPI cards (Total, En Stock, Categorías, Valor de Catálogo)
 * - 2-column workspace: left `248px` Categories filter card + right toolbar, bordered table/grid & circular pagination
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
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] =
    useState<CatalogProductSummary | null>(null);

  const handleToggleStatus = async (item: CatalogProductSummary) => {
    if (!canEdit || togglingId === item.id) return;
    const nextStatus: ProductStatus =
      item.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    setTogglingId(item.id);
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/catalog/products/${item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo cambiar el estado.");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p)),
      );
      toast.success(
        nextStatus === "ACTIVE"
          ? `"${item.title}" publicado en catálogo.`
          : `"${item.title}" movido a borrador.`,
      );
      router.refresh();
    } catch {
      toast.error("Error de red al cambiar el estado del producto.");
    } finally {
      setTogglingId(null);
    }
  };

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
    const list = products.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (kindFilter !== "ALL" && p.productKind !== kindFilter) return false;
      if (categoryFilter !== "ALL" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.leadSku.toLowerCase().includes(q) ||
        (p.brandName ?? "").toLowerCase().includes(q) ||
        (p.categoryName ?? "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.minPriceMinor - b.minPriceMinor;
      if (sortBy === "price_desc") return b.minPriceMinor - a.minPriceMinor;
      if (sortBy === "stock_desc") return b.totalStockOnHand - a.totalStockOnHand;
      return (
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  }, [products, statusFilter, kindFilter, categoryFilter, sortBy, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const inStockCount = useMemo(
    () =>
      products.filter((p) => !p.trackInventory || p.totalStockOnHand > 0).length,
    [products],
  );
  const outOfStockCount = useMemo(
    () =>
      products.filter((p) => p.trackInventory && p.totalStockOnHand <= 0).length,
    [products],
  );
  const activeCount = useMemo(
    () => products.filter((p) => p.status === "ACTIVE").length,
    [products],
  );
  const rootCategoriesCount = useMemo(
    () => categories.filter((c) => c.parentId === null).length,
    [categories],
  );
  const catalogValueDisplay = useMemo(
    () => formatApproxCatalogValue(products),
    [products],
  );

  const usageRatio = initialPlanUsage.maxProducts
    ? Math.min(
        100,
        Math.round(
          (initialPlanUsage.usedProducts / initialPlanUsage.maxProducts) * 100,
        ),
      )
    : 18;

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    const allSelected =
      paginated.length > 0 && paginated.every((p) => selectedIds.has(p.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginated.map((p) => p.id)));
    }
  };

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

  const startIndex = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, filtered.length);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Productos · Catálogo
            </span>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Gestiona tus Productos
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-xl">
              Añade, edita y organiza las piezas físicas, entregables digitales, categorías e inventario de tu tienda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canEdit && products.length < 5 ? (
              <Button
                variant="dark-pill"
                disabled={seedingDemo}
                onClick={() => void handleSeedDemoCatalog()}
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>
                  {seedingDemo ? "Cargando 20 piezas..." : "Poblar 20 piezas demo"}
                </span>
              </Button>
            ) : null}

            {canEdit ? (
              initialPlanUsage.canCreateMore ? (
                <Link
                  href={`/stores/${storeSlug}/products/new`}
                  className={buttonClassName({ variant: "white-pill" })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Nueva pieza</span>
                </Link>
              ) : (
                <Button
                  variant="dark-pill"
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
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Total Productos"
            value={String(products.length)}
            deltaText={`${initialPlanUsage.usedProducts} / ${initialPlanUsage.maxProducts ?? "∞"} piezas`}
            trend="positive"
            icon={<Package className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[10, 12, 11, 15, 18, Math.max(products.length, 20)]}
          />
          <SplitKpiCard
            label="En Stock"
            value={String(inStockCount)}
            deltaText={
              outOfStockCount > 0
                ? `${outOfStockCount} agotados en catálogo`
                : "100% con disponibilidad"
            }
            trend={outOfStockCount > 0 ? "negative" : "positive"}
            icon={<ShoppingCart className="size-5 stroke-[1.75]" />}
            iconTone="coral"
            sparkline={
              outOfStockCount > 0
                ? [22, 20, 19, 17, 18, 15]
                : [12, 14, 15, 17, 19, 21]
            }
          />
          <SplitKpiCard
            label="Categorías"
            value={String(categories.length)}
            deltaText={`${rootCategoriesCount} principales`}
            trend="positive"
            icon={<Tag className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[4, 4, 5, 5, 6, Math.max(categories.length, 6)]}
          />
          <SplitKpiCard
            label="Valor de Inventario"
            value={catalogValueDisplay}
            deltaText={`${activeCount} publicados`}
            trend="positive"
            icon={<Eye className="size-5 stroke-[1.75]" />}
            iconTone="peach"
            sparkline={[14, 18, 16, 22, 25, 31]}
          />
        </>
      }
    >
      {/* 2-Column Split Workspace matching Reference Image 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
        {/* Left Column: Categories Sidebar Card */}
        <aside className="split-card p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
              <LayoutGrid className="size-4 text-[var(--text-secondary)]" aria-hidden="true" />
              <span>Categorías</span>
            </div>
            <Link
              href={`/stores/${storeSlug}/categories`}
              className="text-[11px] font-semibold text-[var(--accent-teal-text)] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Ver todas</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <div
            role="listbox"
            aria-label="Filtrar catálogo por categoría"
            className="flex flex-col gap-1"
          >
            <button
              type="button"
              role="option"
              aria-selected={categoryFilter === "ALL"}
              onClick={() => {
                setCategoryFilter("ALL");
                setPage(1);
              }}
              className={cn(
                "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer",
                categoryFilter === "ALL"
                  ? "bg-[var(--accent-teal)] text-white font-semibold shadow-xs"
                  : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <LayoutGrid className="size-4 shrink-0 opacity-85" aria-hidden="true" />
                <span className="truncate">Todas las categorías</span>
              </span>
              <span
                className={cn(
                  "text-[12px] font-semibold tabular-nums",
                  categoryFilter === "ALL"
                    ? "text-white"
                    : "text-[var(--text-secondary)]",
                )}
              >
                {products.length}
              </span>
            </button>

            {categories.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setCategoryFilter(cat.id);
                    setPage(1);
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--accent-teal)] text-white font-semibold"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Folder
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-white" : "text-[var(--text-muted)]",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span
                    className={cn(
                      "text-[12px] font-semibold tabular-nums",
                      active
                        ? "text-white"
                        : "text-[var(--accent-teal-text)]",
                    )}
                  >
                    {cat.productCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Plan Quota & Inventory Shortcut Card */}
          <div className="mt-2 rounded-xl border border-[var(--border-color)] bg-[var(--accent-teal-soft)]/55 p-4 flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-card)] text-[var(--accent-teal)] border border-[var(--border-color)]">
                <Tag className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-[var(--text-primary)] leading-snug">
                  Cupo Plan {initialPlanUsage.planTier}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                  {initialPlanUsage.usedProducts} de{" "}
                  {initialPlanUsage.maxProducts ?? "∞"} piezas en uso
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-teal)] transition-all duration-300"
                style={{ width: `${Math.max(usageRatio, 6)}%` }}
              />
            </div>

            <Link
              href={`/stores/${storeSlug}/inventory`}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--bg-header)] text-[11px] font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <span>Control de inventario</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>
        </aside>

        {/* Right Column: Search/Filter Toolbar + Product Table / Grid */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* Rounded Filter & Sort Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Buscar por título, SKU o marca"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar productos por nombre, SKU o categoría…"
                className="h-10 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar catálogo por estado"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ProductStatus | "ALL");
                setPage(1);
              }}
              className="h-10 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-4 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Publicados</option>
              <option value="DRAFT">Borradores</option>
              <option value="ARCHIVED">Archivados</option>
            </select>

            <select
              aria-label="Filtrar por tipo de producto"
              value={kindFilter}
              onChange={(e) => {
                setKindFilter(e.target.value as ProductKind | "ALL");
                setPage(1);
              }}
              className="h-10 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-4 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Físicos y digitales</option>
              <option value="PHYSICAL">Físicos</option>
              <option value="DIGITAL">Digitales</option>
            </select>

            <select
              aria-label="Ordenar productos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-4 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none cursor-pointer"
            >
              <option value="newest">Orden: Recientes</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
              <option value="stock_desc">Mayor stock</option>
            </select>

            {/* View Toggle (List vs Grid) */}
            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-1">
              <button
                type="button"
                aria-label="Vista en tabla"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-[var(--bg-header)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <List className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Vista en cuadrícula"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-[var(--bg-header)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Empty State or Product Data Surface */}
          {filtered.length === 0 ? (
            <div className="split-card p-12 flex flex-col items-center justify-center text-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                <Package className="size-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
                  {products.length === 0
                    ? "Tu catálogo está listo para la primera pieza"
                    : "No hay productos que coincidan con estos filtros"}
                </h2>
                <p className="mt-1 max-w-md text-[13px] text-[var(--text-secondary)]">
                  {products.length === 0
                    ? "Crea tu primer producto físico o digital con variantes, galería e inventario en Kardex."
                    : "Ajusta la búsqueda, cambia la categoría seleccionada o limpia los filtros."}
                </p>
              </div>
              {canEdit && products.length === 0 ? (
                <Link
                  href={`/stores/${storeSlug}/products/new`}
                  className={buttonClassName({ variant: "teal" })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Crear primera pieza</span>
                </Link>
              ) : (
                <Button
                  variant="teal-soft"
                  onClick={() => {
                    setCategoryFilter("ALL");
                    setStatusFilter("ALL");
                    setKindFilter("ALL");
                    setQuery("");
                  }}
                >
                  Restablecer filtros
                </Button>
              )}
            </div>
          ) : viewMode === "table" ? (
            <div className="split-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                      <th className="py-3.5 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          aria-label="Seleccionar todos los productos visibles"
                          checked={
                            paginated.length > 0 &&
                            paginated.every((p) => selectedIds.has(p.id))
                          }
                          onChange={toggleAllVisible}
                          className="size-4 rounded border-[var(--border-strong)] accent-[var(--accent-teal)] cursor-pointer"
                        />
                      </th>
                      <th className="py-3.5 px-3">Producto</th>
                      <th className="py-3.5 px-3">Categoría</th>
                      <th className="py-3.5 px-3">Precio</th>
                      <th className="py-3.5 px-3">Stock</th>
                      <th className="py-3.5 px-3">Estado</th>
                      <th className="py-3.5 pl-3 pr-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                    {paginated.map((item) => {
                      const isPublished = item.status === "ACTIVE";
                      const isOut =
                        item.trackInventory && item.totalStockOnHand <= 0;
                      const isLow =
                        item.trackInventory &&
                        item.totalStockOnHand > 0 &&
                        item.totalStockOnHand <= 10;

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[var(--bg-subtle)]/65"
                        >
                          <td className="py-3.5 pl-4 pr-2">
                            <input
                              type="checkbox"
                              aria-label={`Seleccionar ${item.title}`}
                              checked={selectedIds.has(item.id)}
                              onChange={() => toggleRowSelection(item.id)}
                              className="size-4 rounded border-[var(--border-strong)] accent-[var(--accent-teal)] cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3.5">
                              {item.leadImageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.leadImageUrl}
                                  alt={item.title}
                                  className="size-11 shrink-0 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] object-cover"
                                />
                              ) : (
                                <div
                                  aria-hidden="true"
                                  className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] font-mono-tech text-[10px] font-semibold text-[var(--text-secondary)]"
                                >
                                  {item.productKind === "DIGITAL" ? "DIG" : "FIS"}
                                </div>
                              )}
                              <div className="min-w-0">
                                <Link
                                  href={`/stores/${storeSlug}/products/${item.id}`}
                                  className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal)] transition-colors block truncate max-w-[240px]"
                                >
                                  {item.title}
                                </Link>
                                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] font-mono-tech truncate">
                                  SKU: {item.leadSku} · {item.variantCount}{" "}
                                  {item.variantCount === 1 ? "var." : "vars."}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap",
                                getCategoryBadgeTone(item.categoryName),
                              )}
                            >
                              {item.categoryName ?? "Sin categoría"}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                            {item.formattedMinPrice}
                          </td>

                          <td className="py-3.5 px-3 font-bold tabular-nums whitespace-nowrap">
                            {item.trackInventory ? (
                              <span
                                className={cn(
                                  isOut
                                    ? "text-[var(--accent-coral-text)]"
                                    : isLow
                                      ? "text-[var(--accent-peach-text)]"
                                      : "text-[var(--accent-teal-text)]",
                                )}
                              >
                                {item.totalStockOnHand}
                              </span>
                            ) : (
                              <span className="text-[var(--text-secondary)] font-medium">
                                Digital ∞
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isPublished}
                              aria-label={`Cambiar estado de publicación de ${item.title}`}
                              disabled={!canEdit || togglingId === item.id}
                              onClick={() => void handleToggleStatus(item)}
                              className="inline-flex items-center gap-2 cursor-pointer disabled:cursor-default disabled:opacity-70"
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                                  isPublished && !isOut
                                    ? "bg-[var(--accent-teal)]"
                                    : "bg-[var(--border-strong)]",
                                )}
                              >
                                <span
                                  className={cn(
                                    "inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform",
                                    isPublished && !isOut
                                      ? "translate-x-[18px]"
                                      : "translate-x-[3px]",
                                  )}
                                />
                              </span>
                              <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                                {isOut
                                  ? "Agotado"
                                  : item.status === "ACTIVE"
                                    ? "Publicado"
                                    : item.status === "DRAFT"
                                      ? "Borrador"
                                      : "Archivado"}
                              </span>
                            </button>
                          </td>

                          <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/stores/${storeSlug}/products/${item.id}`}
                                aria-label={`Editar ${item.title}`}
                                title="Editar pieza"
                                className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                              </Link>
                              <Link
                                href={`/stores/${storeSlug}/variants`}
                                aria-label={`Ver variantes de ${item.title}`}
                                title="Matriz de variantes"
                                className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors"
                              >
                                <Layers className="size-3.5" aria-hidden="true" />
                              </Link>
                              {canEdit ? (
                                <button
                                  type="button"
                                  aria-label={`Eliminar o archivar ${item.title}`}
                                  title="Eliminar o archivar"
                                  onClick={() => setPendingRemoval(item)}
                                  className="flex size-8 items-center justify-center rounded-lg border border-[var(--accent-coral-soft)] bg-[var(--accent-coral-soft)]/70 text-[var(--accent-coral-text)] hover:bg-[var(--accent-coral-soft)] transition-colors cursor-pointer"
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

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] px-5 py-3.5">
                <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                  Mostrando{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {startIndex}–{endIndex}
                  </span>{" "}
                  de{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {filtered.length}
                  </span>{" "}
                  productos
                </p>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Página anterior"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex size-8 items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        aria-current={num === currentPage ? "page" : undefined}
                        className={cn(
                          "flex size-8 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums transition-colors cursor-pointer",
                          num === currentPage
                            ? "bg-[var(--accent-teal)] text-white"
                            : "border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        {num}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    aria-label="Página siguiente"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex size-8 items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Clean Enterprise Grid View */
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {paginated.map((item) => (
                  <article
                    key={item.id}
                    className="split-card overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-44 w-full bg-[var(--bg-subtle)] border-b border-[var(--border-color)] overflow-hidden">
                        {item.leadImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.leadImageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono-tech text-xs text-[var(--text-muted)]">
                            {item.productKind}
                          </div>
                        )}
                        <span
                          className={cn(
                            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold",
                            getCategoryBadgeTone(item.categoryName),
                          )}
                        >
                          {item.categoryName ?? "General"}
                        </span>
                      </div>
                      <div className="p-4">
                        <Link
                          href={`/stores/${storeSlug}/products/${item.id}`}
                          className="text-[14px] font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)] line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-[11px] font-mono-tech text-[var(--text-secondary)]">
                          SKU: {item.leadSku}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-color)] px-4 py-3">
                      <div>
                        <p className="text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                          {item.formattedMinPrice}
                        </p>
                        <p className="text-[11px] text-[var(--accent-teal-text)] font-medium tabular-nums">
                          {item.trackInventory
                            ? `${item.totalStockOnHand} uds.`
                            : "Digital ∞"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/stores/${storeSlug}/products/${item.id}`}
                          aria-label={`Editar ${item.title}`}
                          className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--accent-teal)]"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </Link>
                        {canEdit ? (
                          <button
                            type="button"
                            aria-label={`Eliminar o archivar ${item.title}`}
                            onClick={() => setPendingRemoval(item)}
                            className="flex size-8 items-center justify-center rounded-lg border border-[var(--accent-coral-soft)] bg-[var(--accent-coral-soft)]/70 text-[var(--accent-coral-text)] cursor-pointer"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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
    </SplitPageFrame>
  );
}
