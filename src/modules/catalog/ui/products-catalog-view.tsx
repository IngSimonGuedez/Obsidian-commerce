"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Folder,
  Layers,
  LayoutGrid,
  List,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  CatalogPlanUsageSummary,
  CatalogProductSummary,
} from "@/modules/catalog/catalog.service";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import type { ProductKind, ProductStatus } from "@/shared/db/schema";
import { ArchitecturalDrawer } from "@/shared/ui/architectural-drawer";
import { Button, buttonClassName } from "@/shared/ui/button";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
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
 * `#031` Art-Directed Visual Merchandising Catalogue:
 * - Distinct silhouette from Dashboard (NO duplicate 4 KPI boxes!):
 *   Overlaps a **4-Piece Curated Visual Vitrina Spotlight** + integrated Plan/Valuation Telemetry in the dark hero.
 * - Larger `52x52` studio photography, visual Stock Health Gauge Bars, live `PATCH` publish switch,
 *   and an instant **Quick-View Drawer** (`Vista rápida`) to inspect pieces without leaving the list.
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
  const [quickViewProduct, setQuickViewProduct] =
    useState<CatalogProductSummary | null>(null);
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

  const spotlightPieces = useMemo(
    () => products.filter((p) => p.leadImageUrl).slice(0, 4),
    [products],
  );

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
  const activeCount = useMemo(
    () => products.filter((p) => p.status === "ACTIVE").length,
    [products],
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
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-2">
              <h1 className="text-[30px] sm:text-[38px] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                Catálogo y{" "}
                <span className="font-editorial italic font-normal text-[#67D5EE]">
                  vitrina comercial
                </span>
              </h1>
              <p className="text-[13.5px] text-[#98A2A6] max-w-xl">
                Curaduría de piezas físicas y entregables digitales con control en vivo de publicación, SKUs y valoración de existencias.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {canEdit && products.length < 5 ? (
                <Button
                  variant="dark-pill"
                  disabled={seedingDemo}
                  onClick={() => void handleSeedDemoCatalog()}
                >
                  <Sparkles className="size-3.5 text-[#67D5EE]" aria-hidden="true" />
                  <span>
                    {seedingDemo ? "Cargando 20 piezas..." : "Poblar 20 piezas demo"}
                  </span>
                </Button>
              ) : null}

              <Link
                href={`/s/${storeSlug}/catalog`}
                target="_blank"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-4 text-[12px] font-semibold text-[#DCE2E5] hover:text-white transition-colors"
              >
                <span>Ver en escaparate</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>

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

          {/* Integrated Dark Architectural Telemetry Strip (Replaces generic 4 white KPI boxes!) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-white/[0.08] pt-5">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Valor en Inventario
              </p>
              <p className="mt-1 text-[22px] sm:text-[26px] font-bold tracking-[-0.03em] text-white tabular-nums">
                {catalogValueDisplay}
              </p>
            </div>

            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Piezas Publicadas
              </p>
              <p className="mt-1 text-[22px] sm:text-[26px] font-bold tracking-[-0.03em] text-white tabular-nums">
                {activeCount}{" "}
                <span className="text-[13px] font-medium text-[#67D5EE]">
                  / {products.length}
                </span>
              </p>
            </div>

            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Disponibilidad
              </p>
              <p className="mt-1 text-[22px] sm:text-[26px] font-bold tracking-[-0.03em] text-white tabular-nums">
                {inStockCount}{" "}
                <span className="text-[13px] font-normal text-[#98A2A6]">
                  con stock
                </span>
              </p>
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                  Cupo {initialPlanUsage.planTier}
                </span>
                <span className="font-mono-tech text-[12px] font-bold text-white tabular-nums">
                  {initialPlanUsage.usedProducts} /{" "}
                  {initialPlanUsage.maxProducts ?? "∞"} piezas
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/[0.1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#22B8D8] transition-all duration-300"
                  style={{ width: `${Math.max(usageRatio, 6)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      }
      overlapContent={
        spotlightPieces.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {spotlightPieces.map((piece) => (
              <div
                key={`spot-${piece.id}`}
                className="split-card-floating group overflow-hidden flex items-center gap-3.5 p-3 hover:border-[var(--accent-teal)] transition-colors"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={piece.leadImageUrl!}
                  alt={piece.title}
                  className="size-16 shrink-0 rounded-xl object-cover bg-[var(--bg-subtle)] transition-transform duration-300 group-hover:scale-105"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--accent-teal-text)]">
                    {piece.categoryName ?? "Destacado"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(piece)}
                    className="block w-full text-left text-[13px] font-bold text-[var(--text-primary)] truncate hover:text-[var(--accent-teal)] cursor-pointer"
                  >
                    {piece.title}
                  </button>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                      {piece.formattedMinPrice}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                      {piece.totalStockOnHand} uds.
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : undefined
      }
    >
      {/* 2-Column Merchandising Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
        {/* Left Column: Atelier Categories Rail */}
        <aside className="split-card p-4 flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between px-1">
            <span className="text-[14px] font-bold text-[var(--text-primary)]">
              Colecciones
            </span>
            <Link
              href={`/stores/${storeSlug}/categories`}
              className="text-[11px] font-semibold text-[var(--accent-teal-text)] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Editar árbol</span>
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
                  ? "bg-[var(--bg-header)] text-white font-semibold"
                  : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <LayoutGrid className="size-4 shrink-0 opacity-85" aria-hidden="true" />
                <span className="truncate">Todo el catálogo</span>
              </span>
              <span
                className={cn(
                  "text-[12px] font-semibold tabular-nums",
                  categoryFilter === "ALL"
                    ? "text-[#67D5EE]"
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
                      active ? "text-white" : "text-[var(--accent-teal-text)]",
                    )}
                  >
                    {cat.productCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[var(--border-color)] pt-3 flex flex-col gap-1.5">
            <Link
              href={`/stores/${storeSlug}/variants`}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-[12px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <span>Matriz rápida de SKUs</span>
              <Layers className="size-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={`/stores/${storeSlug}/inventory`}
              className="flex items-center justify-between rounded-xl bg-[var(--accent-teal-soft)] px-3 py-2 text-[12px] font-bold text-[var(--accent-teal-text)] hover:opacity-90"
            >
              <span>Kardex e inventario</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>

        {/* Right Column: Search/Filter Toolbar + Merchandising Surface */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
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
                placeholder="Buscar pieza por título, SKU, marca o colección…"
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
              <option value="newest">Recientes</option>
              <option value="price_asc">Menor precio</option>
              <option value="price_desc">Mayor precio</option>
              <option value="stock_desc">Mayor stock</option>
            </select>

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

          {filtered.length === 0 ? (
            <div className="split-card p-12 flex flex-col items-center justify-center text-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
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
                    : "Ajusta la búsqueda, cambia la colección seleccionada o limpia los filtros."}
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
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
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
                      <th className="py-3.5 px-3">Pieza</th>
                      <th className="py-3.5 px-3">Colección</th>
                      <th className="py-3.5 px-3">Precio</th>
                      <th className="py-3.5 px-3">Salud de Stock</th>
                      <th className="py-3.5 px-3">Visibilidad</th>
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
                      const stockFillPct = item.trackInventory
                        ? Math.min(100, Math.round((item.totalStockOnHand / 40) * 100))
                        : 100;

                      return (
                        <tr
                          key={item.id}
                          className="group transition-colors hover:bg-[var(--bg-subtle)]/75"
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
                                  onClick={() => setQuickViewProduct(item)}
                                  className="size-[52px] shrink-0 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] object-cover cursor-pointer transition-transform duration-200 group-hover:scale-[1.04]"
                                />
                              ) : (
                                <div
                                  aria-hidden="true"
                                  className="flex size-[52px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] font-mono-tech text-[10px] font-semibold text-[var(--text-secondary)]"
                                >
                                  {item.productKind === "DIGITAL" ? "DIG" : "FIS"}
                                </div>
                              )}
                              <div className="min-w-0">
                                <Link
                                  href={`/stores/${storeSlug}/products/${item.id}`}
                                  className="font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)] transition-colors block truncate max-w-[250px]"
                                >
                                  {item.title}
                                </Link>
                                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] font-mono-tech truncate">
                                  {item.leadSku} · {item.variantCount}{" "}
                                  {item.variantCount === 1 ? "variante" : "variantes"}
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

                          <td className="py-3.5 px-3 font-bold text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                            {item.formattedMinPrice}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {item.trackInventory ? (
                              <div className="flex flex-col gap-1.5 w-24">
                                <span
                                  className={cn(
                                    "text-[12.5px] font-bold tabular-nums",
                                    isOut
                                      ? "text-[var(--accent-coral-text)]"
                                      : isLow
                                        ? "text-[var(--accent-peach-text)]"
                                        : "text-[var(--accent-teal-text)]",
                                  )}
                                >
                                  {item.totalStockOnHand} uds.
                                </span>
                                <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full",
                                      isOut
                                        ? "bg-[var(--accent-coral)]"
                                        : isLow
                                          ? "bg-[#E5993C]"
                                          : "bg-[var(--accent-teal)]",
                                    )}
                                    style={{ width: `${Math.max(stockFillPct, isOut ? 100 : 12)}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-[12px] text-[var(--text-secondary)] font-medium">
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
                              <button
                                type="button"
                                aria-label={`Vista rápida de ${item.title}`}
                                title="Vista rápida"
                                onClick={() => setQuickViewProduct(item)}
                                className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                              >
                                <Eye className="size-3.5" aria-hidden="true" />
                              </button>
                              <Link
                                href={`/stores/${storeSlug}/products/${item.id}`}
                                aria-label={`Editar ${item.title}`}
                                title="Editar pieza"
                                className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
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
                  piezas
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
            /* Editorial Lookbook Grid Mode */
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {paginated.map((item) => (
                <article
                  key={item.id}
                  className="split-card group overflow-hidden flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors"
                >
                  <div>
                    <div
                      onClick={() => setQuickViewProduct(item)}
                      className="relative aspect-[4/3] w-full bg-[var(--bg-subtle)] border-b border-[var(--border-color)] overflow-hidden cursor-pointer"
                    >
                      {item.leadImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.leadImageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono-tech text-xs text-[var(--text-muted)]">
                          {item.productKind}
                        </div>
                      )}
                      <span
                        className={cn(
                          "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-xs",
                          getCategoryBadgeTone(item.categoryName),
                        )}
                      >
                        {item.categoryName ?? "General"}
                      </span>
                    </div>
                    <div className="p-4">
                      <Link
                        href={`/stores/${storeSlug}/products/${item.id}`}
                        className="text-[15px] font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)] line-clamp-1"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-[11px] font-mono-tech text-[var(--text-secondary)]">
                        {item.leadSku} · {item.variantCount}{" "}
                        {item.variantCount === 1 ? "variante" : "variantes"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-color)] px-4 py-3">
                    <div>
                      <p className="text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
                        {item.formattedMinPrice}
                      </p>
                      <p className="text-[11px] text-[var(--accent-teal-text)] font-semibold tabular-nums">
                        {item.trackInventory
                          ? `${item.totalStockOnHand} uds. en almacén`
                          : "Entrega digital ∞"}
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
          )}
        </div>
      </div>

      {/* Product Quick-View Drawer */}
      <ArchitecturalDrawer
        open={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        coordinate=".031"
        title={quickViewProduct?.title ?? "Ficha rápida"}
        editorialNote={
          quickViewProduct
            ? `SKU ${quickViewProduct.leadSku} · ${quickViewProduct.categoryName ?? "Sin colección"}`
            : undefined
        }
      >
        {quickViewProduct ? (
          <div className="flex flex-col gap-6">
            {quickViewProduct.leadImageUrl ? (
              <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={quickViewProduct.leadImageUrl}
                  alt={quickViewProduct.title}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Precio base
                </span>
                <p className="mt-1 text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
                  {quickViewProduct.formattedMinPrice}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Existencias
                </span>
                <p className="mt-1 text-[22px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  {quickViewProduct.trackInventory
                    ? `${quickViewProduct.totalStockOnHand} uds.`
                    : "Digital ∞"}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <Link
                href={`/stores/${storeSlug}/products/${quickViewProduct.id}`}
                className={buttonClassName({ variant: "teal" })}
              >
                <Pencil className="size-4" aria-hidden="true" />
                <span>Abrir en Estudio de Pieza</span>
              </Link>
              {quickViewProduct.status === "ACTIVE" ? (
                <Link
                  href={`/s/${storeSlug}/products/${quickViewProduct.slug}`}
                  target="_blank"
                  className={buttonClassName({ variant: "architectural" })}
                >
                  <span>Ver ficha en Tienda Pública</span>
                  <ExternalLink className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </ArchitecturalDrawer>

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
