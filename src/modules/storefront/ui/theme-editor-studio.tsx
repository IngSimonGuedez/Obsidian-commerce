"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  LayoutTemplate,
  Link2,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type {
  MerchantStorefrontThemeState,
  PublicStorefrontProductCard,
  StorefrontPageRecord,
} from "@/modules/storefront/storefront.service";
import {
  STOREFRONT_TEMPLATE_PRESETS,
  evaluateThemeContrast,
  getTemplatePreset,
  type StorefrontFontChoice,
  type StorefrontThemeConfig,
} from "@/modules/storefront/theme-config";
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

type EditorTab = "templates" | "brand" | "hero" | "menus" | "pages" | "seo";

const EDITOR_TABS: readonly {
  id: EditorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "templates", label: "Plantillas", icon: LayoutTemplate },
  { id: "brand", label: "Colores", icon: Palette },
  { id: "hero", label: "Portada", icon: Sparkles },
  { id: "menus", label: "Menús", icon: Link2 },
  { id: "pages", label: "Páginas", icon: FileText },
  { id: "seo", label: "SEO", icon: Globe },
];

const HEADING_FONT_CLASS: Record<StorefrontFontChoice, string> = {
  inter: "font-sans",
  manrope: "font-display",
  "instrument-serif": "font-editorial",
};

export interface ThemeEditorStudioProps {
  initialThemeState: MerchantStorefrontThemeState;
  initialPages: readonly StorefrontPageRecord[];
  previewProducts: readonly PublicStorefrontProductCard[];
  categories: readonly { id: string; name: string; slug: string; productCount: number }[];
  initialTab?: string;
}

/**
 * `#056`–`#062`, `#076` Split Enterprise Live Storefront Editor:
 * - Left panel: Templates (3 presets), Brand Colors + live WCAG 2.1 AA contrast guard (`CB-02`),
 *   Hero & Sections, Navigation Menus, Informational/Legal Pages, and Technical SEO
 * - Right panel: Interactive Desktop/Mobile Live Preview + Draft -> Publish workflow (`RF-01`)
 */
export function ThemeEditorStudio({
  initialThemeState,
  initialPages,
  previewProducts,
  categories,
  initialTab,
}: ThemeEditorStudioProps) {
  const router = useRouter();
  const canEdit =
    initialThemeState.role === "OWNER" || initialThemeState.role === "ADMIN";

  const resolvedInitialTab: EditorTab =
    initialTab === "seo"
      ? "seo"
      : initialTab === "pages"
        ? "pages"
        : initialTab === "brand"
          ? "brand"
          : "templates";

  const [activeTab, setActiveTab] = useState<EditorTab>(resolvedInitialTab);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [draft, setDraft] = useState<StorefrontThemeConfig>(
    initialThemeState.draftConfig,
  );
  const [hasUnpublished, setHasUnpublished] = useState(
    initialThemeState.hasUnpublishedChanges,
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Pages management state (`#059`)
  const [pages, setPages] = useState<StorefrontPageRecord[]>([...initialPages]);
  const [editingPageId, setEditingPageId] = useState<string | null>(
    initialPages[0]?.id ?? null,
  );
  const [pageSlug, setPageSlug] = useState(initialPages[0]?.slug ?? "");
  const [pageTitle, setPageTitle] = useState(initialPages[0]?.title ?? "");
  const [pageBody, setPageBody] = useState(initialPages[0]?.bodyMarkdown ?? "");
  const [pagePublished, setPagePublished] = useState(
    initialPages[0]?.isPublished ?? true,
  );
  const [pageIsSystem, setPageIsSystem] = useState(
    initialPages[0]?.isSystemLegal ?? false,
  );
  const [savingPage, setSavingPage] = useState(false);

  const contrastWarnings = useMemo(
    () => evaluateThemeContrast(draft.palette),
    [draft.palette],
  );

  const selectPageForEdit = (page: StorefrontPageRecord) => {
    setEditingPageId(page.id);
    setPageSlug(page.slug);
    setPageTitle(page.title);
    setPageBody(page.bodyMarkdown);
    setPagePublished(page.isPublished);
    setPageIsSystem(page.isSystemLegal);
  };

  const startNewPage = () => {
    setEditingPageId(null);
    setPageSlug("");
    setPageTitle("");
    setPageBody("");
    setPagePublished(true);
    setPageIsSystem(false);
  };

  const applyTemplatePreset = (templateId: string) => {
    const preset = getTemplatePreset(templateId);
    setDraft((prev) => ({
      ...prev,
      templateId: preset.id,
      palette: { ...preset.defaultPalette },
      typography: {
        headingFont: preset.defaultHeadingFont,
        bodyFont: preset.defaultBodyFont,
      },
      hero: {
        ...prev.hero,
        alignment: preset.defaultHeroAlignment,
      },
    }));
    setHasUnpublished(true);
  };

  const handleSaveDraft = async () => {
    if (!canEdit) return;
    setSavingDraft(true);
    try {
      const res = await fetch(
        `/api/stores/${initialThemeState.storeSlug}/storefront/theme`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo guardar el borrador.");
        return;
      }
      setHasUnpublished(true);
      toast.success("Borrador guardado. Tu tienda pública no se modificará hasta publicar.");
      router.refresh();
    } catch {
      toast.error("Error de red al guardar el borrador.");
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublishOrDiscard = async (action: "publish" | "discard") => {
    if (!canEdit) return;
    setPublishing(true);
    try {
      if (action === "publish") {
        // Save latest in-memory draft before publishing so nothing is lost
        const saveRes = await fetch(
          `/api/stores/${initialThemeState.storeSlug}/storefront/theme`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(draft),
          },
        );
        if (!saveRes.ok) {
          const err = await saveRes.json();
          toast.error(err.error?.message ?? "Revisa los campos antes de publicar.");
          return;
        }
      }

      const res = await fetch(
        `/api/stores/${initialThemeState.storeSlug}/storefront/publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo completar la operación.");
        return;
      }

      setDraft(data.themeState.draftConfig);
      setHasUnpublished(data.themeState.hasUnpublishedChanges);
      toast.success(
        action === "publish"
          ? "Diseño y SEO publicados en tu tienda pública."
          : "Borrador descartado; se restauró la versión publicada.",
      );
      router.refresh();
    } catch {
      toast.error("Error de red al procesar la publicación.");
    } finally {
      setPublishing(false);
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSavingPage(true);
    try {
      const res = await fetch(
        `/api/stores/${initialThemeState.storeSlug}/storefront/pages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingPageId ?? undefined,
            slug: pageSlug,
            title: pageTitle,
            bodyMarkdown: pageBody,
            isPublished: pagePublished,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo guardar la página.");
        return;
      }
      const saved = data.page as StorefrontPageRecord;
      setPages((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [...prev, saved];
      });
      selectPageForEdit(saved);
      toast.success(`Página "/pages/${saved.slug}" guardada.`);
      router.refresh();
    } catch {
      toast.error("Error de red al guardar la página.");
    } finally {
      setSavingPage(false);
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (!canEdit) return;
    try {
      const res = await fetch(
        `/api/stores/${initialThemeState.storeSlug}/storefront/pages/${pageId}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo eliminar la página.");
        return;
      }
      const remaining = pages.filter((p) => p.id !== pageId);
      setPages(remaining);
      if (remaining[0]) selectPageForEdit(remaining[0]);
      else startNewPage();
      toast.success("Página eliminada.");
      router.refresh();
    } catch {
      toast.error("Error de red al eliminar la página.");
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Diseño de Tienda · Editor Visual (#056–#062 · #076)
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]",
                  hasUnpublished
                    ? "bg-[#E97870]/25 text-[#F9A49E]"
                    : "bg-[#0787A4]/25 text-[#5BD2EC]",
                )}
              >
                {hasUnpublished ? "Cambios en borrador" : "Publicado"}
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Editor de Storefront y SEO
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-2xl">
              Personaliza plantilla, paleta de marca, portada, menús, páginas legales y SEO. Todo se guarda en borrador hasta que pulses Publicar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/s/${initialThemeState.storeSlug}`}
              target="_blank"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-4 text-[12px] font-semibold text-[#DCE2E5] hover:text-white transition-colors"
            >
              <span>Ver tienda pública</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>

            {canEdit ? (
              <>
                <Button
                  variant="dark-pill"
                  disabled={savingDraft || publishing}
                  onClick={() => void handleSaveDraft()}
                >
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>{savingDraft ? "Guardando..." : "Guardar borrador"}</span>
                </Button>

                <Button
                  variant="white-pill"
                  disabled={savingDraft || publishing}
                  onClick={() => void handlePublishOrDiscard("publish")}
                >
                  <Upload className="size-3.5" aria-hidden="true" />
                  <span>{publishing ? "Publicando..." : "Publicar cambios"}</span>
                </Button>
              </>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 5-Col Structured Editor Panel */}
        <section className="split-card xl:col-span-5 p-5 sm:p-6 flex flex-col gap-6">
          {/* Chapter Tabs */}
          <div
            role="tablist"
            aria-label="Secciones del editor de tienda"
            className="grid grid-cols-3 sm:grid-cols-6 xl:grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1.5 border border-[var(--border-color)]"
          >
            {EDITOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[12px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--bg-header)] text-white font-semibold shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: TEMPLATES (#057) */}
          {activeTab === "templates" && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  3 Plantillas Oficiales
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  Al elegir una plantilla se actualizan paleta, fuentes y ritmo visual en tu borrador.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                {STOREFRONT_TEMPLATE_PRESETS.map((preset) => {
                  const selected = draft.templateId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!canEdit}
                      aria-pressed={selected}
                      onClick={() => applyTemplatePreset(preset.id)}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-colors cursor-pointer flex flex-col gap-3",
                        selected
                          ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/45"
                          : "border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-bold text-[var(--text-primary)]">
                          {preset.name}
                        </span>
                        {selected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal)] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            <CheckCircle2 className="size-3" aria-hidden="true" />
                            Activa
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        {preset.tagline}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {preset.idealFor}
                        </span>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {[
                            preset.defaultPalette.headerBg,
                            preset.defaultPalette.surfaceBg,
                            preset.defaultPalette.accent,
                          ].map((hex, i) => (
                            <span
                              key={`${preset.id}-${i}`}
                              className="size-4 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: BRAND COLORS & TYPOGRAPHY (#058 + WCAG CB-02) */}
          {activeTab === "brand" && (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Colores y Tipografía
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  El sistema audita automáticamente la legibilidad WCAG 2.1 AA (`4.5:1`) mientras editas.
                </p>
              </div>

              {contrastWarnings.length > 0 ? (
                <div
                  role="alert"
                  data-testid="wcag-contrast-warning"
                  className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--accent-coral-text)]">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                    <span>Advertencia de contraste WCAG AA</span>
                  </div>
                  <ul className="flex flex-col gap-1 text-[12px] text-[var(--accent-coral-text)]">
                    {contrastWarnings.map((w) => (
                      <li key={w.pairLabel}>
                        {w.pairLabel}:{" "}
                        <strong className="font-mono-tech">{w.ratio}:1</strong>{" "}
                        (mínimo recomendado {w.minimum}:1)
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl bg-[var(--accent-teal-soft)] px-4 py-3 text-[12px] font-semibold text-[var(--accent-teal-text)] flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span>Contraste WCAG AA verificado en todos los pares principales.</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {(
                  [
                    { key: "headerBg", label: "Fondo cabecera" },
                    { key: "headerText", label: "Texto cabecera" },
                    { key: "surfaceBg", label: "Fondo tienda" },
                    { key: "textPrimary", label: "Texto principal" },
                    { key: "accent", label: "Color acento / CTA" },
                    { key: "accentText", label: "Texto en botón" },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="flex flex-col gap-1.5">
                    <label
                      htmlFor={`color-${item.key}`}
                      className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
                    >
                      {item.label}
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 h-10">
                      <input
                        id={`color-${item.key}`}
                        type="color"
                        disabled={!canEdit}
                        value={draft.palette[item.key]}
                        onChange={(e) => {
                          const nextVal = e.target.value.toUpperCase();
                          setDraft((prev) => ({
                            ...prev,
                            palette: { ...prev.palette, [item.key]: nextVal },
                          }));
                          setHasUnpublished(true);
                        }}
                        className="size-6 shrink-0 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <input
                        aria-label={`Hex ${item.label}`}
                        disabled={!canEdit}
                        value={draft.palette[item.key]}
                        onChange={(e) => {
                          setDraft((prev) => ({
                            ...prev,
                            palette: {
                              ...prev.palette,
                              [item.key]: e.target.value,
                            },
                          }));
                          setHasUnpublished(true);
                        }}
                        className="w-full bg-transparent font-mono-tech text-[12px] uppercase text-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-color)] pt-4">
                <HairlineField label="Tipografía de titulares" htmlFor="sf-heading-font">
                  <HairlineSelect
                    id="sf-heading-font"
                    disabled={!canEdit}
                    value={draft.typography.headingFont}
                    onChange={(e) => {
                      setDraft((prev) => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          headingFont: e.target.value as StorefrontFontChoice,
                        },
                      }));
                      setHasUnpublished(true);
                    }}
                    options={[
                      { value: "inter", label: "Inter (Limpia moderna)" },
                      { value: "manrope", label: "Manrope (Geométrica)" },
                      { value: "instrument-serif", label: "Instrument Serif (Editorial)" },
                    ]}
                  />
                </HairlineField>

                <HairlineField label="Tipografía de cuerpo" htmlFor="sf-body-font">
                  <HairlineSelect
                    id="sf-body-font"
                    disabled={!canEdit}
                    value={draft.typography.bodyFont}
                    onChange={(e) => {
                      setDraft((prev) => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          bodyFont: e.target.value as "inter" | "manrope",
                        },
                      }));
                      setHasUnpublished(true);
                    }}
                    options={[
                      { value: "inter", label: "Inter" },
                      { value: "manrope", label: "Manrope" },
                    ]}
                  />
                </HairlineField>
              </div>
            </div>
          )}

          {/* TAB 3: HERO & HOME SECTIONS (#056) */}
          {activeTab === "hero" && (
            <div className="flex flex-col gap-5">
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Portada y Secciones
              </h2>

              <HairlineField label="Antetítulo (Eyebrow)" htmlFor="sf-eyebrow">
                <HairlineInput
                  id="sf-eyebrow"
                  disabled={!canEdit}
                  value={draft.hero.eyebrow}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, eyebrow: e.target.value },
                    }));
                    setHasUnpublished(true);
                  }}
                />
              </HairlineField>

              <HairlineField label="Titular principal del Hero" htmlFor="sf-headline">
                <HairlineInput
                  id="sf-headline"
                  disabled={!canEdit}
                  value={draft.hero.headline}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, headline: e.target.value },
                    }));
                    setHasUnpublished(true);
                  }}
                />
              </HairlineField>

              <HairlineField label="Subtítulo descriptivo" htmlFor="sf-subheadline">
                <HairlineTextarea
                  id="sf-subheadline"
                  disabled={!canEdit}
                  maxLength={320}
                  value={draft.hero.subheadline}
                  onChange={(val) => {
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, subheadline: val },
                    }));
                    setHasUnpublished(true);
                  }}
                />
              </HairlineField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <HairlineField label="Texto botón principal" htmlFor="sf-cta-label">
                  <HairlineInput
                    id="sf-cta-label"
                    disabled={!canEdit}
                    value={draft.hero.ctaLabel}
                    onChange={(e) => {
                      setDraft((p) => ({
                        ...p,
                        hero: { ...p.hero, ctaLabel: e.target.value },
                      }));
                      setHasUnpublished(true);
                    }}
                  />
                </HairlineField>

                <HairlineField label="Alineación Hero" htmlFor="sf-alignment">
                  <HairlineSelect
                    id="sf-alignment"
                    disabled={!canEdit}
                    value={draft.hero.alignment}
                    onChange={(e) => {
                      setDraft((p) => ({
                        ...p,
                        hero: {
                          ...p.hero,
                          alignment: e.target.value as "left" | "center",
                        },
                      }));
                      setHasUnpublished(true);
                    }}
                    options={[
                      { value: "left", label: "Izquierda (Editorial)" },
                      { value: "center", label: "Centrado (Boutique)" },
                    ]}
                  />
                </HairlineField>
              </div>

              <div className="border-t border-[var(--border-color)] pt-4 flex flex-col gap-3">
                <ArchitecturalToggle
                  checked={draft.sections.showAnnouncementBar}
                  onCheckedChange={(v) => {
                    if (!canEdit) return;
                    setDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, showAnnouncementBar: v },
                    }));
                    setHasUnpublished(true);
                  }}
                  label="Mostrar barra de anuncio superior"
                />

                {draft.sections.showAnnouncementBar ? (
                  <HairlineInput
                    aria-label="Texto de barra de anuncio"
                    disabled={!canEdit}
                    value={draft.sections.announcementText}
                    onChange={(e) => {
                      setDraft((p) => ({
                        ...p,
                        sections: {
                          ...p.sections,
                          announcementText: e.target.value,
                        },
                      }));
                      setHasUnpublished(true);
                    }}
                  />
                ) : null}

                <ArchitecturalToggle
                  checked={draft.sections.showCategoriesStrip}
                  onCheckedChange={(v) => {
                    if (!canEdit) return;
                    setDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, showCategoriesStrip: v },
                    }));
                    setHasUnpublished(true);
                  }}
                  label="Mostrar barra de categorías"
                />

                <ArchitecturalToggle
                  checked={draft.sections.showFeaturedProducts}
                  onCheckedChange={(v) => {
                    if (!canEdit) return;
                    setDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, showFeaturedProducts: v },
                    }));
                    setHasUnpublished(true);
                  }}
                  label="Mostrar grilla de productos destacados"
                />

                <ArchitecturalToggle
                  checked={draft.sections.showTrustStrip}
                  onCheckedChange={(v) => {
                    if (!canEdit) return;
                    setDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, showTrustStrip: v },
                    }));
                    setHasUnpublished(true);
                  }}
                  label="Mostrar franja de confianza comercial"
                />
              </div>
            </div>
          )}

          {/* TAB 4: MENUS & NAVIGATION (#060) */}
          {activeTab === "menus" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                    Menú de Navegación (#060)
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Enlaces visibles en la cabecera de tu tienda pública (máx. 8).
                  </p>
                </div>
                {canEdit && draft.navigation.length < 8 ? (
                  <Button
                    variant="teal-soft"
                    size="sm"
                    onClick={() => {
                      setDraft((p) => ({
                        ...p,
                        navigation: [
                          ...p.navigation,
                          { label: "Nueva sección", href: "/catalog" },
                        ],
                      }));
                      setHasUnpublished(true);
                    }}
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Añadir</span>
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-col gap-3">
                {draft.navigation.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2.5 items-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-2.5"
                  >
                    <input
                      aria-label={`Etiqueta enlace ${idx + 1}`}
                      disabled={!canEdit}
                      value={item.label}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          navigation: p.navigation.map((n, i) =>
                            i === idx ? { ...n, label: e.target.value } : n,
                          ),
                        }));
                        setHasUnpublished(true);
                      }}
                      className="col-span-5 h-9 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 text-[12px] text-[var(--text-primary)]"
                    />
                    <input
                      aria-label={`Ruta enlace ${idx + 1}`}
                      disabled={!canEdit}
                      value={item.href}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          navigation: p.navigation.map((n, i) =>
                            i === idx ? { ...n, href: e.target.value } : n,
                          ),
                        }));
                        setHasUnpublished(true);
                      }}
                      className="col-span-6 h-9 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 font-mono-tech text-[11px] text-[var(--text-primary)]"
                    />
                    <div className="col-span-1 flex justify-end">
                      {canEdit && draft.navigation.length > 1 ? (
                        <button
                          type="button"
                          aria-label={`Quitar enlace ${idx + 1}`}
                          onClick={() => {
                            setDraft((p) => ({
                              ...p,
                              navigation: p.navigation.filter((_, i) => i !== idx),
                            }));
                            setHasUnpublished(true);
                          }}
                          className="p-1.5 text-[var(--accent-coral-text)] hover:opacity-75 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: INFORMATIONAL & LEGAL PAGES (#059) */}
          {activeTab === "pages" && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Páginas Legales e Informativas (#059)
                </h2>
                {canEdit ? (
                  <Button variant="teal-soft" size="sm" onClick={startNewPage}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Nueva página</span>
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPageForEdit(p)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer",
                      editingPageId === p.id
                        ? "border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white"
                        : "border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    /{p.slug}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => void handleSavePage(e)} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <HairlineField label="Título de la página" htmlFor="pg-title">
                    <HairlineInput
                      id="pg-title"
                      required
                      disabled={!canEdit}
                      value={pageTitle}
                      onChange={(e) => setPageTitle(e.target.value)}
                      placeholder="Ej. Preguntas frecuentes"
                    />
                  </HairlineField>

                  <HairlineField label="Slug URL (/pages/...)" htmlFor="pg-slug">
                    <HairlineInput
                      id="pg-slug"
                      required
                      disabled={!canEdit || pageIsSystem}
                      value={pageSlug}
                      onChange={(e) => setPageSlug(e.target.value)}
                      placeholder="faq"
                      className="font-mono-tech"
                    />
                  </HairlineField>
                </div>

                <HairlineField label="Contenido de la página" htmlFor="pg-body">
                  <HairlineTextarea
                    id="pg-body"
                    disabled={!canEdit}
                    maxLength={12000}
                    value={pageBody}
                    onChange={setPageBody}
                    placeholder="Redacta las políticas, tiempos de envío o historia de tu marca…"
                  />
                </HairlineField>

                <ArchitecturalToggle
                  checked={pagePublished}
                  onCheckedChange={(v) => canEdit && setPagePublished(v)}
                  label="Visible públicamente en el Storefront"
                />

                <div className="flex items-center justify-between gap-3 pt-2">
                  {canEdit && editingPageId && !pageIsSystem ? (
                    <Button
                      type="button"
                      variant="architectural"
                      size="sm"
                      onClick={() => void handleDeletePage(editingPageId)}
                    >
                      <Trash2 className="size-3.5 text-[var(--accent-coral-text)]" aria-hidden="true" />
                      <span>Eliminar</span>
                    </Button>
                  ) : (
                    <span />
                  )}

                  {canEdit ? (
                    <Button type="submit" variant="teal" size="sm" disabled={savingPage}>
                      <Save className="size-3.5" aria-hidden="true" />
                      <span>{savingPage ? "Guardando..." : "Guardar página"}</span>
                    </Button>
                  ) : null}
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: SEO & INDEXING (#076) */}
          {activeTab === "seo" && (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Configuración SEO y Sitemap (#076)
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  Controla cómo aparece tu tienda en Google y redes sociales.
                </p>
              </div>

              <HairlineField label="Título SEO (Meta Title)" htmlFor="seo-title">
                <HairlineInput
                  id="seo-title"
                  disabled={!canEdit}
                  value={draft.seo.metaTitle}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      seo: { ...p.seo, metaTitle: e.target.value },
                    }));
                    setHasUnpublished(true);
                  }}
                />
              </HairlineField>

              <HairlineField label="Meta Descripción" htmlFor="seo-desc">
                <HairlineTextarea
                  id="seo-desc"
                  disabled={!canEdit}
                  maxLength={260}
                  value={draft.seo.metaDescription}
                  onChange={(val) => {
                    setDraft((p) => ({
                      ...p,
                      seo: { ...p.seo, metaDescription: val },
                    }));
                    setHasUnpublished(true);
                  }}
                />
              </HairlineField>

              <HairlineField label="Imagen OpenGraph (URL opcional)" htmlFor="seo-og">
                <HairlineInput
                  id="seo-og"
                  disabled={!canEdit}
                  value={draft.seo.ogImageUrl}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      seo: { ...p.seo, ogImageUrl: e.target.value },
                    }));
                    setHasUnpublished(true);
                  }}
                  placeholder="https://… o /demo-catalog/piece-01.png"
                />
              </HairlineField>

              <ArchitecturalToggle
                checked={draft.seo.allowIndexing}
                onCheckedChange={(v) => {
                  if (!canEdit) return;
                  setDraft((p) => ({
                    ...p,
                    seo: { ...p.seo, allowIndexing: v },
                  }));
                  setHasUnpublished(true);
                }}
                label="Permitir indexación en buscadores (robots.txt)"
              />

              {/* Google SERP Preview */}
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4 flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Vista previa en buscadores
                </span>
                <p className="text-[12px] text-[var(--text-secondary)] font-mono-tech">
                  https://{initialThemeState.storeSlug}.obsidian.app
                </p>
                <p className="text-[15px] font-semibold text-[#1A0DAB]">
                  {draft.seo.metaTitle || initialThemeState.storeName}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)] line-clamp-2">
                  {draft.seo.metaDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                <Link
                  href={`/s/${initialThemeState.storeSlug}/sitemap.xml`}
                  target="_blank"
                  className="font-mono-tech font-semibold text-[var(--accent-teal-text)] hover:underline"
                >
                  sitemap.xml ↗
                </Link>
                <Link
                  href={`/s/${initialThemeState.storeSlug}/robots.txt`}
                  target="_blank"
                  className="font-mono-tech font-semibold text-[var(--accent-teal-text)] hover:underline"
                >
                  robots.txt ↗
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Right 7-Col Live Storefront Preview Frame (#062) */}
        <section
          aria-label="Vista previa en vivo de la tienda"
          className="split-card xl:col-span-7 overflow-hidden xl:sticky xl:top-24"
        >
          {/* Preview Device Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-5 py-3">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5">
                <button
                  type="button"
                  aria-label="Vista escritorio"
                  aria-pressed={viewport === "desktop"}
                  onClick={() => setViewport("desktop")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                    viewport === "desktop"
                      ? "bg-[var(--bg-header)] text-white"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  <Monitor className="size-3.5" aria-hidden="true" />
                  <span>Escritorio</span>
                </button>
                <button
                  type="button"
                  aria-label="Vista móvil"
                  aria-pressed={viewport === "mobile"}
                  onClick={() => setViewport("mobile")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                    viewport === "mobile"
                      ? "bg-[var(--bg-header)] text-white"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  <Smartphone className="size-3.5" aria-hidden="true" />
                  <span>Móvil</span>
                </button>
              </div>
              <span className="hidden sm:inline font-mono-tech text-[11px] text-[var(--text-muted)]">
                /s/{initialThemeState.storeSlug}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasUnpublished && canEdit ? (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handlePublishOrDiscard("discard")}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-coral-text)] cursor-pointer"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span>Descartar</span>
                </button>
              ) : null}
              <Link
                href={`/s/${initialThemeState.storeSlug}?preview=draft`}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-teal-text)] hover:opacity-90"
              >
                <span>Previsualizar en pestaña</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Live Rendered Storefront Canvas */}
          <div className="bg-[var(--bg-page)]/50 p-4 sm:p-6 flex justify-center">
            <div
              data-testid="live-storefront-preview"
              style={{
                backgroundColor: draft.palette.surfaceBg,
                color: draft.palette.textPrimary,
              }}
              className={cn(
                "w-full overflow-hidden rounded-xl border border-black/10 shadow-md transition-all duration-200",
                viewport === "mobile" ? "max-w-[390px]" : "max-w-full",
              )}
            >
              {/* Announcement Bar */}
              {draft.sections.showAnnouncementBar && draft.sections.announcementText ? (
                <div
                  style={{
                    backgroundColor: draft.palette.accent,
                    color: draft.palette.accentText,
                  }}
                  className="px-4 py-1.5 text-center text-[11px] font-medium"
                >
                  {draft.sections.announcementText}
                </div>
              ) : null}

              {/* Storefront Header */}
              <div
                style={{
                  backgroundColor: draft.palette.headerBg,
                  color: draft.palette.headerText,
                }}
                className="px-5 py-4 flex items-center justify-between gap-4"
              >
                <span
                  className={cn(
                    "text-[16px] font-bold tracking-[-0.02em]",
                    HEADING_FONT_CLASS[draft.typography.headingFont],
                  )}
                >
                  {initialThemeState.storeName}
                </span>
                {viewport === "desktop" ? (
                  <div className="flex items-center gap-4 text-[12px] opacity-85">
                    {draft.navigation.slice(0, 5).map((nav, i) => (
                      <span key={i}>{nav.label}</span>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Hero Section */}
              <div
                style={{
                  backgroundColor:
                    draft.templateId === "atelier-split"
                      ? draft.palette.headerBg
                      : draft.palette.surfaceBg,
                  color:
                    draft.templateId === "atelier-split"
                      ? draft.palette.headerText
                      : draft.palette.textPrimary,
                }}
                className={cn(
                  "px-6 py-9 flex flex-col gap-3",
                  draft.hero.alignment === "center"
                    ? "items-center text-center"
                    : "items-start text-left",
                )}
              >
                {draft.hero.eyebrow ? (
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-75"
                  >
                    {draft.hero.eyebrow}
                  </span>
                ) : null}
                <h3
                  className={cn(
                    "text-[24px] sm:text-[28px] font-bold leading-tight tracking-[-0.025em] max-w-lg",
                    HEADING_FONT_CLASS[draft.typography.headingFont],
                  )}
                >
                  {draft.hero.headline}
                </h3>
                <p className="text-[12px] leading-relaxed opacity-80 max-w-md">
                  {draft.hero.subheadline}
                </p>
                <span
                  style={{
                    backgroundColor: draft.palette.accent,
                    color: draft.palette.accentText,
                  }}
                  className="mt-1 inline-flex rounded-full px-5 py-2 text-[12px] font-semibold"
                >
                  {draft.hero.ctaLabel}
                </span>
              </div>

              {/* Categories Strip */}
              {draft.sections.showCategoriesStrip && categories.length > 0 ? (
                <div className="px-6 pt-5 flex flex-wrap gap-2">
                  {categories.slice(0, 5).map((cat) => (
                    <span
                      key={cat.id}
                      style={{
                        backgroundColor: draft.palette.cardBg,
                        color: draft.palette.textPrimary,
                      }}
                      className="rounded-full border border-black/10 px-3 py-1 text-[11px] font-semibold"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
              ) : null}

              {/* Featured Products Preview Grid */}
              {draft.sections.showFeaturedProducts ? (
                <div className="px-6 py-6 flex flex-col gap-3">
                  <h4
                    className={cn(
                      "text-[15px] font-bold",
                      HEADING_FONT_CLASS[draft.typography.headingFont],
                    )}
                  >
                    {draft.sections.featuredTitle}
                  </h4>

                  <div
                    className={cn(
                      "grid gap-3",
                      viewport === "mobile" ? "grid-cols-2" : "grid-cols-3",
                    )}
                  >
                    {(previewProducts.length > 0
                      ? previewProducts.slice(0, viewport === "mobile" ? 4 : 3)
                      : [
                          {
                            id: "demo-1",
                            title: "Pieza de muestra 01",
                            formattedMinPrice: "$89.00",
                            leadImageUrl: null,
                          },
                          {
                            id: "demo-2",
                            title: "Pieza de muestra 02",
                            formattedMinPrice: "$129.00",
                            leadImageUrl: null,
                          },
                          {
                            id: "demo-3",
                            title: "Pieza de muestra 03",
                            formattedMinPrice: "$64.00",
                            leadImageUrl: null,
                          },
                        ]
                    ).map((prod) => (
                      <div
                        key={prod.id}
                        style={{ backgroundColor: draft.palette.cardBg }}
                        className="rounded-xl border border-black/10 overflow-hidden"
                      >
                        <div className="h-24 w-full bg-black/5 overflow-hidden">
                          {prod.leadImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={prod.leadImageUrl}
                              alt={prod.title}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="p-2.5">
                          <p className="text-[11px] font-semibold truncate">
                            {prod.title}
                          </p>
                          <p
                            style={{ color: draft.palette.accent }}
                            className="mt-0.5 text-[12px] font-bold tabular-nums"
                          >
                            {prod.formattedMinPrice}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </SplitPageFrame>
  );
}
