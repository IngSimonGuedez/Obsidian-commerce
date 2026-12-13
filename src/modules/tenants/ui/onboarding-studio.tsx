"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, Globe, ShoppingBag, Store } from "lucide-react";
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
import {
  FormSection,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  PrefixedInput,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

const DRAFT_STORAGE_KEY = "obsidian_onboarding_draft_v1";

const STUDIO_STEPS = [
  { id: "identity", code: "01", label: "Empresa y Tienda" },
  { id: "region", code: "02", label: "País y Divisa" },
  { id: "catalog", code: "03", label: "Rubro y Oferta" },
  { id: "launch", code: "04", label: "Estética y Operación" },
] as const;

const THEME_DIRECTIONS = [
  {
    id: "obsidian-monolith",
    name: "Split Enterprise",
    note: "Cabecera carbón, lienzo blanco limpio y foco absoluto en productos",
  },
  {
    id: "atelier-editorial",
    name: "Atelier Editorial",
    note: "Tipografía expresiva y narrativa de colección boutique",
  },
  {
    id: "industrial-grid",
    name: "Industrial Precision",
    note: "Retícula estructurada para catálogos técnicos de alto volumen",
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
 * Split Enterprise Guided 4-Chapter Store Onboarding Studio (`#027`)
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
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Dark Carbon Top Navbar */}
      <header className="sticky top-0 z-30 h-[76px] bg-[var(--bg-header)] text-white border-b border-[var(--border-dark)]">
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#161A1C]">
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <span
              className="text-[16px] font-bold tracking-[-0.03em] text-white"
              translate="no"
            >
              OBSIDIAN
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <AtmosphericModeSwitcher variant="compact" tone="dark-header" />
            <span className="hidden sm:inline font-mono-tech text-[#98A2A6] tabular-nums">
              Cuota Free: {freeStoresOwnedCount} / {maxFreeStores}
            </span>
            <span className="hidden md:inline text-[#858E91]">{userEmail}</span>
            <Link
              href="/stores"
              className="rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#495256]"
            >
              Mis tiendas →
            </Link>
          </div>
        </div>
      </header>

      <SplitPageFrame
        headerContent={
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                Onboarding Inicial (#027)
              </span>
              <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
                Aprovisiona tu Nueva Tienda
              </h1>
              <p className="text-[13px] text-[#98A2A6] max-w-2xl">
                Configura identidad, país, moneda ISO 4217 y canales operativos en 4 pasos guiados.
              </p>
            </div>

            {/* Clean Stepper Bar inside Dark Header */}
            <nav
              aria-label="Pasos del onboarding"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            >
              {STUDIO_STEPS.map((st, idx) => {
                const active = draft.step === idx;
                const completed = idx < draft.step;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, step: idx }))}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                      active
                        ? "border-white bg-white text-[#171B1D] font-bold"
                        : completed
                          ? "border-[#0787A4]/60 bg-[#0787A4]/20 text-white font-medium"
                          : "border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#98A2A6] hover:text-white",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full font-mono-tech text-[11px] font-bold",
                        active
                          ? "bg-[#161A1C] text-white"
                          : completed
                            ? "bg-[#0787A4] text-white"
                            : "bg-[#2C3336] text-[#98A2A6]",
                      )}
                    >
                      {completed ? <Check className="size-3.5" /> : st.code}
                    </span>
                    <span className="text-[12px] truncate">{st.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        }
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
          {/* Left 7-Col Form Card */}
          <section className="split-card xl:col-span-7 p-6 sm:p-8 flex flex-col gap-7">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)]"
              >
                {errorMsg}
              </div>
            )}

            {draft.step === 0 && (
              <FormSection
                title="Identidad comercial"
                description="Define el nombre legal/operativo y el identificador único de tu escaparate."
                tone="teal"
              >
                <HairlineField
                  label="Nombre de la empresa o estudio"
                  htmlFor="onb-company"
                  badge="Opcional"
                >
                  <HairlineInput
                    id="onb-company"
                    leadingIcon={<Building2 className="size-4" />}
                    value={draft.companyName}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, companyName: e.target.value }))
                    }
                    placeholder="Ej. Grupo Andino Diseño S.A.S."
                  />
                </HairlineField>

                <HairlineField
                  label="Nombre público de la tienda"
                  htmlFor="onb-store-name"
                  required
                >
                  <HairlineInput
                    id="onb-store-name"
                    inputSize="lg"
                    required
                    leadingIcon={<Store className="size-4" />}
                    value={draft.storeName}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, storeName: e.target.value }))
                    }
                    placeholder="Ej. Atelier Norte"
                  />
                </HairlineField>

                <HairlineField
                  label="Subdominio deseado"
                  htmlFor="onb-slug"
                  badge="Auto-ajustable"
                  hint="Tu escaparate vivirá en esta URL desde el primer minuto."
                >
                  <PrefixedInput
                    id="onb-slug"
                    leadingIcon={<Globe className="size-3.5 text-[var(--accent-teal)]" />}
                    prefixText="https://"
                    suffixText=".localhost:3000"
                    value={draft.customSlug}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, customSlug: e.target.value }))
                    }
                    placeholder={previewSlug}
                    className="font-mono-tech"
                  />
                </HairlineField>
              </FormSection>
            )}

            {draft.step === 1 && (
              <FormSection
                title="País, moneda y huso horario"
                description="Al elegir tu país preconfiguramos automáticamente su divisa ISO 4217 y zona IANA."
                tone="ink"
              >
                <HairlineField label="País principal de operación" htmlFor="onb-country" required>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <HairlineField label="Moneda base de tienda" htmlFor="onb-currency" badge="ISO 4217">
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

                  <HairlineField label="Zona horaria (IANA)" htmlFor="onb-tz">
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
              </FormSection>
            )}

            {draft.step === 2 && (
              <FormSection
                title="Modelo comercial y catálogo"
                description="Adapta los módulos iniciales del panel al tipo de productos que venderás."
                tone="amber"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <HairlineField label="Tipo de negocio" htmlFor="onb-btype">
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

                  <HairlineField label="Categoría comercial" htmlFor="onb-cat">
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
                  <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                    Naturaleza de los productos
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
                            "obsidian-pressable rounded-2xl p-4 text-left border transition-colors cursor-pointer",
                            active
                              ? "border-[var(--bg-header)] bg-[var(--bg-header)] text-white shadow-xs"
                              : "border-[var(--border-input)]/80 bg-[var(--bg-input-well)] text-[var(--text-secondary)] hover:border-[var(--border-input-hover)]",
                          )}
                        >
                          <p className={cn("text-[13px] font-bold", active ? "text-white" : "text-[var(--text-primary)]")}>
                            {item.title}
                          </p>
                          <p className={cn("text-[11px] mt-0.5", active ? "text-[#98A2A6]" : "text-[var(--text-secondary)]")}>
                            {item.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </FormSection>
            )}

            {draft.step === 3 && (
              <FormSection
                title="Dirección estética, pagos y entregas"
                description="Selecciona la composición base de tu tienda pública y tus canales operativos iniciales."
                tone="teal"
              >
                <div className="flex flex-col gap-2.5">
                  <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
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
                            "flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl p-4 text-left border transition-colors cursor-pointer",
                            active
                              ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/60"
                              : "border-[var(--border-input)]/80 bg-[var(--bg-input-well)] hover:border-[var(--border-input-hover)]",
                          )}
                        >
                          <span className="text-[14px] font-bold text-[var(--text-primary)]">
                            {theme.name}
                          </span>
                          <span className="text-[12px] text-[var(--text-secondary)]">
                            {theme.note}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)]">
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
                            "min-h-11 rounded-xl px-3.5 text-left text-[12px] border transition-colors cursor-pointer flex items-center justify-between",
                            checked
                              ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/60 text-[var(--text-primary)] font-semibold"
                              : "border-[var(--border-input)]/80 bg-[var(--bg-input-well)] text-[var(--text-secondary)]",
                          )}
                        >
                          <span>{opt.label}</span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold",
                              checked
                                ? "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)]"
                                : "text-[var(--text-secondary)]",
                            )}
                          >
                            {checked ? "ACTIVO" : "—"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)]">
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
                            "min-h-11 rounded-xl px-3.5 text-left text-[12px] border transition-colors cursor-pointer flex items-center justify-between",
                            checked
                              ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/60 text-[var(--text-primary)] font-semibold"
                              : "border-[var(--border-input)]/80 bg-[var(--bg-input-well)] text-[var(--text-secondary)]",
                          )}
                        >
                          <span>{opt.label}</span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold",
                              checked
                                ? "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)]"
                                : "text-[var(--text-secondary)]",
                            )}
                          >
                            {checked ? "ACTIVO" : "—"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </FormSection>
            )}

            {/* Step Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-color)] pt-5">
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
                  variant="teal"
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
                  variant="teal"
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

          {/* Right 5-Col Live Storefront Blueprint Card */}
          <aside className="split-card xl:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6 xl:sticky xl:top-24">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent-teal-text)]">
                Plano Vivo del Comercio
              </span>
              <span className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                {emailVerified ? "LISTA PARA PUBLICAR" : "MODO BORRADOR"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-[12px] text-[var(--text-secondary)]">
                {draft.companyName.trim() || "Empresa / Estudio Independiente"}
              </p>
              <h2
                data-testid="onboarding-preview-name"
                className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)]"
              >
                {draft.storeName.trim() || "Nombre de tu Tienda"}
              </h2>
              <p
                data-testid="onboarding-preview-domain"
                className="font-mono-tech text-[12px] font-semibold text-[var(--accent-teal-text)]"
              >
                {previewSlug}.localhost:3000
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-y-5 gap-x-4 border-t border-b border-[var(--border-color)] py-5 text-[13px]">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Jurisdicción
                </dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">
                  {activeCountryPreset.countryName} · {activeCountryPreset.taxLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Moneda &amp; Precisión
                </dt>
                <dd
                  data-testid="onboarding-preview-currency"
                  className="mt-1 font-mono-tech font-semibold text-[var(--text-primary)] tabular-nums"
                >
                  {currencyDef.code} ({currencyDef.symbol}) · {currencyDef.minorUnits} dec.
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Huso Horario
                </dt>
                <dd className="mt-1 font-mono-tech text-[12px] text-[var(--text-secondary)]">
                  {draft.timezone}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Oferta &amp; Estética
                </dt>
                <dd className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  {draft.productFocus} ·{" "}
                  {THEME_DIRECTIONS.find((t) => t.id === draft.themeTemplateId)?.name}
                </dd>
              </div>
            </dl>

            <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
              {emailVerified
                ? "Tu correo ya está verificado: la tienda nacerá directamente en estado ACTIVE."
                : "Flujo sin fricción activo: tu tienda se creará al instante en estado BORRADOR y podrás verificar tu correo cuando desees abrirla al público."}
            </p>
          </aside>
        </div>
      </SplitPageFrame>
    </div>
  );
}
