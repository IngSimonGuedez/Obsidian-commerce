"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Lock, Receipt, Save } from "lucide-react";
import { toast } from "sonner";
import {
  COUNTRY_COMMERCE_PRESETS,
  findCountryPreset,
} from "@/modules/tenants/country-presets";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { Button, buttonClassName } from "@/shared/ui/button";
import {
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
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Identidad Comercial y Fiscal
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <HairlineField label="Nombre comercial de la tienda" htmlFor="gen-store-name">
              <HairlineInput
                id="gen-store-name"
                name="storeName"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <HairlineField
              label="Identificación tributaria (NIT / RFC / RUC / RUT)"
              htmlFor="gen-tax-id"
            >
              <HairlineInput
                id="gen-tax-id"
                name="taxId"
                value={taxId}
                disabled={!canEdit}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="NIT 901.442.810-4…"
                spellCheck={false}
                autoComplete="off"
              />
            </HairlineField>

            <HairlineField label="Correo de atención comercial" htmlFor="gen-contact-email">
              <HairlineInput
                id="gen-contact-email"
                name="contactEmail"
                type="email"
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
                value={contactPhone}
                disabled={!canEdit}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+57 310 555 0192…"
                autoComplete="tel"
              />
            </HairlineField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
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

            <HairlineField label="Moneda base ISO 4217" htmlFor="gen-currency">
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
              />
            </HairlineField>
          </div>

          {currencyLocked ? (
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl border border-[var(--accent-coral-soft)] bg-[var(--accent-coral-soft)]/50 px-4 py-3.5 text-[12px] text-[var(--text-primary)]"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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

          {canEdit ? (
            <div className="flex justify-end border-t border-[var(--border-color)] pt-5">
              <Button variant="teal" type="submit" disabled={saving}>
                <Save className="size-4" aria-hidden="true" />
                <span>{saving ? "Guardando…" : "Guardar configuración general"}</span>
              </Button>
            </div>
          ) : null}
        </form>

        {/* Right 5-Col Live Commercial Receipt Dossier Card */}
        <aside className="split-card xl:col-span-5 p-6 sm:p-7 flex flex-col gap-5 xl:sticky xl:top-24">
          <div className="border-b border-[var(--border-color)] pb-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-teal-text)]">
              Vista Previa en Vivo
            </span>
            <h2 className="mt-1 text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Encabezado de comprobante
            </h2>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              Metadatos legales que aparecerán en facturas y recibos enviados a tus compradores.
            </p>
          </div>

          <dl className="flex flex-col gap-3.5 text-[13px]">
            <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-3">
              <dt className="text-[var(--text-secondary)]">Marca pública</dt>
              <dd className="text-right font-semibold text-[var(--text-primary)]">
                {storeName || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-3">
              <dt className="text-[var(--text-secondary)]">Razón social</dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {legalName || "Sin registrar"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-3">
              <dt className="text-[var(--text-secondary)]">Identificación fiscal</dt>
              <dd className="text-right font-mono-tech font-medium text-[var(--text-primary)]">
                {taxId || "Pendiente"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-3">
              <dt className="text-[var(--text-secondary)]">Jurisdicción &amp; Moneda</dt>
              <dd className="text-right font-mono-tech font-bold text-[var(--accent-teal-text)]">
                {countryCode} · {defaultCurrencyCode}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border-color)] pb-3">
              <dt className="text-[var(--text-secondary)]">Reloj operativo</dt>
              <dd className="text-right font-mono-tech text-[var(--text-secondary)]">
                {timezone}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-[var(--text-secondary)]">Domicilio fiscal</dt>
              <dd className="text-[var(--text-primary)] leading-relaxed">
                {[fiscalAddress, city, region].filter(Boolean).join(", ") ||
                  "Dirección fiscal aún no especificada."}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </SplitPageFrame>
  );
}
