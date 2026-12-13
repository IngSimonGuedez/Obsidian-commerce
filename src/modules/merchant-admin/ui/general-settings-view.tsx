"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Clock, Lock, Mail, Phone, Receipt, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { formatMinorForPreview } from "@/modules/catalog/ui/price-input-utils";
import {
  COUNTRY_COMMERCE_PRESETS,
  findCountryPreset,
} from "@/modules/tenants/country-presets";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { Button, buttonClassName } from "@/shared/ui/button";
import {
  FormSection,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

const COUNTRY_OPTIONS = COUNTRY_COMMERCE_PRESETS.map((c) => ({
  value: c.countryCode,
  label: `${c.countryName} (${c.countryCode})`,
}));

const CURRENCY_OPTIONS = Object.values(CURRENCY_CATALOG).map((c) => ({
  value: c.code,
  label: `${c.code} — ${c.name} (${c.minorUnits} dec.)`,
}));

export interface GeneralSettingsViewProps {
  initialData: StoreSettingsView;
}

/**
 * `#063` Split Enterprise Commercial & Fiscal Settings
 */
export function GeneralSettingsView({ initialData }: GeneralSettingsViewProps) {
  const router = useRouter();
  const canEdit =
    initialData.role === "OWNER" || initialData.role === "ADMIN";
  const currencyLocked = initialData.currencyLocked;

  const [storeName, setStoreName] = useState(initialData.store.name);
  const [legalName, setLegalName] = useState(initialData.settings.legalName);
  const [taxId, setTaxId] = useState(initialData.settings.taxId);
  const [contactEmail, setContactEmail] = useState(
    initialData.settings.contactEmail,
  );
  const [contactPhone, setContactPhone] = useState(
    initialData.settings.contactPhone,
  );
  const [countryCode, setCountryCode] = useState(initialData.store.countryCode);
  const [defaultCurrencyCode, setDefaultCurrencyCode] = useState<CurrencyCode>(
    initialData.store.defaultCurrencyCode,
  );
  const [timezone, setTimezone] = useState(initialData.store.timezone);
  const [fiscalAddress, setFiscalAddress] = useState(
    initialData.settings.fiscalAddress,
  );
  const [city, setCity] = useState(initialData.settings.city);
  const [region, setRegion] = useState(initialData.settings.region);
  const [saving, setSaving] = useState(false);

  const handleCountryChange = (nextCountry: string) => {
    setCountryCode(nextCountry);
    const preset = findCountryPreset(nextCountry);
    setTimezone(preset.timezone);
    if (!currencyLocked) {
      setDefaultCurrencyCode(preset.currencyCode);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    setSaving(true);
    try {
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/settings/general`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storeName,
            legalName,
            taxId,
            contactEmail,
            contactPhone,
            countryCode,
            defaultCurrencyCode,
            timezone,
            fiscalAddress,
            city,
            region,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data.error?.message ?? "No se pudo guardar la configuración general.",
        );
        return;
      }
      toast.success("Configuración comercial y fiscal actualizada.");
      router.refresh();
    } catch {
      toast.error("Error de red al guardar la configuración general.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Configuración · Ajustes Generales (#063)
            </span>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Identidad Comercial{" "}
              <span className="font-editorial italic font-normal text-[#D8E2E6]">
                y Fiscal
              </span>
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-2xl">
              Define los datos legales que encabezan tus comprobantes, la zona horaria operativa y la moneda base del comercio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/stores/${initialData.store.slug}/settings/taxes`}
              className={buttonClassName({ variant: "dark-pill" })}
            >
              <Receipt className="size-3.5" aria-hidden="true" />
              <span>Impuestos (#067)</span>
            </Link>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left 7-Col Clean White Form Card */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="split-card xl:col-span-7 p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--border-color)] pb-4">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <Building2 className="size-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Datos del comercio y jurisdicción
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Campos sincronizados con comprobantes y reloj del panel.
              </p>
            </div>
          </div>

          {!canEdit ? (
            <p
              role="status"
              className="rounded-xl border border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-peach-text)]"
            >
              Tu rol actual ({initialData.role}) tiene acceso de solo lectura sobre la configuración fiscal.
            </p>
          ) : null}

          <FormSection
            title="Identidad comercial y tributaria"
            description="Titular legal visible en encabezados de comprobantes y órdenes."
            tone="teal"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <HairlineField label="Nombre comercial de la tienda" htmlFor="gen-store-name" required>
                <HairlineInput
                  id="gen-store-name"
                  name="storeName"
                  inputSize="lg"
                  value={storeName}
                  disabled={!canEdit}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Casa Andina…"
                  autoComplete="organization"
                  required
                />
              </HairlineField>

              <HairlineField label="Razón social / titular legal" htmlFor="gen-legal-name">
                <HairlineInput
                  id="gen-legal-name"
                  name="legalName"
                  value={legalName}
                  disabled={!canEdit}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="Casa Andina Diseño S.A.S.…"
                  autoComplete="off"
                />
              </HairlineField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <HairlineField
                label="Identificación tributaria"
                htmlFor="gen-tax-id"
                badge="NIT / RFC / RUC"
              >
                <HairlineInput
                  id="gen-tax-id"
                  name="taxId"
                  value={taxId}
                  disabled={!canEdit}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="901.442.810-4…"
                  spellCheck={false}
                  autoComplete="off"
                  className="font-mono-tech"
                />
              </HairlineField>

              <HairlineField label="Correo de atención comercial" htmlFor="gen-contact-email">
                <HairlineInput
                  id="gen-contact-email"
                  name="contactEmail"
                  type="email"
                  leadingIcon={<Mail className="size-4" />}
                  value={contactEmail}
                  disabled={!canEdit}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="hola@tucomercio.com…"
                  spellCheck={false}
                  autoComplete="email"
                />
              </HairlineField>

              <HairlineField label="Teléfono comercial" htmlFor="gen-contact-phone">
                <HairlineInput
                  id="gen-contact-phone"
                  name="contactPhone"
                  type="tel"
                  leadingIcon={<Phone className="size-4" />}
                  value={contactPhone}
                  disabled={!canEdit}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+57 310 555 0192…"
                  autoComplete="tel"
                />
              </HairlineField>
            </div>
          </FormSection>

          <FormSection
            title="Jurisdicción, moneda y reloj operativo"
            description="Determina formato ISO 4217 de precios y huso horario de auditoría."
            tone="ink"
            surface="inset"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <HairlineField label="País de operación" htmlFor="gen-country">
                <HairlineSelect
                  id="gen-country"
                  name="countryCode"
                  value={countryCode}
                  disabled={!canEdit}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  options={COUNTRY_OPTIONS}
                />
              </HairlineField>

              <HairlineField
                label="Moneda base ISO 4217"
                htmlFor="gen-currency"
                badge={currencyLocked ? "Bloqueada" : "ISO 4217"}
              >
                <HairlineSelect
                  id="gen-currency"
                  name="defaultCurrencyCode"
                  value={defaultCurrencyCode}
                  disabled={!canEdit || currencyLocked}
                  aria-disabled={!canEdit || currencyLocked}
                  onChange={(e) =>
                    setDefaultCurrencyCode(e.target.value as CurrencyCode)
                  }
                  options={CURRENCY_OPTIONS}
                />
              </HairlineField>

              <HairlineField label="Zona horaria IANA" htmlFor="gen-timezone">
                <HairlineInput
                  id="gen-timezone"
                  name="timezone"
                  value={timezone}
                  disabled={!canEdit}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="America/Bogota…"
                  spellCheck={false}
                  autoComplete="off"
                  className="font-mono-tech"
                />
              </HairlineField>
            </div>

            {currencyLocked ? (
              <div
                role="note"
                className="flex items-start gap-3 rounded-xl border border-[var(--accent-coral)]/35 bg-[var(--accent-coral-soft)] px-4 py-3.5 text-[12px] text-[var(--text-primary)]"
              >
                <Lock
                  className="mt-0.5 size-4 shrink-0 text-[var(--accent-coral-text)]"
                  aria-hidden="true"
                />
                <p>
                  Moneda base bloqueada en{" "}
                  <strong className="font-mono-tech">
                    {initialData.store.defaultCurrencyCode}
                  </strong>{" "}
                  porque el comercio ya registra{" "}
                  <span className="font-mono-tech tabular-nums font-semibold">
                    {initialData.store.paidOrdersCount}
                  </span>{" "}
                  pedido(s) pagado(s). Esto protege la integridad histórica contable hasta activar multimoneda en Fase 2.
                </p>
              </div>
            ) : null}
          </FormSection>

          <FormSection title="Domicilio fiscal" tone="amber">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <HairlineField label="Ciudad" htmlFor="gen-city">
                <HairlineInput
                  id="gen-city"
                  name="city"
                  value={city}
                  disabled={!canEdit}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bogotá…"
                  autoComplete="address-level2"
                />
              </HairlineField>

              <HairlineField label="Estado / Departamento / Región" htmlFor="gen-region">
                <HairlineInput
                  id="gen-region"
                  name="region"
                  value={region}
                  disabled={!canEdit}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Cundinamarca…"
                  autoComplete="address-level1"
                />
              </HairlineField>
            </div>

            <HairlineField label="Dirección fiscal completa" htmlFor="gen-address">
              <HairlineTextarea
                id="gen-address"
                value={fiscalAddress}
                disabled={!canEdit}
                onChange={setFiscalAddress}
                maxLength={320}
                placeholder="Calle 85 # 12-44, Oficina 402…"
              />
            </HairlineField>
          </FormSection>

          {canEdit ? (
            <div className="flex justify-end border-t border-[var(--border-color)] pt-5">
              <Button variant="teal" type="submit" disabled={saving}>
                <Save className="size-4" aria-hidden="true" />
                <span>{saving ? "Guardando…" : "Guardar configuración general"}</span>
              </Button>
            </div>
          ) : null}
        </form>

        {/* Right 5-Col Tactile Commercial Invoice Sheet */}
        <aside className="split-card xl:col-span-5 overflow-hidden flex flex-col xl:sticky xl:top-24">
          {/* Dark Charcoal Ink Masthead */}
          <div className="split-hero-surface relative bg-[#161A1C] p-6 text-white flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858E91]">
                VISTA PREVIA FISCAL · SERIE A-0001
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#7FE0F5]">
                <ShieldCheck className="size-3" aria-hidden="true" />
                {countryCode} · {defaultCurrencyCode}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="text-[21px] font-bold tracking-[-0.025em] text-white">
                {storeName || "Marca comercial"}
              </h2>
              <p className="text-[12px] text-[#B0B8BC]">
                {legalName || "Razón social pendiente de registro"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 font-mono-tech text-[11px]">
              <span className="text-[#858E91]">ID Tributario</span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white">
                {taxId || "PENDIENTE"}
              </span>
            </div>
          </div>

          {/* Perforated Tear Seam */}
          <div className="relative flex items-center bg-[var(--bg-card)] px-3">
            <span
              aria-hidden="true"
              className="-ml-5 size-4 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)]"
            />
            <div className="flex-1 border-t border-dashed border-[var(--border-strong)] mx-1" />
            <span
              aria-hidden="true"
              className="-mr-5 size-4 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)]"
            />
          </div>

          {/* Paper Proof Body */}
          <div className="p-6 pt-4 flex flex-col gap-4">
            <dl className="flex flex-col gap-3 text-[12.5px]">
              <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-2.5">
                <dt className="text-[var(--text-secondary)]">Atención al comprador</dt>
                <dd className="text-right font-medium text-[var(--text-primary)] truncate max-w-[200px]">
                  {contactEmail || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-2.5">
                <dt className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>Reloj operativo IANA</span>
                </dt>
                <dd className="text-right font-mono-tech text-[12px] text-[var(--text-primary)]">
                  {timezone}
                </dd>
              </div>
              <div className="flex flex-col gap-1 border-b border-[var(--border-color)] pb-3">
                <dt className="text-[var(--text-secondary)]">Domicilio fiscal impreso</dt>
                <dd className="text-[var(--text-primary)] leading-relaxed">
                  {[fiscalAddress, city, region].filter(Boolean).join(", ") ||
                    "Dirección fiscal aún no especificada."}
                </dd>
              </div>
            </dl>

            {/* Sample Line Item Preview in Active ISO Currency */}
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3.5 flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  Muestra de importe ({defaultCurrencyCode})
                </span>
                <span className="text-[12px] font-medium text-[var(--text-primary)]">
                  1 × Pieza de catálogo
                </span>
              </div>
              <span className="font-mono-tech text-[15px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                {formatMinorForPreview(
                  CURRENCY_CATALOG[defaultCurrencyCode].minorUnits === 0
                    ? 45900
                    : 12500,
                  defaultCurrencyCode,
                )}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </SplitPageFrame>
  );
}
