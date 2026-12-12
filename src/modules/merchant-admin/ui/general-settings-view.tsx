"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save } from "lucide-react";
import { toast } from "sonner";
import {
  COUNTRY_COMMERCE_PRESETS,
  findCountryPreset,
} from "@/modules/tenants/country-presets";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";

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
 * `#063` Commercial & Fiscal Settings:
 * - Shadow-only Elevated Graphite Form Slab (`7 cols`, zero double border+shadow)
 * - Live Bronze-Framed Fiscal Receipt Dossier (`5 cols`)
 * - Enforces post-first-order base currency lock (`CB-01`) and `STAFF` read-only guard (`CB-03`)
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <header className="max-w-2xl flex flex-col gap-2">
        <h1 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-obsidian-smoke">
          Identidad comercial{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            y domicilio fiscal
          </span>
        </h1>
        <p className="text-sm text-obsidian-secondary">
          Define los datos legales que encabezan tus comprobantes, la zona horaria operativa y la moneda base del comercio.
        </p>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        {/* Left 7-Col Elevated Graphite Form Slab (shadow-only elevation per craft-floor) */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="xl:col-span-7 obsidian-elevated-slab rounded-[16px] p-7 sm:p-9 flex flex-col gap-7"
        >
          {!canEdit ? (
            <p
              role="status"
              className="border border-[var(--frame-amber)] bg-obsidian-deep/70 px-4 py-3 text-xs text-obsidian-amber"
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
            <HairlineField label="Identificación tributaria (NIT / RFC / RUC / RUT)" htmlFor="gen-tax-id">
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
              className="flex items-start gap-3 border border-[var(--frame-amber)] bg-obsidian-deep/75 px-4 py-3 text-xs text-obsidian-secondary"
            >
              <Lock className="mt-0.5 size-4 shrink-0 text-obsidian-amber" aria-hidden="true" />
              <p>
                Moneda base bloqueada en{" "}
                <strong className="font-mono-tech text-obsidian-smoke">
                  {initialData.store.defaultCurrencyCode}
                </strong>{" "}
                porque el comercio ya registra{" "}
                <span className="font-mono-tech tabular-nums">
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
            <div className="flex justify-end pt-2">
              <Button variant="turquoise" type="submit" disabled={saving}>
                <Save className="size-4" aria-hidden="true" />
                <span>{saving ? "Guardando…" : "Guardar configuración general"}</span>
              </Button>
            </div>
          ) : null}
        </form>

        {/* Right 5-Col Live Bronze-Framed Commercial Receipt Dossier */}
        <aside className="xl:col-span-5 border border-[var(--frame-amber)] bg-obsidian-graphite/75 p-7 flex flex-col gap-6">
          <div className="border-b border-[var(--hairline-subtle)] pb-4">
            <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
              Encabezado de{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                comprobante
              </span>
            </h2>
            <p className="mt-1 text-xs text-obsidian-muted">
              Vista previa de los metadatos legales que verán tus compradores.
            </p>
          </div>

          <dl className="flex flex-col gap-4 text-xs">
            <div className="flex justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-3">
              <dt className="text-obsidian-muted">Marca pública</dt>
              <dd className="text-right font-medium text-obsidian-smoke">
                {storeName || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-3">
              <dt className="text-obsidian-muted">Razón social</dt>
              <dd className="text-right text-obsidian-smoke">
                {legalName || "Sin registrar"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-3">
              <dt className="text-obsidian-muted">Identificación fiscal</dt>
              <dd className="text-right font-mono-tech text-obsidian-smoke">
                {taxId || "Pendiente"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-3">
              <dt className="text-obsidian-muted">Jurisdicción &amp; Moneda</dt>
              <dd className="text-right font-mono-tech text-obsidian-turquoise">
                {countryCode} · {defaultCurrencyCode}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-3">
              <dt className="text-obsidian-muted">Reloj operativo</dt>
              <dd className="text-right font-mono-tech text-obsidian-secondary">
                {timezone}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-obsidian-muted">Domicilio fiscal</dt>
              <dd className="text-obsidian-secondary leading-relaxed">
                {[fiscalAddress, city, region].filter(Boolean).join(", ") ||
                  "Dirección fiscal aún no especificada."}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
