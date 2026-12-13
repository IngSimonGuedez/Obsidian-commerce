"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileKey2,
  Globe,
  ImagePlus,
  Layers,
  Package2,
  Plus,
  Save,
  Sparkles,
  Tag,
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
  FormSection,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
  PrefixedInput,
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
  const readinessChecks = [
    { id: "id", label: "Identidad", ready: title.trim().length >= 2 },
    {
      id: "media",
      label: productKind === "DIGITAL" ? "Entregable" : "Media",
      ready:
        productKind === "DIGITAL"
          ? Boolean(digitalAssetKey.trim() || digitalExternalUrl.trim())
          : images.length > 0,
    },
    { id: "price", label: "Precio", ready: leadPriceMinor > 0 },
  ];
  const readyCount = readinessChecks.filter((c) => c.ready).length;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Link
              href={`/stores/${storeSlug}/products`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors w-fit"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver al catálogo</span>
            </Link>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              {isEditing ? (
                initialProduct.title
              ) : (
                <>
                  Nueva pieza de{" "}
                  <span className="font-editorial italic font-normal text-[#7FE0F5]">
                    catálogo
                  </span>
                </>
              )}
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
                const dotColor =
                  st === "ACTIVE"
                    ? "bg-[#5CE0A8]"
                    : st === "DRAFT"
                      ? "bg-[#F6D4B5]"
                      : "bg-[#F9978F]";
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={active}
                    onClick={() => setStatus(st)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-white text-[#161A1C] font-bold shadow-xs"
                        : "text-[#98A2A6] hover:text-white",
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", dotColor)} aria-hidden="true" />
                    <span>{labels[st]}</span>
                  </button>
                );
              })}
            </div>

            {canEdit ? (
              <Button
                type="button"
                variant="teal"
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
        {/* Left 7-Column Art-Directed Studio Composer */}
        <section className="split-card overflow-hidden xl:col-span-7 flex flex-col">
          {/* Segmented Chapter Bar + Live Readiness Telemetry */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--bg-input-well)] px-5 py-3.5 sm:px-7">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "identity", label: "01 Identidad y Tipo", icon: Package2 },
                  {
                    id: "media",
                    label: `02 Galería (${images.length}/${MAX_IMAGES_PER_PRODUCT})`,
                    icon: ImagePlus,
                  },
                  {
                    id: "pricing",
                    label: `03 Precios y Variantes (${variants.length})`,
                    icon: Layers,
                  },
                ] as const
              ).map((tab) => {
                const active = chapter === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChapter(tab.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] transition-colors cursor-pointer",
                      active
                        ? "bg-[var(--bg-header)] text-white font-semibold shadow-xs"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] font-medium",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-[#7FE0F5]" : "text-[var(--text-secondary)]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
              <span
                className={cn(
                  "size-2 rounded-full",
                  readyCount === readinessChecks.length
                    ? "bg-[var(--accent-green)]"
                    : "bg-[#D99B52]",
                )}
                aria-hidden="true"
              />
              <span>
                {readyCount}/{readinessChecks.length} bloques listos
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex flex-col gap-7">
            {chapter === "identity" && (
              <div className="flex flex-col gap-7">
                {/* Tactile Format Selector Cards with Sculpted Medallions */}
                <div className="flex flex-col gap-2.5">
                  <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                    Formato de comercialización
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(
                      [
                        {
                          id: "PHYSICAL",
                          title: "Producto físico",
                          hint: "Control de existencias, variantes y despacho",
                          chips: ["Stock Kardex", "Múltiples SKUs"],
                          icon: Package2,
                        },
                        {
                          id: "DIGITAL",
                          title: "Producto digital",
                          hint: "Archivo privado o enlace seguro tras el pago",
                          chips: ["Descarga protegida", "Stock infinito"],
                          icon: FileKey2,
                        },
                      ] as const
                    ).map((kind) => {
                      const active = productKind === kind.id;
                      const Icon = kind.icon;
                      const isDigital = kind.id === "DIGITAL";
                      return (
                        <button
                          key={kind.id}
                          type="button"
                          disabled={!canEdit}
                          aria-pressed={active}
                          onClick={() => setProductKind(kind.id)}
                          className={cn(
                            "obsidian-pressable rounded-2xl p-4 text-left border transition-colors cursor-pointer flex flex-col gap-3",
                            active
                              ? isDigital
                                ? "border-[#C9853B] bg-[var(--accent-peach-soft)]/70 shadow-xs"
                                : "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/65 shadow-xs"
                              : "border-[var(--border-input)]/70 bg-[var(--bg-input-well)] hover:border-[var(--border-input-hover)]",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={cn(
                                "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                                active
                                  ? "bg-[var(--bg-header)] text-white"
                                  : "bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]",
                              )}
                            >
                              <Icon
                                className={cn(
                                  "size-4.5",
                                  active && isDigital
                                    ? "text-[#F6D4B5]"
                                    : active
                                      ? "text-[#7FE0F5]"
                                      : "",
                                )}
                                aria-hidden="true"
                              />
                            </div>

                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em]",
                                active
                                  ? isDigital
                                    ? "bg-[#8E4F16] text-white"
                                    : "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)]"
                                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-color)]",
                              )}
                            >
                              {active ? (
                                <>
                                  <Check className="size-2.5" aria-hidden="true" />
                                  <span>Activo</span>
                                </>
                              ) : (
                                "Elegir"
                              )}
                            </span>
                          </div>

                          <div>
                            <p className="text-[14px] font-bold text-[var(--text-primary)]">
                              {kind.title}
                            </p>
                            <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] leading-snug">
                              {kind.hint}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {kind.chips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded-md bg-[var(--bg-card)]/90 border border-[var(--border-color)] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[var(--text-secondary)]"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Zone 1: Editorial Identity */}
                <FormSection
                  title="Identidad editorial"
                  description="Encabezado principal visible en tarjetas, catálogo y detalles del comprador."
                  tone="teal"
                >
                  <HairlineField
                    label="Título de la pieza"
                    htmlFor="prod-title"
                    required
                    badge="Principal"
                  >
                    <HairlineInput
                      id="prod-title"
                      inputSize="lg"
                      required
                      disabled={!canEdit}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ej. Lámpara Arquitectónica Akari 04"
                    />
                  </HairlineField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <HairlineField label="Subtítulo editorial" htmlFor="prod-subtitle">
                      <HairlineInput
                        id="prod-subtitle"
                        disabled={!canEdit}
                        leadingIcon={<Sparkles className="size-4" />}
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        placeholder="Edición numerada en aluminio"
                      />
                    </HairlineField>

                    <HairlineField label="Marca / Estudio" htmlFor="prod-brand">
                      <HairlineInput
                        id="prod-brand"
                        disabled={!canEdit}
                        leadingIcon={<Tag className="size-4" />}
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder="Atelier Sur"
                      />
                    </HairlineField>
                  </div>
                </FormSection>

                {/* Zone 2: Classification & URL Well */}
                <FormSection
                  title="Clasificación y enlace público"
                  description="Organiza esta pieza dentro de tu escaparate y define su ruta amigable."
                  tone="ink"
                  surface="inset"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <HairlineField label="Categoría principal" htmlFor="prod-cat">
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

                    <HairlineField
                      label="Slug URL SEO"
                      htmlFor="prod-slug"
                      badge="Auto"
                    >
                      <PrefixedInput
                        id="prod-slug"
                        disabled={!canEdit}
                        leadingIcon={<Globe className="size-3.5 text-[var(--accent-teal)]" />}
                        prefixText="/products/"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder={previewSlug}
                        className="font-mono-tech"
                      />
                    </HairlineField>
                  </div>
                </FormSection>

                {/* Zone 3: Materiality & Copy */}
                <FormSection
                  title="Materialidad y ficha técnica"
                  tone="amber"
                >
                  <HairlineField
                    label="Descripción y materialidad"
                    htmlFor="prod-desc"
                    hint="Detalla dimensiones, materiales, cuidados o el contenido incluido en la compra."
                  >
                    <HairlineTextarea
                      id="prod-desc"
                      rows={4}
                      disabled={!canEdit}
                      maxLength={4000}
                      value={description}
                      onChange={setDescription}
                      placeholder="Detalles técnicos, dimensiones, cuidados o contenido incluido."
                    />
                  </HairlineField>
                </FormSection>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-5">
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    Vista previa sincronizada en tiempo real →
                  </span>
                  <Button
                    type="button"
                    variant="dark-pill"
                    size="sm"
                    onClick={() => setChapter("media")}
                  >
                    <span>Continuar a Galería</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            {chapter === "media" && (
              <div className="flex flex-col gap-7">
                <FormSection
                  title={`Galería de producto (${images.length} / ${MAX_IMAGES_PER_PRODUCT})`}
                  description="Sube fotografías directas o vincula imágenes externas HTTPS."
                  tone="teal"
                  badge={
                    canEdit ? (
                      <label className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-header)] px-3.5 text-[11.5px] font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer">
                        <UploadCloud className="size-3.5 text-[#7FE0F5]" aria-hidden="true" />
                        <span>{uploadingImage ? "Subiendo..." : "Subir archivo"}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif"
                          disabled={uploadingImage}
                          onChange={(e) => void handleUploadImageFile(e)}
                          className="sr-only"
                        />
                      </label>
                    ) : null
                  }
                >
                  {canEdit ? (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1">
                        <PrefixedInput
                          aria-label="Adjuntar imagen por URL externa"
                          prefixText="URL"
                          value={externalImageUrl}
                          onChange={(e) => setExternalImageUrl(e.target.value)}
                          placeholder="https://cdn.tudominio.com/pieza.webp"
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
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-1">
                      {images.map((img, idx) => (
                        <div
                          key={`${img.url}-${idx}`}
                          className={cn(
                            "rounded-2xl border p-2 flex flex-col gap-2",
                            idx === 0
                              ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/35"
                              : "border-[var(--border-color)] bg-[var(--bg-input-well)]",
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.altText || title || "Imagen"}
                            className="h-24 w-full rounded-xl object-cover"
                          />
                          <div className="flex items-center justify-between px-1 text-[10px] font-bold">
                            <span
                              className={cn(
                                idx === 0
                                  ? "rounded-full bg-[var(--bg-header)] px-2 py-0.5 text-white"
                                  : "text-[var(--text-secondary)]",
                              )}
                            >
                              {idx === 0 ? "PORTADA" : `#${idx + 1}`}
                            </span>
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
                    <div className="rounded-2xl border border-dashed border-[var(--border-input-hover)] bg-[var(--bg-input-well)] px-5 py-8 text-center flex flex-col items-center gap-2">
                      <ImagePlus
                        className="size-7 text-[var(--accent-teal)] stroke-[1.5]"
                        aria-hidden="true"
                      />
                      <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Aún no hay fotografías en la galería
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)] max-w-md">
                        Formatos recomendados: WebP, PNG o JPG de hasta 5 MB. La primera lámina encabeza tu escaparate.
                      </p>
                    </div>
                  )}
                </FormSection>

                {productKind === "DIGITAL" ? (
                  <div className="rounded-2xl border border-[#D99B52]/60 bg-[var(--accent-peach-soft)]/55 p-5 sm:p-6 flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#9A5B1F] text-white">
                          <FileKey2 className="size-4.5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="text-[14.5px] font-bold text-[var(--text-primary)]">
                            Entregable digital seguro (CB-03)
                          </h3>
                          <p className="text-[12px] text-[var(--text-secondary)]">
                            Obligatorio para publicar en estado ACTIVE. Resguardado fuera de la carpeta pública.
                          </p>
                        </div>
                      </div>
                      {canEdit ? (
                        <label className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--bg-header)] px-4 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer">
                          <UploadCloud className="size-3.5 text-[#F6D4B5]" aria-hidden="true" />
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
                      <p className="rounded-xl border border-[var(--accent-teal)]/35 bg-[var(--bg-card)] px-3.5 py-2 font-mono-tech text-[12px] font-semibold text-[var(--accent-teal-text)]">
                        Archivo privado vinculado: {digitalAssetKey}
                      </p>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div className="sm:col-span-2">
                        <HairlineField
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

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-5">
                  <Button
                    type="button"
                    variant="architectural"
                    size="sm"
                    onClick={() => setChapter("identity")}
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>Volver a Identidad</span>
                  </Button>
                  <Button
                    type="button"
                    variant="dark-pill"
                    size="sm"
                    onClick={() => setChapter("pricing")}
                  >
                    <span>Continuar a Precios y Variantes</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            {chapter === "pricing" && (
              <div className="flex flex-col gap-7">
                {productKind === "PHYSICAL" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input-well)] p-4">
                    <ArchitecturalToggle
                      checked={trackInventory}
                      onCheckedChange={(v) => canEdit && setTrackInventory(v)}
                      label="Rastrear stock por variante"
                      description="Descuenta existencias en cada orden pagada"
                    />
                    <ArchitecturalToggle
                      checked={allowBackorder}
                      onCheckedChange={(v) => canEdit && setAllowBackorder(v)}
                      label="Permitir venta sin stock"
                      description="Admite pedidos bajo reserva (backorder)"
                    />
                  </div>
                ) : null}

                {/* Option Axes Builder */}
                <FormSection
                  title={`Ejes de variantes (máx. ${MAX_PRODUCT_OPTION_AXES} · hasta ${MAX_VARIANTS_PER_PRODUCT} combinaciones)`}
                  description="Separa valores con coma (ej. Carbón, Arena) y genera combinaciones automáticamente."
                  tone="teal"
                  surface="inset"
                  badge={
                    canEdit ? (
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
                          variant="teal"
                          size="sm"
                          onClick={handleRebuildVariantsFromAxes}
                        >
                          <Layers className="size-3.5" aria-hidden="true" />
                          <span>Generar matriz</span>
                        </Button>
                      </div>
                    ) : null
                  }
                >
                  {optionAxes.length === 0 ? (
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      Producto de variante única. Añade ejes como Color, Talla o Material si necesitas combinar opciones.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {optionAxes.map((axis, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5"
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
                                className="flex size-9 items-center justify-center rounded-lg text-[var(--accent-coral-text)] hover:bg-[var(--accent-coral-soft)] transition-colors cursor-pointer"
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </FormSection>

                {/* Variants Editable Matrix */}
                <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-[12px]">
                    <thead>
                      <tr className="bg-[var(--bg-input-well)] border-b border-[var(--border-color)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                        <th className="py-3 px-3.5">Variante</th>
                        <th className="py-3 px-3">SKU</th>
                        <th className="py-3 px-3">Precio ({currencyCode})</th>
                        <th className="py-3 px-3">Antes</th>
                        <th className="py-3 px-3">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-color)]">
                      {variants.map((v, idx) => (
                        <tr key={`${v.sku}-${idx}`} className="hover:bg-[var(--bg-subtle)]/50">
                          <td className="py-3 px-3.5 font-semibold text-[var(--text-primary)]">
                            {v.title}
                          </td>
                          <td className="py-3 px-3">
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
                              className="studio-control h-9 w-36 rounded-lg px-2.5 font-mono-tech text-[12px] uppercase"
                            />
                          </td>
                          <td className="py-3 px-3">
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
                              className="studio-control h-9 w-28 rounded-lg px-2.5 font-mono-tech text-[12px] tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-3">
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
                              className="studio-control h-9 w-24 rounded-lg px-2.5 font-mono-tech text-[12px] tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-3">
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
                              className="studio-control h-9 w-20 rounded-lg px-2.5 font-mono-tech text-[12px] tabular-nums"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {canEdit ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-5">
                    <Button
                      type="button"
                      variant="architectural"
                      size="sm"
                      onClick={() => setChapter("media")}
                    >
                      <ArrowLeft className="size-3.5" aria-hidden="true" />
                      <span>Volver a Galería</span>
                    </Button>
                    <Button
                      type="submit"
                      variant="teal"
                      disabled={saving || title.trim().length < 2}
                    >
                      <Save className="size-4" aria-hidden="true" />
                      <span>{saving ? "Guardando..." : "Guardar pieza en catálogo"}</span>
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>

        {/* Right 5-Column Framed Storefront Live Showcase */}
        <aside className="split-card-floating overflow-hidden xl:col-span-5 flex flex-col xl:sticky xl:top-24">
          {/* Dark Mini Browser Strip */}
          <div className="flex items-center justify-between gap-3 bg-[var(--bg-header)] px-5 py-3 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span className="size-2 rounded-full bg-[#5CE0A8]" aria-hidden="true" />
              <span className="truncate font-mono-tech text-[11px] text-[#C8D0D4]">
                /{storeSlug}/products/{previewSlug}
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#7FE0F5]">
              {productKind}
            </span>
          </div>

          <div className="p-6 sm:p-7 flex flex-col gap-5">
            <div className="relative flex h-60 w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input-well)]">
              {images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={images[0].url}
                  alt={images[0].altText || title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[var(--text-secondary)]">
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-xs">
                    <ImagePlus className="size-5 text-[var(--accent-teal)] stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <span className="text-[12px] font-medium">Sin portada asignada</span>
                </div>
              )}

              <span className="absolute left-3 top-3 rounded-full bg-[var(--bg-header)]/90 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-white">
                {leadVariant?.sku || "OBS-SKU"}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[var(--accent-teal-text)]">
                {subtitle.trim() || brandName.trim() || "Edición del catálogo"}
              </p>
              <h2
                data-testid="studio-preview-title"
                className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]"
              >
                {title.trim() || "Nueva pieza sin título"}
              </h2>
              {description.trim() ? (
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                  {description}
                </p>
              ) : null}

              <div className="mt-3 flex items-baseline justify-between border-t border-[var(--border-color)] pt-4">
                <span className="rounded-full bg-[var(--bg-input-well)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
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
                    className="font-mono-tech text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums"
                  >
                    {formatMinorForPreview(leadPriceMinor, currencyCode)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </SplitPageFrame>
  );
}
