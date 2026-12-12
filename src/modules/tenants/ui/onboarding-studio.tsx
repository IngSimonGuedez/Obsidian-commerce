"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import {
  COUNTRY_COMMERCE_PRESETS,
  findCountryPreset,
  slugifyStoreName,
} from "@/modules/tenants/country-presets";
import type { ProductFocusType } from "@/shared/db/schema";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";
import { Button } from "@/shared/ui/button";
import { EditorialStepper, type EditorialStep } from "@/shared/ui/editorial-stepper";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
} from "@/shared/ui/form-controls";
import { cn } from "@/shared/lib/cn";

const DRAFT_STORAGE_KEY = "obsidian_onboarding_draft_v1";

const STUDIO_STEPS: EditorialStep[] = [
  {
    id: "identity",
    code: "01",
    label: "Empresa y Tienda",
    editorialHint: "Razón comercial e identificador único",
  },
  {
    id: "region",
    code: "02",
    label: "País y Divisa",
    editorialHint: "Localización LATAM e ISO 4217",
  },
  {
    id: "catalog",
    code: "03",
    label: "Rubro y Oferta",
    editorialHint: "Modelo comercial y tipo de bienes",
  },
  {
    id: "launch",
    code: "04",
    label: "Estética y Operación",
    editorialHint: "Dirección inicial, cobros y envíos",
  },
];

const THEME_DIRECTIONS = [
  {
    id: "obsidian-monolith",
    name: "Monolith Noir",
    note: "Arquitectura oscura, contraste mineral y galería silenciosa",
  },
  {
    id: "atelier-editorial",
    name: "Atelier Editorial",
    note: "Tipografía serif monumental y ritmo de revista impresa",
  },
  {
    id: "industrial-grid",
    name: "Industrial Precision",
    note: "Retícula expuesta de 1px para catálogos técnicos de alto volumen",
  },
] as const;

const PAYMENT_OPTIONS = [
  { id: "mercadopago", label: "Mercado Pago (LATAM)" },
  { id: "stripe", label: "Stripe (Tarjetas Globales)" },
  { id: "bank-transfer", label: "Transferencia / Pago Móvil Verificable" },
] as const;

const SHIPPING_OPTIONS = [
  { id: "national-flat", label: "Tarifa Plana Nacional" },
  { id: "express-courier", label: "Courier Express 24–48h" },
  { id: "studio-pickup", label: "Retiro en Tienda / Showroom" },
] as const;

interface OnboardingDraftState {
  step: number;
  companyName: string;
  storeName: string;
  customSlug: string;
  countryCode: string;
  currencyCode: CurrencyCode;
  timezone: string;
  businessType: string;
  commercialCategory: string;
  productFocus: ProductFocusType;
  themeTemplateId: string;
  paymentMethods: string[];
  shippingMethods: string[];
}

const DEFAULT_DRAFT: OnboardingDraftState = {
  step: 0,
  companyName: "",
  storeName: "",
  customSlug: "",
  countryCode: "MX",
  currencyCode: "MXN",
  timezone: "America/Mexico_City",
  businessType: "Marca propia / D2C",
  commercialCategory: "Diseño, Moda y Objetos",
  productFocus: "PHYSICAL",
  themeTemplateId: "obsidian-monolith",
  paymentMethods: ["mercadopago", "stripe"],
  shippingMethods: ["national-flat"],
};

/**
 * Guided 4-Chapter Store Onboarding Studio (`#027`) with local draft persistence,
 * reactive LATAM country-to-currency/timezone presets, and a 1px bronze Live Blueprint Dossier.
 */
export function OnboardingStudio({
  userEmail,
  emailVerified,
  freeStoresOwnedCount,
  maxFreeStores,
}: {
  userEmail: string;
  emailVerified: boolean;
  freeStoresOwnedCount: number;
  maxFreeStores: number;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<OnboardingDraftState>(DEFAULT_DRAFT);
  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<OnboardingDraftState>;
        setDraft((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore storage parse failures
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota failures
    }
  }, [draft, hydrated]);

  const activeCountryPreset = useMemo(
    () => findCountryPreset(draft.countryCode),
    [draft.countryCode],
  );

  const previewSlug = useMemo(() => {
    const raw = draft.customSlug.trim() || draft.storeName.trim() || "mi-marca";
    return slugifyStoreName(raw);
  }, [draft.customSlug, draft.storeName]);

  const handleCountryChange = (nextCountryCode: string) => {
    const preset = findCountryPreset(nextCountryCode);
    setDraft((prev) => ({
      ...prev,
      countryCode: preset.countryCode,
      currencyCode: preset.currencyCode,
      timezone: preset.timezone,
    }));
  };

  const toggleMultiOption = (
    field: "paymentMethods" | "shippingMethods",
    itemId: string,
  ) => {
    setDraft((prev) => {
      const exists = prev[field].includes(itemId);
      if (exists && prev[field].length === 1) return prev;
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((x) => x !== itemId)
          : [...prev[field], itemId],
      };
    });
  };

  const handleProvisionStore = async () => {
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: draft.companyName || draft.storeName,
          storeName: draft.storeName,
          desiredSlug: draft.customSlug.trim() || undefined,
          countryCode: draft.countryCode,
          defaultCurrencyCode: draft.currencyCode,
          timezone: draft.timezone,
          businessType: draft.businessType,
          commercialCategory: draft.commercialCategory,
          productFocus: draft.productFocus,
          themeTemplateId: draft.themeTemplateId,
          paymentMethods: draft.paymentMethods,
          shippingMethods: draft.shippingMethods,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No se pudo crear la tienda.");
        return;
      }

      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }

      if (data.wasSlugAdjusted) {
        toast.message(`Identificador asignado: ${data.store.slug}`, {
          description: "Se ajustó automáticamente para evitar colisión con otro comercio.",
        });
      } else {
        toast.success(`Tienda "${data.store.name}" aprovisionada en PostgreSQL`);
      }

      router.push(data.nextPath ?? `/stores/${data.store.slug}`);
      router.refresh();
    } catch {
      setErrorMsg("Error de red al aprovisionar la tienda.");
    } finally {
      setSubmitting(false);
    }
  };

  const currencyDef = CURRENCY_CATALOG[draft.currencyCode];

  return (
    <div className="relative min-h-screen px-6 py-8 sm:px-14 sm:py-11 flex flex-col gap-10">
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-3">
            <svg viewBox="0 0 36 36" className="size-7 shrink-0" aria-hidden="true">
              <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
              <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
              <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
            </svg>
            <span className="text-sm font-medium tracking-[-0.02em] text-obsidian-smoke">
              OBSIDIAN · Onboarding
            </span>
          </Link>
          <span className="font-mono-tech text-xs text-obsidian-muted hidden sm:inline">
            / .027
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-obsidian-muted">
          <AtmosphericModeSwitcher variant="compact" />
          <span className="font-mono-tech tabular-nums">
            Cuota Free: {freeStoresOwnedCount} / {maxFreeStores}
          </span>
          <span className="hidden sm:inline">{userEmail}</span>
          <Link href="/stores" className="text-obsidian-turquoise hover:underline">
            Mis tiendas →
          </Link>
        </div>
      </header>

      {/* Editorial Coordinate Stepper */}
      <EditorialStepper
        steps={STUDIO_STEPS}
        activeIndex={draft.step}
        onStepChange={(idx) => setDraft((prev) => ({ ...prev, step: idx }))}
      />

      {/* Asymmetrical 7/5 Architectural Blueprint Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        {/* Left 7-Col Elevated Graphite Configuration Slab */}
        <section className="obsidian-elevated-slab xl:col-span-7 border border-obsidian-blue-gray/75 p-7 sm:p-10 flex flex-col gap-8">
          {errorMsg && (
            <div
              role="alert"
              className="border-l-2 border-obsidian-amber bg-obsidian-deep/85 px-4 py-3 text-xs text-obsidian-smoke"
            >
              {errorMsg}
            </div>
          )}

          {draft.step === 0 && (
            <div className="flex flex-col gap-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-obsidian-smoke">
                  Identidad comercial
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-obsidian-secondary">
                  Define el nombre legal/operativo y el identificador único de tu escaparate.
                </p>
              </div>

              <HairlineField
                index="01"
                label="Nombre de la empresa o estudio"
                htmlFor="onb-company"
              >
                <HairlineInput
                  id="onb-company"
                  value={draft.companyName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, companyName: e.target.value }))
                  }
                  placeholder="Ej. Grupo Andino Diseño S.A.S."
                />
              </HairlineField>

              <HairlineField
                index="02"
                label="Nombre público de la tienda"
                htmlFor="onb-store-name"
              >
                <HairlineInput
                  id="onb-store-name"
                  required
                  value={draft.storeName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, storeName: e.target.value }))
                  }
                  placeholder="Ej. Atelier Norte"
                />
              </HairlineField>

              <HairlineField
                index="03"
                label="Subdominio deseado (opcional · se ajusta si ya existe)"
                htmlFor="onb-slug"
              >
                <HairlineInput
                  id="onb-slug"
                  value={draft.customSlug}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, customSlug: e.target.value }))
                  }
                  placeholder={previewSlug}
                  className="font-mono-tech"
                />
              </HairlineField>
            </div>
          )}

          {draft.step === 1 && (
            <div className="flex flex-col gap-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-obsidian-smoke">
                  País, moneda y huso horario
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-obsidian-secondary">
                  Al elegir tu país preconfiguramos automáticamente su divisa ISO 4217 y zona IANA.
                </p>
              </div>

              <HairlineField index="04" label="País principal de operación" htmlFor="onb-country">
                <HairlineSelect
                  id="onb-country"
                  value={draft.countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  options={COUNTRY_COMMERCE_PRESETS.map((c) => ({
                    value: c.countryCode,
                    label: `${c.countryName} (${c.countryCode}) — ${c.taxLabel}`,
                  }))}
                />
              </HairlineField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
                <HairlineField index="05" label="Moneda base de tienda" htmlFor="onb-currency">
                  <HairlineSelect
                    id="onb-currency"
                    value={draft.currencyCode}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        currencyCode: e.target.value as CurrencyCode,
                      }))
                    }
                    options={Object.values(CURRENCY_CATALOG).map((cur) => ({
                      value: cur.code,
                      label: `${cur.code} · ${cur.name} (${cur.symbol})`,
                    }))}
                  />
                </HairlineField>

                <HairlineField index="06" label="Zona horaria (IANA)" htmlFor="onb-tz">
                  <HairlineInput
                    id="onb-tz"
                    value={draft.timezone}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, timezone: e.target.value }))
                    }
                    className="font-mono-tech"
                  />
                </HairlineField>
              </div>
            </div>
          )}

          {draft.step === 2 && (
            <div className="flex flex-col gap-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-obsidian-smoke">
                  Modelo comercial y catálogo
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-obsidian-secondary">
                  Adapta los módulos iniciales del panel al tipo de productos que venderás.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
                <HairlineField index="07" label="Tipo de negocio" htmlFor="onb-btype">
                  <HairlineSelect
                    id="onb-btype"
                    value={draft.businessType}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, businessType: e.target.value }))
                    }
                    options={[
                      { value: "Marca propia / D2C", label: "Marca propia / D2C" },
                      { value: "Retail multimarca", label: "Retail multimarca" },
                      { value: "Estudio creativo / Digital", label: "Estudio creativo / Digital" },
                      { value: "Distribuidor especializado", label: "Distribuidor especializado" },
                    ]}
                  />
                </HairlineField>

                <HairlineField index="08" label="Categoría comercial" htmlFor="onb-cat">
                  <HairlineSelect
                    id="onb-cat"
                    value={draft.commercialCategory}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        commercialCategory: e.target.value,
                      }))
                    }
                    options={[
                      { value: "Diseño, Moda y Objetos", label: "Diseño, Moda y Objetos" },
                      { value: "Tecnología y Electrónica", label: "Tecnología y Electrónica" },
                      { value: "Hogar, Arquitectura y Mobiliario", label: "Hogar, Arquitectura y Mobiliario" },
                      { value: "Cosmética y Bienestar", label: "Cosmética y Bienestar" },
                      { value: "Software, Cursos y Activos Digitales", label: "Software, Cursos y Activos Digitales" },
                    ]}
                  />
                </HairlineField>
              </div>

              <div className="flex flex-col gap-2.5">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-secondary">
                  09 · Naturaleza de los productos
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: "PHYSICAL", title: "Físicos", sub: "Inventario y despacho" },
                      { id: "DIGITAL", title: "Digitales", sub: "Entrega instantánea" },
                      { id: "HYBRID", title: "Híbrido", sub: "Físicos + descargas" },
                    ] as const
                  ).map((item) => {
                    const active = draft.productFocus === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraft((p) => ({ ...p, productFocus: item.id }))
                        }
                        className={cn(
                          "min-h-16 p-4 text-left border transition-colors cursor-pointer",
                          active
                            ? "border-obsidian-turquoise bg-obsidian-bg text-obsidian-smoke"
                            : "border-obsidian-blue-gray/60 bg-transparent text-obsidian-muted hover:text-obsidian-smoke",
                        )}
                      >
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-obsidian-muted mt-0.5">{item.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {draft.step === 3 && (
            <div className="flex flex-col gap-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-obsidian-smoke">
                  Dirección estética, pagos y entregas
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-obsidian-secondary">
                  Selecciona la composición base de tu tienda pública y tus canales operativos iniciales.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-secondary">
                  Dirección visual inicial del Storefront
                </span>
                <div className="grid grid-cols-1 gap-2.5">
                  {THEME_DIRECTIONS.map((theme) => {
                    const active = draft.themeTemplateId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraft((p) => ({ ...p, themeTemplateId: theme.id }))
                        }
                        className={cn(
                          "flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 text-left border transition-colors cursor-pointer",
                          active
                            ? "border-obsidian-amber bg-obsidian-bg text-obsidian-smoke"
                            : "border-obsidian-blue-gray/60 text-obsidian-secondary hover:text-obsidian-smoke",
                        )}
                      >
                        <span className="text-sm font-medium">{theme.name}</span>
                        <span className="font-editorial italic text-base text-obsidian-amber">
                          {theme.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-secondary">
                    Pasarelas iniciales
                  </span>
                  {PAYMENT_OPTIONS.map((opt) => {
                    const checked = draft.paymentMethods.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleMultiOption("paymentMethods", opt.id)}
                        className={cn(
                          "min-h-11 px-3.5 text-left text-xs border transition-colors cursor-pointer flex items-center justify-between",
                          checked
                            ? "border-obsidian-turquoise bg-obsidian-bg text-obsidian-smoke"
                            : "border-obsidian-blue-gray/50 text-obsidian-muted",
                        )}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono-tech text-[10px]">
                          {checked ? "ACTIVO" : "—"}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-secondary">
                    Logística inicial
                  </span>
                  {SHIPPING_OPTIONS.map((opt) => {
                    const checked = draft.shippingMethods.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleMultiOption("shippingMethods", opt.id)}
                        className={cn(
                          "min-h-11 px-3.5 text-left text-xs border transition-colors cursor-pointer flex items-center justify-between",
                          checked
                            ? "border-obsidian-turquoise bg-obsidian-bg text-obsidian-smoke"
                            : "border-obsidian-blue-gray/50 text-obsidian-muted",
                        )}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono-tech text-[10px]">
                          {checked ? "ACTIVO" : "—"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline-subtle)] pt-6">
            <Button
              variant="architectural"
              disabled={draft.step === 0}
              onClick={() =>
                setDraft((p) => ({ ...p, step: Math.max(0, p.step - 1) }))
              }
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Capítulo anterior</span>
            </Button>

            {draft.step < STUDIO_STEPS.length - 1 ? (
              <Button
                variant="turquoise"
                onClick={() => {
                  if (draft.step === 0 && draft.storeName.trim().length < 2) {
                    setErrorMsg("Ingresa un nombre público para tu tienda antes de avanzar.");
                    return;
                  }
                  setErrorMsg(null);
                  setDraft((p) => ({ ...p, step: p.step + 1 }));
                }}
              >
                <span>Siguiente capítulo</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                variant="turquoise"
                disabled={submitting || draft.storeName.trim().length < 2}
                onClick={() => void handleProvisionStore()}
              >
                <span>
                  {submitting
                    ? "Aprovisionando tienda..."
                    : "Crear arquitectura de tienda"}
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </section>

        {/* Right 5-Col Live Storefront Blueprint Dossier (1px Warm Amber Frame) */}
        <aside className="xl:col-span-5 border border-[var(--frame-amber)] bg-obsidian-deep/85 p-8 flex flex-col justify-between gap-8">
          <div className="flex items-center justify-between border-b border-[var(--hairline-subtle)] pb-4">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-obsidian-amber">
              Plano Vivo del Comercio
            </span>
            <span className="font-mono-tech text-xs text-obsidian-muted">
              {emailVerified ? "LISTA PARA PUBLICAR" : "MODO BORRADOR"}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs text-obsidian-muted">
              {draft.companyName.trim() || "Empresa / Estudio Independiente"}
            </p>
            <h2
              data-testid="onboarding-preview-name"
              className="text-3xl font-light tracking-[-0.03em] text-obsidian-smoke"
            >
              {draft.storeName.trim() || "Nombre de tu Tienda"}
            </h2>
            <p
              data-testid="onboarding-preview-domain"
              className="font-mono-tech text-xs text-obsidian-turquoise"
            >
              {previewSlug}.localhost:3000
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-y-5 gap-x-4 border-t border-b border-[var(--hairline-subtle)] py-6 text-xs">
            <div>
              <dt className="text-obsidian-muted uppercase tracking-[0.12em] text-[10px]">
                Jurisdicción
              </dt>
              <dd className="mt-1 text-obsidian-smoke">
                {activeCountryPreset.countryName} · {activeCountryPreset.taxLabel}
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase tracking-[0.12em] text-[10px]">
                Moneda &amp; Precisión
              </dt>
              <dd
                data-testid="onboarding-preview-currency"
                className="mt-1 font-mono-tech text-obsidian-smoke tabular-nums"
              >
                {currencyDef.code} ({currencyDef.symbol}) · {currencyDef.minorUnits} dec.
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase tracking-[0.12em] text-[10px]">
                Huso Horario
              </dt>
              <dd className="mt-1 font-mono-tech text-obsidian-secondary">
                {draft.timezone}
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase tracking-[0.12em] text-[10px]">
                Oferta &amp; Estética
              </dt>
              <dd className="mt-1 text-obsidian-secondary">
                {draft.productFocus} ·{" "}
                {THEME_DIRECTIONS.find((t) => t.id === draft.themeTemplateId)?.name}
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-obsidian-muted">
            {emailVerified
              ? "Tu correo ya está verificado: la tienda nacerá directamente en estado ACTIVE."
              : "Flujo sin fricción activo: tu tienda se creará al instante en estado BORRADOR y podrás verificar tu correo cuando desees abrirla al público."}
          </p>
        </aside>
      </div>
    </div>
  );
}
