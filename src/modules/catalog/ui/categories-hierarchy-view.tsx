"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CornerDownRight,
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
  PrefixedInput,
} from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

export interface CategoriesHierarchyViewProps {
  storeSlug: string;
  canEdit: boolean;
  initialCategories: readonly CatalogCategoryItem[];
}

interface RootCollectionGroup {
  root: CatalogCategoryItem;
  children: CatalogCategoryItem[];
  totalProducts: number;
}

/**
 * `#034` Art-Directed Visual Collection Architecture:
 * - Distinct editorial composition (no 4 generic KPI boxes!):
 *   Renders Root Collections as sculpted editorial cards with `Instrument Serif` numerals,
 *   proportional catalog density bars, direct Storefront collection links, and nested sub-collections.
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

  const collectionGroups = useMemo<RootCollectionGroup[]>(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const childrenByParent = new Map<string, CatalogCategoryItem[]>();

    for (const cat of categories) {
      if (cat.parentId && byId.has(cat.parentId)) {
        const list = childrenByParent.get(cat.parentId) ?? [];
        list.push(cat);
        childrenByParent.set(cat.parentId, list);
      }
    }

    const roots = categories
      .filter((c) => !c.parentId || !byId.has(c.parentId))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

    return roots.map((root) => {
      const descendants: CatalogCategoryItem[] = [];
      const visited = new Set<string>([root.id]);
      const collect = (pid: string) => {
        const kids = (childrenByParent.get(pid) ?? []).sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
        );
        for (const k of kids) {
          if (visited.has(k.id)) continue;
          visited.add(k.id);
          descendants.push(k);
          collect(k.id);
        }
      };
      collect(root.id);

      const totalProducts =
        root.productCount +
        descendants.reduce((sum, d) => sum + d.productCount, 0);

      return { root, children: descendants, totalProducts };
    });
  }, [categories]);

  const maxGroupProducts = useMemo(
    () => Math.max(1, ...collectionGroups.map((g) => g.totalProducts)),
    [collectionGroups],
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver al catálogo</span>
            </Link>
            <h1 className="text-[30px] sm:text-[38px] font-bold leading-tight tracking-[-0.03em] text-white">
              Arquitectura de{" "}
              <span className="font-editorial italic font-normal text-[#67D5EE]">
                colecciones
              </span>
            </h1>
            <p className="text-[13.5px] text-[#98A2A6] max-w-xl">
              Diseña la taxonomía editorial de tu tienda con rutas SEO limpias y validación automática contra ciclos jerárquicos.
            </p>
          </div>

          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Colecciones
              </p>
              <p className="text-[28px] font-bold text-white tabular-nums leading-none mt-1">
                {categories.length}
              </p>
            </div>
            <div className="h-9 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Raíces
              </p>
              <p className="text-[28px] font-bold text-[#67D5EE] tabular-nums leading-none mt-1">
                {collectionGroups.length}
              </p>
            </div>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left 5-Column Sticky Art-Directed Composer */}
        <section className="split-card overflow-hidden lg:col-span-5 flex flex-col lg:sticky lg:top-24">
          <div className="flex items-center justify-between bg-[var(--bg-header)] px-6 py-4 text-white">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em]">
                {editingId ? "Editar colección" : "Fundar nueva colección"}
              </h2>
              <p className="text-[11px] text-[#98A2A6]">
                {editingId ? "Modo edición activo" : "Taxonomía jerárquica de tienda"}
              </p>
            </div>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#F9A49E] hover:bg-white/15 cursor-pointer"
              >
                Cancelar
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-7 flex flex-col gap-5">
            <HairlineField label="Nombre de categoría" htmlFor="cat-name" required>
              <HairlineInput
                id="cat-name"
                inputSize="lg"
                required
                disabled={!canEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Iluminación Arquitectónica"
              />
            </HairlineField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <HairlineField label="Slug SEO" htmlFor="cat-slug">
                <PrefixedInput
                  id="cat-slug"
                  prefixText="/"
                  disabled={!canEdit}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder={previewSlug}
                  className="font-mono-tech"
                />
              </HairlineField>

              <HairlineField label="Prioridad / Orden" htmlFor="cat-sort">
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

            <HairlineField label="Categoría padre (opcional)" htmlFor="cat-parent">
              <HairlineSelect
                id="cat-parent"
                disabled={!canEdit}
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                options={[
                  { value: "", label: "Raíz principal (primer nivel)" },
                  ...categories
                    .filter((c) => c.id !== editingId)
                    .map((c) => ({
                      value: c.id,
                      label: `${c.name} (/${c.slug})`,
                    })),
                ]}
              />
            </HairlineField>

            <HairlineField label="Manifiesto de la colección" htmlFor="cat-desc">
              <HairlineTextarea
                id="cat-desc"
                disabled={!canEdit}
                maxLength={500}
                value={description}
                onChange={setDescription}
                placeholder="Nota curatorial visible en el encabezado público de la colección."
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

        {/* Right 7-Column Sculpted Editorial Collection Cards */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          {collectionGroups.length === 0 ? (
            <div className="split-card p-12 text-center">
              <p className="text-[16px] font-bold text-[var(--text-primary)]">
                Sin colecciones registradas aún
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Crea colecciones raíz o subcategorías en el panel izquierdo para organizar tu escaparate.
              </p>
            </div>
          ) : (
            collectionGroups.map(({ root, children, totalProducts }, idx) => {
              const barPct = Math.max(
                8,
                Math.round((totalProducts / maxGroupProducts) * 100),
              );

              return (
                <article
                  key={root.id}
                  className="split-card overflow-hidden transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <span className="font-editorial italic text-[34px] leading-none text-[var(--accent-teal)] select-none">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                              {root.name}
                            </h3>
                            <Link
                              href={`/s/${storeSlug}/categories/${root.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-teal-text)]"
                            >
                              <span>/{root.slug}</span>
                              <ArrowUpRight className="size-3" aria-hidden="true" />
                            </Link>
                          </div>
                          {root.description ? (
                            <p className="mt-1 text-[12.5px] text-[var(--text-secondary)] line-clamp-2">
                              {root.description}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11.5px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                          {root.productCount}{" "}
                          {root.productCount === 1 ? "pieza" : "piezas"}
                        </span>

                        {canEdit ? (
                          <>
                            <button
                              type="button"
                              aria-label={`Editar categoría ${root.name}`}
                              onClick={() => startEdit(root)}
                              className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Eliminar categoría ${root.name}`}
                              onClick={() => setPendingDelete(root)}
                              className="flex size-8 items-center justify-center rounded-lg border border-[var(--accent-coral-soft)] bg-[var(--accent-coral-soft)]/70 text-[var(--accent-coral-text)] hover:bg-[var(--accent-coral-soft)] transition-colors cursor-pointer"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {/* Visual Density Meter */}
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-teal)] transition-all duration-300"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Nested Sub-Collections */}
                  {children.length > 0 ? (
                    <div className="border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/65 divide-y divide-[var(--border-color)]">
                      {children.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-4 px-6 py-3 pl-12"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CornerDownRight
                              className="size-3.5 shrink-0 text-[var(--accent-teal)]"
                              aria-hidden="true"
                            />
                            <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                              {sub.name}
                            </span>
                            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                              /{sub.slug}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                              {sub.productCount} uds.
                            </span>
                            {canEdit ? (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Editar categoría ${sub.name}`}
                                  onClick={() => startEdit(sub)}
                                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-teal)] cursor-pointer"
                                >
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Eliminar categoría ${sub.name}`}
                                  onClick={() => setPendingDelete(sub)}
                                  className="p-1.5 text-[var(--accent-coral-text)] hover:opacity-75 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" aria-hidden="true" />
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })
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
