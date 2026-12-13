"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CornerDownRight,
  Folder,
  FolderTree,
  Layers,
  Package,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

export interface CategoriesHierarchyViewProps {
  storeSlug: string;
  canEdit: boolean;
  initialCategories: readonly CatalogCategoryItem[];
}

interface TreeRow {
  item: CatalogCategoryItem;
  depth: number;
}

/**
 * `#034` Split Enterprise Hierarchical Category Architecture
 */
export function CategoriesHierarchyView({
  storeSlug,
  canEdit,
  initialCategories,
}: CategoriesHierarchyViewProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CatalogCategoryItem[]>([
    ...initialCategories,
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] =
    useState<CatalogCategoryItem | null>(null);

  const orderedTree = useMemo<TreeRow[]>(() => {
    const byParent = new Map<string | null, CatalogCategoryItem[]>();
    for (const cat of categories) {
      const bucket = byParent.get(cat.parentId ?? null) ?? [];
      bucket.push(cat);
      byParent.set(cat.parentId ?? null, bucket);
    }

    const result: TreeRow[] = [];
    const visited = new Set<string>();
    const visit = (parent: string | null, depth: number) => {
      const children = (byParent.get(parent) ?? []).sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
      );
      for (const child of children) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        result.push({ item: child, depth });
        visit(child.id, Math.min(depth + 1, 4));
      }
    };
    visit(null, 0);

    for (const cat of categories) {
      if (!visited.has(cat.id)) {
        result.push({ item: cat, depth: 0 });
      }
    }
    return result;
  }, [categories]);

  const rootCount = useMemo(
    () => categories.filter((c) => !c.parentId).length,
    [categories],
  );
  const childCount = categories.length - rootCount;
  const assignedProductsCount = useMemo(
    () => categories.reduce((acc, c) => acc + c.productCount, 0),
    [categories],
  );

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setParentId("");
    setSortOrder("0");
    setDescription("");
  };

  const startEdit = (cat: CatalogCategoryItem) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(cat.parentId ?? "");
    setSortOrder(String(cat.sortOrder));
    setDescription(cat.description ?? "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/stores/${storeSlug}/catalog/categories/${editingId}`
        : `/api/stores/${storeSlug}/catalog/categories`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug.trim() || null,
          parentId: parentId || null,
          sortOrder: Number.parseInt(sortOrder, 10) || 0,
          description: description.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo guardar la categoría.");
        return;
      }

      const listRes = await fetch(`/api/stores/${storeSlug}/catalog/categories`);
      const listData = await listRes.json();
      if (listRes.ok) {
        setCategories(listData.categories);
      }

      toast.success(
        editingId
          ? `Categoría "${data.category.name}" actualizada.`
          : `Categoría "${data.category.name}" creada.`,
      );
      resetForm();
      router.refresh();
    } catch {
      toast.error("Error de red al guardar la categoría.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/catalog/categories/${target.id}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo eliminar la categoría.");
        return;
      }
      const listRes = await fetch(`/api/stores/${storeSlug}/catalog/categories`);
      const listData = await listRes.json();
      if (listRes.ok) {
        setCategories(listData.categories);
      }
      if (editingId === target.id) resetForm();
      toast.success(
        `Categoría "${target.name}" eliminada; sus productos quedaron intactos.`,
      );
      router.refresh();
    } catch {
      toast.error("Error de red al eliminar la categoría.");
    }
  };

  const previewSlug = slugifyCatalogText(slug.trim() || name.trim() || "categoria");

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver a Productos</span>
            </Link>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Arquitectura de Categorías
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-xl">
              Organiza colecciones padre e hijo con slugs únicos por tienda para SEO y navegación del escaparate.
            </p>
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Total Categorías"
            value={String(categories.length)}
            deltaText="Estructura activa"
            icon={<FolderTree className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[2, 3, 4, 4, 5, Math.max(categories.length, 6)]}
          />
          <SplitKpiCard
            label="Raíces Principales"
            value={String(rootCount)}
            deltaText="Primer nivel de menú"
            icon={<Folder className="size-5 stroke-[1.75]" />}
            iconTone="peach"
            sparkline={[2, 2, 3, 3, 4, Math.max(rootCount, 4)]}
          />
          <SplitKpiCard
            label="Subcategorías"
            value={String(childCount)}
            deltaText="Jerarquía anidada"
            icon={<Layers className="size-5 stroke-[1.75]" />}
            iconTone="teal"
            sparkline={[1, 1, 2, 2, 2, Math.max(childCount, 2)]}
          />
          <SplitKpiCard
            label="Piezas Asignadas"
            value={String(assignedProductsCount)}
            deltaText="Clasificadas en catálogo"
            icon={<Package className="size-5 stroke-[1.75]" />}
            iconTone="coral"
            sparkline={[4, 8, 12, 15, 18, Math.max(assignedProductsCount, 20)]}
          />
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left 5-Column White Composer Card */}
        <section className="split-card lg:col-span-5 p-6 sm:p-7 flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              {editingId ? "Editar categoría" : "Nueva categoría"}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-[12px] font-semibold text-[var(--accent-coral-text)] hover:underline cursor-pointer"
              >
                Cancelar edición
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <HairlineField index="01" label="Nombre de categoría" htmlFor="cat-name">
              <HairlineInput
                id="cat-name"
                required
                disabled={!canEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Iluminación Arquitectónica"
              />
            </HairlineField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <HairlineField index="02" label="Slug SEO" htmlFor="cat-slug">
                <HairlineInput
                  id="cat-slug"
                  disabled={!canEdit}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder={previewSlug}
                  className="font-mono-tech"
                />
              </HairlineField>

              <HairlineField index="03" label="Orden" htmlFor="cat-sort">
                <HairlineInput
                  id="cat-sort"
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="font-mono-tech"
                />
              </HairlineField>
            </div>

            <HairlineField index="04" label="Categoría padre (opcional)" htmlFor="cat-parent">
              <HairlineSelect
                id="cat-parent"
                disabled={!canEdit}
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                options={[
                  { value: "", label: "Raíz principal (sin padre)" },
                  ...categories
                    .filter((c) => c.id !== editingId)
                    .map((c) => ({
                      value: c.id,
                      label: `${c.name} (/${c.slug})`,
                    })),
                ]}
              />
            </HairlineField>

            <HairlineField index="05" label="Descripción" htmlFor="cat-desc">
              <HairlineTextarea
                id="cat-desc"
                disabled={!canEdit}
                maxLength={500}
                value={description}
                onChange={setDescription}
                placeholder="Descripción breve visible en encabezados de colección."
              />
            </HairlineField>

            {canEdit ? (
              <Button
                type="submit"
                variant="teal"
                disabled={saving || name.trim().length < 2}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>
                  {saving
                    ? "Guardando..."
                    : editingId
                      ? "Actualizar categoría"
                      : "Crear categoría"}
                </span>
              </Button>
            ) : (
              <p className="text-[12px] text-[var(--text-secondary)]">
                Solo propietarios o administradores pueden modificar el árbol de categorías.
              </p>
            )}
          </form>
        </section>

        {/* Right 7-Column Indented Hierarchy Tree Card */}
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-6 py-4">
            <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
              Árbol jerárquico ({orderedTree.length})
            </h2>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Protección anti-ciclos activa
            </span>
          </div>

          {orderedTree.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[15px] font-bold text-[var(--text-primary)]">
                Sin categorías registradas aún
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Crea colecciones raíz o subcategorías para organizar el catálogo y estructurar los menús del escaparate.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {orderedTree.map(({ item, depth }, idx) => (
                <div
                  key={item.id}
                  style={{ paddingLeft: `${depth * 24 + 20}px` }}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 pr-5 hover:bg-[var(--bg-subtle)]/65 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {depth > 0 ? (
                      <CornerDownRight
                        className="size-4 shrink-0 text-[var(--accent-teal)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-teal-soft)] font-mono-tech text-[11px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                        {item.name}
                      </p>
                      <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        /{item.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      {item.productCount}{" "}
                      {item.productCount === 1 ? "producto" : "productos"}
                    </span>

                    {canEdit ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Editar categoría ${item.name}`}
                          onClick={() => startEdit(item)}
                          className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar categoría ${item.name}`}
                          onClick={() => setPendingDelete(item)}
                          className="flex size-8 items-center justify-center rounded-lg border border-[var(--accent-coral-soft)] bg-[var(--accent-coral-soft)]/70 text-[var(--accent-coral-text)] hover:bg-[var(--accent-coral-soft)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <SplitConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar categoría"
        entityLabel={pendingDelete?.name ?? ""}
        consequence="Las subcategorías subirán un nivel y los productos asociados permanecerán intactos en el catálogo sin categoría asignada."
        confirmationPhrase="ELIMINAR"
        confirmButtonLabel="Eliminar categoría"
      />
    </SplitPageFrame>
  );
}
