"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ImagePlus,
  Layers,
  Plus,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import type { CatalogProductDetail } from "@/modules/catalog/catalog.service";
import type { CatalogCategoryItem } from "@/modules/catalog/category.service";
import {
  editableStringToMinorUnits,
  formatMinorForPreview,
  minorUnitsToEditableString,
} from "@/modules/catalog/ui/price-input-utils";
import {
  MAX_IMAGES_PER_PRODUCT,
  MAX_PRODUCT_OPTION_AXES,
  MAX_VARIANTS_PER_PRODUCT,
  buildVariantMatrixFromOptions,
  slugifyCatalogText,
  type VariantMatrixCandidate,
} from "@/modules/catalog/variant-matrix";
import type {
  CatalogProductOptionAxis,
  ProductKind,
  ProductStatus,
} from "@/shared/db/schema";
import type { CurrencyCode } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

type StudioChapter = "identity" | "media" | "pricing";

interface EditableVariantRow {
  id?: string;
  title: string;
  sku: string;
  optionValues: Record<string, string>;
  priceText: string;
  compareAtPriceText: string;
  stockText: string;
  lowStockThreshold: number;
  weightGrams: number | null;
  isDefault: boolean;
}

interface EditableImageRow {
  url: string;
  storageKey: string | null;
  altText: string;
}

export interface ProductPieceStudioProps {
  storeSlug: string;
  currencyCode: CurrencyCode;
  canEdit: boolean;
  categories: readonly CatalogCategoryItem[];
  initialProduct: CatalogProductDetail | null;
}

/**
 * `#032`/`#033` Split Enterprise Product Editor & Live Storefront Preview:
 * - Dark `#161A1C` header with status pills and white-pill primary save button
 * - Clean white 7/5 split workspace (chaptered form card + live buyer card preview)
 */
export function ProductPieceStudio({
  storeSlug,
  currencyCode,
  canEdit,
  categories,
  initialProduct,
}: ProductPieceStudioProps) {
  const router = useRouter();
  const isEditing = initialProduct !== null;

  const [chapter, setChapter] = useState<StudioChapter>("identity");
  const [title, setTitle] = useState(initialProduct?.title ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [subtitle, setSubtitle] = useState(initialProduct?.subtitle ?? "");
  const [brandName, setBrandName] = useState(initialProduct?.brandName ?? "");
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId ?? "");
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [productKind, setProductKind] = useState<ProductKind>(
    initialProduct?.productKind ?? "PHYSICAL",
  );
  const [status, setStatus] = useState<ProductStatus>(
    initialProduct?.status ?? "DRAFT",
  );
  const [trackInventory, setTrackInventory] = useState(
    initialProduct?.trackInventory ?? true,
  );
  const [allowBackorder, setAllowBackorder] = useState(
    initialProduct?.allowBackorder ?? false,
  );

  const [digitalAssetKey, setDigitalAssetKey] = useState(
    initialProduct?.digitalAssetKey ?? "",
  );
  const [digitalExternalUrl, setDigitalExternalUrl] = useState(
    initialProduct?.digitalExternalUrl ?? "",
  );
  const [digitalDownloadLimit, setDigitalDownloadLimit] = useState(
    initialProduct?.digitalDownloadLimit
      ? String(initialProduct.digitalDownloadLimit)
      : "",
  );

  const [images, setImages] = useState<EditableImageRow[]>(
    initialProduct?.images.map((img) => ({
      url: img.url,
      storageKey: img.storageKey,
      altText: img.altText,
    })) ?? [],
  );
  const [externalImageUrl, setExternalImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingDigital, setUploadingDigital] = useState(false);

  const [optionAxes, setOptionAxes] = useState<
    Array<{ name: string; valuesRaw: string }>
  >(
    initialProduct?.optionDefinitions.map((ax) => ({
      name: ax.name,
      valuesRaw: ax.values.join(", "),
    })) ?? [],
  );

  const [variants, setVariants] = useState<EditableVariantRow[]>(() => {
    if (initialProduct && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((v) => ({
        id: v.id,
        title: v.title,
        sku: v.sku,
        optionValues: v.optionValues,
        priceText: minorUnitsToEditableString(v.priceMinor, currencyCode),
        compareAtPriceText: minorUnitsToEditableString(
          v.compareAtPriceMinor,
          currencyCode,
        ),
        stockText: String(v.stockOnHand),
        lowStockThreshold: v.lowStockThreshold,
        weightGrams: v.weightGrams,
        isDefault: v.isDefault,
      }));
    }
    return [
      {
        title: "Estándar",
        sku: "OBS-001-STD",
        optionValues: {},
        priceText: minorUnitsToEditableString(0, currencyCode),
        compareAtPriceText: "",
        stockText: "10",
        lowStockThreshold: 5,
        weightGrams: null,
        isDefault: true,
      },
    ];
  });

  const [saving, setSaving] = useState(false);

  const parsedAxes = useMemo<CatalogProductOptionAxis[]>(
    () =>
      optionAxes
        .map((row) => ({
          name: row.name.trim(),
          values: row.valuesRaw
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean),
        }))
        .filter((ax) => ax.name.length > 0 && ax.values.length > 0),
    [optionAxes],
  );

  const handleRebuildVariantsFromAxes = () => {
    if (optionAxes.length > MAX_PRODUCT_OPTION_AXES) {
      toast.error(`Máximo ${MAX_PRODUCT_OPTION_AXES} ejes de opción permitidos.`);
      return;
    }

    const baseRow = variants[0];
    const basePriceMinor =
      editableStringToMinorUnits(baseRow?.priceText ?? "0", currencyCode) ?? 0;
    const baseCompareMinor = baseRow?.compareAtPriceText.trim()
      ? editableStringToMinorUnits(baseRow.compareAtPriceText, currencyCode)
      : null;
    const baseStock = Number.parseInt(baseRow?.stockText ?? "0", 10) || 0;

    const existingCandidates: VariantMatrixCandidate[] = variants.map((v) => ({
      title: v.title,
      sku: v.sku,
      optionValues: v.optionValues,
      priceMinor:
        editableStringToMinorUnits(v.priceText, currencyCode) ?? basePriceMinor,
      compareAtPriceMinor: v.compareAtPriceText.trim()
        ? editableStringToMinorUnits(v.compareAtPriceText, currencyCode)
        : null,
      stockOnHand: Number.parseInt(v.stockText, 10) || 0,
      lowStockThreshold: v.lowStockThreshold,
      weightGrams: v.weightGrams,
      isDefault: v.isDefault,
    }));

    const existingIdBySig = new Map<string, string | undefined>();
    for (const v of variants) {
      const sig = JSON.stringify(
        Object.keys(v.optionValues)
          .sort()
          .reduce<Record<string, string>>((acc, k) => {
            acc[k] = v.optionValues[k];
            return acc;
          }, {}),
      );
      existingIdBySig.set(sig, v.id);
    }

    const built = buildVariantMatrixFromOptions({
      baseSkuPrefix: slugifyCatalogText(title || "OBS"),
      basePriceMinor,
      baseCompareAtPriceMinor: baseCompareMinor,
      baseStockOnHand: baseStock,
      axes: parsedAxes,
      existingVariants: existingCandidates,
    });

    if (built.exceedsLimit) {
      toast.error(
        `La combinación produce ${built.totalCombinations} variantes; el sistema acota a las primeras ${MAX_VARIANTS_PER_PRODUCT}.`,
      );
    } else {
      toast.success(
        `Matriz actualizada: ${built.variants.length} ${built.variants.length === 1 ? "variante" : "variantes"}.`,
      );
    }

    setVariants(
      built.variants.map((v) => {
        const sig = JSON.stringify(
          Object.keys(v.optionValues)
            .sort()
            .reduce<Record<string, string>>((acc, k) => {
              acc[k] = v.optionValues[k];
              return acc;
            }, {}),
        );
        return {
          id: existingIdBySig.get(sig),
          title: v.title,
          sku: v.sku,
          optionValues: v.optionValues,
          priceText: minorUnitsToEditableString(v.priceMinor, currencyCode),
          compareAtPriceText: minorUnitsToEditableString(
            v.compareAtPriceMinor,
            currencyCode,
          ),
          stockText: String(v.stockOnHand),
          lowStockThreshold: v.lowStockThreshold,
          weightGrams: v.weightGrams,
          isDefault: v.isDefault,
        };
      }),
    );
  };

  const handleUploadImageFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (images.length >= MAX_IMAGES_PER_PRODUCT) {
      toast.error(`Máximo ${MAX_IMAGES_PER_PRODUCT} imágenes por pieza.`);
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.set("scope", "product-image");
      formData.set("file", file);

      const res = await fetch(`/api/stores/${storeSlug}/catalog/uploads`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo subir la imagen.");
        return;
      }
      setImages((prev) => [
        ...prev,
        {
          url: data.asset.publicUrl,
          storageKey: data.asset.storageKey,
          altText: title.trim() || file.name,
        },
      ]);
      toast.success(`Imagen "${file.name}" verificada y cargada.`);
    } catch {
      toast.error("Error de red al subir la imagen.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadDigitalFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingDigital(true);
    try {
      const formData = new FormData();
      formData.set("scope", "digital-deliverable");
      formData.set("file", file);

      const res = await fetch(`/api/stores/${storeSlug}/catalog/uploads`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo subir el archivo digital.");
        return;
      }
      setDigitalAssetKey(data.asset.storageKey);
      toast.success(`Entregable privado "${file.name}" almacenado con seguridad.`);
    } catch {
      toast.error("Error de red al subir el activo digital.");
    } finally {
      setUploadingDigital(false);
    }
  };

  const handleAttachExternalImage = () => {
    const clean = externalImageUrl.trim();
    if (!/^https?:\/\/.+/i.test(clean)) {
      toast.error("Ingresa una URL válida que inicie con https:// o http://.");
      return;
    }
    if (images.length >= MAX_IMAGES_PER_PRODUCT) {
      toast.error(`Máximo ${MAX_IMAGES_PER_PRODUCT} imágenes por pieza.`);
      return;
    }
    setImages((prev) => [
      ...prev,
      { url: clean, storageKey: null, altText: title.trim() || "Imagen" },
    ]);
    setExternalImageUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    const normalizedVariants = [];
    for (let idx = 0; idx < variants.length; idx++) {
      const v = variants[idx];
      const priceMinor = editableStringToMinorUnits(v.priceText, currencyCode);
      if (priceMinor === null) {
        toast.error(`Precio inválido en la variante ${v.sku || idx + 1}.`);
        return;
      }
      const compareAtPriceMinor = v.compareAtPriceText.trim()
        ? editableStringToMinorUnits(v.compareAtPriceText, currencyCode)
        : null;
      if (v.compareAtPriceText.trim() && compareAtPriceMinor === null) {
        toast.error(`Precio de comparación inválido en ${v.sku}.`);
        return;
      }

      normalizedVariants.push({
        id: v.id,
        title: v.title,
        sku: v.sku.trim().toUpperCase(),
        optionValues: v.optionValues,
        priceMinor,
        compareAtPriceMinor,
        stockOnHand: Math.max(0, Number.parseInt(v.stockText, 10) || 0),
        lowStockThreshold: v.lowStockThreshold,
        weightGrams: v.weightGrams,
        isDefault: idx === 0,
      });
    }

    setSaving(true);
    try {
      const endpoint = isEditing
        ? `/api/stores/${storeSlug}/catalog/products/${initialProduct.id}`
        : `/api/stores/${storeSlug}/catalog/products`;
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || null,
          subtitle: subtitle.trim() || null,
          description,
          brandName: brandName.trim() || null,
          categoryId: categoryId || null,
          productKind,
          status,
          trackInventory: productKind === "DIGITAL" ? false : trackInventory,
          allowBackorder: productKind === "DIGITAL" ? true : allowBackorder,
          optionDefinitions: parsedAxes,
          digitalAssetKey: digitalAssetKey.trim() || null,
          digitalExternalUrl: digitalExternalUrl.trim() || null,
          digitalDownloadLimit: digitalDownloadLimit.trim()
            ? Number.parseInt(digitalDownloadLimit, 10)
            : null,
          images,
          variants: normalizedVariants,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo guardar el producto.");
        return;
      }

      toast.success(
        isEditing
          ? `Pieza "${data.product.title}" actualizada.`
          : `Pieza "${data.product.title}" guardada en catálogo.`,
      );
      router.push(`/stores/${storeSlug}/products/${data.product.id}`);
      router.refresh();
    } catch {
      toast.error("Error de red al guardar el producto.");
    } finally {
      setSaving(false);
    }
  };

  const leadVariant = variants[0];
  const leadPriceMinor =
    editableStringToMinorUnits(leadVariant?.priceText ?? "0", currencyCode) ?? 0;
  const leadCompareMinor = leadVariant?.compareAtPriceText.trim()
    ? editableStringToMinorUnits(leadVariant.compareAtPriceText, currencyCode)
    : null;
  const previewSlug = slugifyCatalogText(slug.trim() || title.trim() || "nueva-pieza");

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver al catálogo</span>
            </Link>
            <h1 className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.03em] text-white">
              {isEditing ? initialProduct.title : "Nueva pieza de catálogo"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1">
              {(["DRAFT", "ACTIVE", "ARCHIVED"] as const).map((st) => {
                const active = status === st;
                const labels: Record<ProductStatus, string> = {
                  DRAFT: "Borrador",
                  ACTIVE: "Activo",
                  ARCHIVED: "Archivado",
                };
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={active}
                    onClick={() => setStatus(st)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-[var(--accent-teal)] text-white font-semibold"
                        : "text-[#98A2A6] hover:text-white",
                    )}
                  >
                    {labels[st]}
                  </button>
                );
              })}
            </div>

            {canEdit ? (
              <Button
                type="button"
                variant="white-pill"
                disabled={saving || title.trim().length < 2}
                onClick={(e) => void handleSubmit(e as unknown as React.FormEvent)}
              >
                <Save className="size-4" aria-hidden="true" />
                <span>{saving ? "Guardando..." : "Guardar pieza"}</span>
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start"
      >
        {/* Left 7-Column Clean White Studio Card */}
        <section className="split-card xl:col-span-7 p-6 sm:p-8 flex flex-col gap-7">
          {/* Chapter Tabs */}
          <div className="flex flex-wrap items-center gap-5 border-b border-[var(--border-color)] pb-3.5">
            {(
              [
                { id: "identity", label: "01 Identidad y Tipo" },
                {
                  id: "media",
                  label: `02 Galería (${images.length}/${MAX_IMAGES_PER_PRODUCT})`,
                },
                {
                  id: "pricing",
                  label: `03 Precios y Variantes (${variants.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = chapter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChapter(tab.id)}
                  className={cn(
                    "relative pb-1 text-[13px] transition-colors cursor-pointer",
                    active
                      ? "font-bold text-[var(--text-primary)]"
                      : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {tab.label}
                  {active ? (
                    <span className="absolute -bottom-[15px] left-0 right-0 h-[2.5px] rounded-full bg-[var(--accent-teal)]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {chapter === "identity" && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(
                  [
                    {
                      id: "PHYSICAL",
                      title: "Producto físico",
                      hint: "Seguimiento de inventario y despacho",
                    },
                    {
                      id: "DIGITAL",
                      title: "Producto digital",
                      hint: "Archivo privado o enlace seguro tras pago",
                    },
                  ] as const
                ).map((kind) => {
                  const active = productKind === kind.id;
                  return (
                    <button
                      key={kind.id}
                      type="button"
                      disabled={!canEdit}
                      aria-pressed={active}
                      onClick={() => setProductKind(kind.id)}
                      className={cn(
                        "rounded-xl p-4 text-left border transition-colors cursor-pointer",
                        active
                          ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/50 text-[var(--text-primary)]"
                          : "border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]",
                      )}
                    >
                      <p className="text-[13px] font-bold text-[var(--text-primary)]">
                        {kind.title}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                        {kind.hint}
                      </p>
                    </button>
                  );
                })}
              </div>

              <HairlineField index="01" label="Título de la pieza" htmlFor="prod-title">
                <HairlineInput
                  id="prod-title"
                  required
                  disabled={!canEdit}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Lámpara Arquitectónica Akari 04"
                />
              </HairlineField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <HairlineField index="02" label="Subtítulo editorial" htmlFor="prod-subtitle">
                  <HairlineInput
                    id="prod-subtitle"
                    disabled={!canEdit}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Edición numerada en aluminio"
                  />
                </HairlineField>

                <HairlineField index="03" label="Marca / Estudio" htmlFor="prod-brand">
                  <HairlineInput
                    id="prod-brand"
                    disabled={!canEdit}
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Atelier Sur"
                  />
                </HairlineField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <HairlineField index="04" label="Categoría principal" htmlFor="prod-cat">
                  <HairlineSelect
                    id="prod-cat"
                    disabled={!canEdit}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    options={[
                      { value: "", label: "Sin categoría asignada" },
                      ...categories.map((c) => ({
                        value: c.id,
                        label: c.name,
                      })),
                    ]}
                  />
                </HairlineField>

                <HairlineField index="05" label="Slug URL SEO" htmlFor="prod-slug">
                  <HairlineInput
                    id="prod-slug"
                    disabled={!canEdit}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder={previewSlug}
                    className="font-mono-tech"
                  />
                </HairlineField>
              </div>

              <HairlineField index="06" label="Descripción y materialidad" htmlFor="prod-desc">
                <HairlineTextarea
                  id="prod-desc"
                  disabled={!canEdit}
                  maxLength={4000}
                  value={description}
                  onChange={setDescription}
                  placeholder="Detalles técnicos, dimensiones, cuidados o contenido incluido."
                />
              </HairlineField>
            </div>
          )}

          {chapter === "media" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    Galería de producto ({images.length} / {MAX_IMAGES_PER_PRODUCT})
                  </span>
                  {canEdit ? (
                    <label className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 text-[12px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)] transition-colors cursor-pointer">
                      <UploadCloud className="size-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
                      <span>{uploadingImage ? "Subiendo..." : "Subir imagen (máx. 5 MB)"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        disabled={uploadingImage}
                        onChange={(e) => void handleUploadImageFile(e)}
                        className="sr-only"
                      />
                    </label>
                  ) : null}
                </div>

                {canEdit ? (
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <HairlineInput
                        aria-label="Adjuntar imagen por URL externa"
                        value={externalImageUrl}
                        onChange={(e) => setExternalImageUrl(e.target.value)}
                        placeholder="O pega URL HTTPS de imagen verificada…"
                      />
                    </div>
                    <Button
                      variant="teal-soft"
                      size="sm"
                      onClick={handleAttachExternalImage}
                    >
                      <ImagePlus className="size-3.5" aria-hidden="true" />
                      <span>Añadir URL</span>
                    </Button>
                  </div>
                ) : null}

                {images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {images.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-1.5 flex flex-col gap-1.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={img.altText || title || "Imagen"}
                          className="h-24 w-full rounded-lg object-cover"
                        />
                        <div className="flex items-center justify-between px-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                          <span>{idx === 0 ? "PORTADA" : `#${idx + 1}`}</span>
                          {canEdit ? (
                            <button
                              type="button"
                              aria-label={`Quitar imagen ${idx + 1}`}
                              onClick={() =>
                                setImages((prev) =>
                                  prev.filter((_, itemIdx) => itemIdx !== idx),
                                )
                              }
                              className="text-[var(--accent-coral-text)] hover:underline cursor-pointer"
                            >
                              Quitar
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-6 text-[12px] text-[var(--text-secondary)]">
                    Aún no hay imágenes cargadas. Puedes subir archivos PNG/JPG/WebP/AVIF desde tu equipo o enlazar una URL HTTPS.
                  </p>
                )}
              </div>

              {productKind === "DIGITAL" ? (
                <div className="border-t border-[var(--border-color)] pt-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                        Entregable digital seguro (CB-03)
                      </h3>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        Obligatorio para publicar en estado ACTIVE. Almacenamiento privado fuera de la carpeta pública.
                      </p>
                    </div>
                    {canEdit ? (
                      <label className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--accent-teal-soft)] px-4 text-[12px] font-semibold text-[var(--accent-teal-text)] hover:opacity-90 transition-opacity cursor-pointer">
                        <UploadCloud className="size-3.5" aria-hidden="true" />
                        <span>
                          {uploadingDigital ? "Subiendo..." : "Subir archivo privado"}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.zip,.epub,.mp3,.mp4"
                          disabled={uploadingDigital}
                          onChange={(e) => void handleUploadDigitalFile(e)}
                          className="sr-only"
                        />
                      </label>
                    ) : null}
                  </div>

                  {digitalAssetKey ? (
                    <p className="font-mono-tech text-[12px] font-medium text-[var(--accent-teal-text)]">
                      Archivo privado vinculado: {digitalAssetKey}
                    </p>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                      <HairlineField
                        index="D1"
                        label="URL segura alternativa (S3 / R2 / Drive)"
                        htmlFor="prod-digital-url"
                      >
                        <HairlineInput
                          id="prod-digital-url"
                          disabled={!canEdit}
                          value={digitalExternalUrl}
                          onChange={(e) => setDigitalExternalUrl(e.target.value)}
                          placeholder="https://cdn.tudominio.com/entregable.pdf"
                        />
                      </HairlineField>
                    </div>

                    <HairlineField
                      index="D2"
                      label="Límite descargas"
                      htmlFor="prod-digital-limit"
                    >
                      <HairlineInput
                        id="prod-digital-limit"
                        type="number"
                        min={1}
                        disabled={!canEdit}
                        value={digitalDownloadLimit}
                        onChange={(e) => setDigitalDownloadLimit(e.target.value)}
                        placeholder="Ilimitado"
                        className="font-mono-tech"
                      />
                    </HairlineField>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {chapter === "pricing" && (
            <div className="flex flex-col gap-6">
              {productKind === "PHYSICAL" ? (
                <div className="flex flex-wrap items-center gap-6 border-b border-[var(--border-color)] pb-5">
                  <ArchitecturalToggle
                    checked={trackInventory}
                    onCheckedChange={(v) => canEdit && setTrackInventory(v)}
                    label="Rastrear stock por variante"
                  />
                  <ArchitecturalToggle
                    checked={allowBackorder}
                    onCheckedChange={(v) => canEdit && setAllowBackorder(v)}
                    label="Permitir venta sin stock (backorder)"
                  />
                </div>
              ) : null}

              {/* Option Axes Builder */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
                      Ejes de variantes (máx. {MAX_PRODUCT_OPTION_AXES} · hasta{" "}
                      {MAX_VARIANTS_PER_PRODUCT} combinaciones)
                    </h3>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      Separa valores con coma (ej. Carbón, Arena) y genera combinaciones automáticamente.
                    </p>
                  </div>
                  {canEdit ? (
                    <div className="flex items-center gap-2">
                      {optionAxes.length < MAX_PRODUCT_OPTION_AXES ? (
                        <Button
                          variant="architectural"
                          size="sm"
                          onClick={() =>
                            setOptionAxes((prev) => [
                              ...prev,
                              { name: "", valuesRaw: "" },
                            ])
                          }
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          <span>Añadir eje</span>
                        </Button>
                      ) : null}
                      <Button
                        variant="teal-soft"
                        size="sm"
                        onClick={handleRebuildVariantsFromAxes}
                      >
                        <Layers className="size-3.5" aria-hidden="true" />
                        <span>Generar matriz</span>
                      </Button>
                    </div>
                  ) : null}
                </div>

                {optionAxes.map((axis, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5"
                  >
                    <div className="sm:col-span-4">
                      <HairlineInput
                        aria-label={`Nombre del eje ${idx + 1}`}
                        disabled={!canEdit}
                        value={axis.name}
                        onChange={(e) =>
                          setOptionAxes((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, name: e.target.value } : row,
                            ),
                          )
                        }
                        placeholder="Ej. Color o Talla"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <HairlineInput
                        aria-label={`Valores del eje ${idx + 1}`}
                        disabled={!canEdit}
                        value={axis.valuesRaw}
                        onChange={(e) =>
                          setOptionAxes((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, valuesRaw: e.target.value }
                                : row,
                            ),
                          )
                        }
                        placeholder="Valores separados por coma: Carbón, Alabastro"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {canEdit ? (
                        <button
                          type="button"
                          aria-label={`Quitar eje ${idx + 1}`}
                          onClick={() =>
                            setOptionAxes((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          className="p-2 text-[var(--accent-coral-text)] hover:opacity-75 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              {/* Variants Editable Matrix */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                      <th className="py-2.5 px-3">Variante</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">Precio ({currencyCode})</th>
                      <th className="py-2.5 px-3">Antes</th>
                      <th className="py-2.5 px-3">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {variants.map((v, idx) => (
                      <tr key={`${v.sku}-${idx}`}>
                        <td className="py-2.5 px-3 font-medium text-[var(--text-primary)]">
                          {v.title}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            aria-label={`SKU variante ${v.title}`}
                            disabled={!canEdit}
                            value={v.sku}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, sku: e.target.value } : row,
                                ),
                              )
                            }
                            className="w-36 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] uppercase text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            aria-label={`Precio variante ${v.title}`}
                            disabled={!canEdit}
                            value={v.priceText}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, priceText: e.target.value }
                                    : row,
                                ),
                              )
                            }
                            className="w-24 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            aria-label={`Precio comparación ${v.title}`}
                            disabled={!canEdit}
                            value={v.compareAtPriceText}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        compareAtPriceText: e.target.value,
                                      }
                                    : row,
                                ),
                              )
                            }
                            placeholder="—"
                            className="w-24 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            aria-label={`Stock variante ${v.title}`}
                            type="number"
                            min={0}
                            disabled={!canEdit || productKind === "DIGITAL"}
                            value={v.stockText}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, stockText: e.target.value }
                                    : row,
                                ),
                              )
                            }
                            className="w-20 border-b border-[var(--border-strong)] bg-transparent py-1 font-mono-tech text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Right 5-Column Clean White Buyer Showcase Preview */}
        <aside className="split-card xl:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6 xl:sticky xl:top-24">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            <span>Vista en escaparate · {productKind}</span>
            <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 font-mono-tech text-[11px] text-[var(--accent-teal-text)]">
              {leadVariant?.sku || "OBS-SKU"}
            </span>
          </div>

          <div className="flex h-60 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
            {images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[0].url}
                alt={images[0].altText || title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-[var(--text-muted)]">
                <ImagePlus className="size-8 stroke-[1.5]" aria-hidden="true" />
                <span className="text-[12px]">Sin portada asignada</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            <p className="text-[12px] font-semibold text-[var(--accent-teal-text)]">
              {subtitle.trim() || brandName.trim() || "Edición del catálogo"}
            </p>
            <h2
              data-testid="studio-preview-title"
              className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]"
            >
              {title.trim() || "Nueva pieza sin título"}
            </h2>
            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
              /products/{previewSlug}
            </p>
            {description.trim() ? (
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                {description}
              </p>
            ) : null}

            <div className="mt-3 flex items-baseline justify-between border-t border-[var(--border-color)] pt-4">
              <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                {variants.length}{" "}
                {variants.length === 1 ? "presentación" : "variantes"}
              </span>
              <div className="flex items-baseline gap-2.5">
                {leadCompareMinor !== null && leadCompareMinor > leadPriceMinor ? (
                  <span className="text-[13px] text-[var(--text-muted)] line-through tabular-nums">
                    {formatMinorForPreview(leadCompareMinor, currencyCode)}
                  </span>
                ) : null}
                <span
                  data-testid="studio-preview-price"
                  className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums"
                >
                  {formatMinorForPreview(leadPriceMinor, currencyCode)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </SplitPageFrame>
  );
}
