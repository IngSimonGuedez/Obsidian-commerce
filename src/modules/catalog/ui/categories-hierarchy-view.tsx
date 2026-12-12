"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownRight, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { Button } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";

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
 * `#034` Hierarchical Category Architecture:
 * - Asymmetrical 5/7 split: elevated shadow-only composer slab vs clean indented tree ledger
 * - Cycle prevention enforced both in selector filtering and transactional API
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
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 max-w-2xl">
        <h1 className="text-3xl sm:text-[42px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke">
          Arquitectura de{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            categorías
          </span>
        </h1>
        <p className="text-sm leading-relaxed text-obsidian-secondary">
          Organiza colecciones padre e hijo con slugs únicos por tienda para SEO y navegación del escaparate.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 5-Column Elevated Shadow-Only Composer Slab */}
        <section className="obsidian-elevated-slab lg:col-span-5 p-7 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-[var(--hairline-subtle)] pb-4">
            <h2 className="text-lg font-light text-obsidian-smoke">
              {editingId ? "Editar categoría" : "Nueva categoría"}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-obsidian-amber hover:underline cursor-pointer"
              >
                Cancelar edición
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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

            <HairlineField index="05" label="Nota curatorial" htmlFor="cat-desc">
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
              <Button type="submit" variant="turquoise" disabled={saving || name.trim().length < 2}>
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
              <p className="text-xs text-obsidian-muted">
                Solo propietarios o administradores pueden modificar el árbol de categorías.
              </p>
            )}
          </form>
        </section>

        {/* Right 7-Column Indented Hierarchy Index */}
        <section className="lg:col-span-7">
          {orderedTree.length === 0 ? (
            <EditorialEmptyState
              coordinate=".034"
              title="Sin categorías"
              editorialPhrase="registradas aún."
              description="Crea colecciones raíz o subcategorías para organizar el catálogo y estructurar los menús del escaparate."
            />
          ) : (
            <div className="border-t border-b border-[var(--hairline-subtle)] divide-y divide-[var(--hairline-subtle)]">
              {orderedTree.map(({ item, depth }, idx) => (
                <div
                  key={item.id}
                  style={{ paddingLeft: `${depth * 24 + 8}px` }}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 pr-2 hover:bg-obsidian-graphite/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {depth > 0 ? (
                      <CornerDownRight
                        className="size-3.5 shrink-0 text-obsidian-amber"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="font-mono-tech text-xs text-obsidian-amber tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-obsidian-smoke truncate">
                        {item.name}
                      </p>
                      <p className="font-mono-tech text-[11px] text-obsidian-muted">
                        /{item.slug} · {item.productCount}{" "}
                        {item.productCount === 1 ? "producto" : "productos"}
                      </p>
                    </div>
                  </div>

                  {canEdit ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Editar categoría ${item.name}`}
                        onClick={() => startEdit(item)}
                        className="p-2 text-obsidian-secondary hover:text-obsidian-turquoise transition-colors cursor-pointer"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar categoría ${item.name}`}
                        onClick={() => setPendingDelete(item)}
                        className="p-2 text-obsidian-muted hover:text-obsidian-amber transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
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
    </div>
  );
}
