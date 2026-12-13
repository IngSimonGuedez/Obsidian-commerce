"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calculator, Save } from "lucide-react";
import { toast } from "sonner";
import { simulateJurisdictionalTax } from "@/modules/tenants/tax-simulator";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";
import { CURRENCY_CATALOG } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  FormSection,
  HairlineField,
  HairlineInput,
  PrefixedInput,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

const REGIONAL_TAX_PRESETS = [
  { id: "co", label: "Colombia · IVA 19%", taxLabel: "IVA", bps: 1900, inclusive: true },
  { id: "mx", label: "México · IVA 16%", taxLabel: "IVA", bps: 1600, inclusive: true },
  { id: "pe", label: "Perú · IGV 18%", taxLabel: "IGV", bps: 1800, inclusive: true },
  { id: "cl", label: "Chile · IVA 19%", taxLabel: "IVA", bps: 1900, inclusive: true },
  { id: "ar", label: "Argentina · IVA 21%", taxLabel: "IVA", bps: 2100, inclusive: true },
  { id: "pa", label: "Panamá · ITBMS 7%", taxLabel: "ITBMS", bps: 700, inclusive: false },
  { id: "zero", label: "Exento · 0%", taxLabel: "Exento", bps: 0, inclusive: true },
] as const;

export interface TaxSettingsViewProps {
  initialData: StoreSettingsView;
}

/**
 * `#067` Split Enterprise Jurisdictional Taxes & Live Money Simulator
 */
export function TaxSettingsView({ initialData }: TaxSettingsViewProps) {
  const router = useRouter();
  const canEdit =
    initialData.role === "OWNER" || initialData.role === "ADMIN";
  const currencyCode = initialData.store.defaultCurrencyCode;
  const currencyDef = CURRENCY_CATALOG[currencyCode];

  const [taxLabel, setTaxLabel] = useState(initialData.settings.taxLabel);
  const [ratePercentInput, setRatePercentInput] = useState(
    (initialData.settings.taxRateBasisPoints / 100).toString(),
  );
  const [taxInclusive, setTaxInclusive] = useState(
    initialData.settings.taxInclusive,
  );
  const [sampleMajorInput, setSampleMajorInput] = useState(
    currencyDef.minorUnits === 0 ? "15990" : "100.00",
  );
  const [saving, setSaving] = useState(false);

  const parsedBps = useMemo(() => {
    const num = Number(ratePercentInput);
    if (Number.isNaN(num) || num < 0) return 0;
    if (num > 100) return 10000;
    return Math.round(num * 100);
  }, [ratePercentInput]);

  const simulation = useMemo(() => {
    const parsedMajor = Number(sampleMajorInput);
    const safeMajor = Number.isFinite(parsedMajor) && parsedMajor >= 0 ? parsedMajor : 0;
    const sampleMinor = Math.round(safeMajor * 10 ** currencyDef.minorUnits);

    return simulateJurisdictionalTax({
      sampleAmountMinor: sampleMinor,
      currencyCode,
      taxRateBasisPoints: parsedBps,
      taxInclusive,
    });
  }, [currencyCode, currencyDef.minorUnits, parsedBps, sampleMajorInput, taxInclusive]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    setSaving(true);
    try {
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/settings/taxes`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taxLabel,
            taxRateBasisPoints: parsedBps,
            taxInclusive,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data.error?.message ?? "No fue posible actualizar la regla tributaria.",
        );
        return;
      }
      toast.success(`Regla ${taxLabel} (${(parsedBps / 100).toFixed(2)}%) guardada.`);
      router.refresh();
    } catch {
      toast.error("Error de red al guardar la configuración tributaria.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-2">
          <Link
            href={`/stores/${initialData.store.slug}/settings/general`}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors w-fit"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Volver a Configuración General</span>
          </Link>
          <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
            Impuestos{" "}
            <span className="font-editorial italic font-normal text-[#D8E2E6]">
              Jurisdiccionales
            </span>
          </h1>
          <p className="text-[13px] text-[#98A2A6] max-w-2xl">
            Configura el impuesto indirecto aplicable a nuevas órdenes con exactitud en puntos básicos (`bps`). Los pedidos históricos conservan la tasa original.
          </p>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Regional LATAM Quick-Apply Pill Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {REGIONAL_TAX_PRESETS.map((preset) => {
            const active =
              taxLabel === preset.taxLabel &&
              parsedBps === preset.bps &&
              taxInclusive === preset.inclusive;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!canEdit}
                onClick={() => {
                  setTaxLabel(preset.taxLabel);
                  setRatePercentInput((preset.bps / 100).toString());
                  setTaxInclusive(preset.inclusive);
                }}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer border",
                  active
                    ? "border-[var(--bg-header)] bg-[var(--bg-header)] text-white shadow-xs"
                    : "border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-input-hover)] hover:text-[var(--text-primary)]",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left 6-Col Tax Rule Card */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="split-card lg:col-span-6 p-6 sm:p-8 flex flex-col gap-6"
          >
            <FormSection
              title="Regla fiscal activa"
              description={`Persistencia exacta: ${parsedBps} bps (${(parsedBps / 100).toFixed(2)}%) sin deriva de punto flotante.`}
              tone="teal"
              badge={
                <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  {parsedBps} bps
                </span>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <HairlineField
                  label="Denominación del impuesto"
                  htmlFor="tax-label-input"
                  badge="IVA / IGV / ITBMS"
                >
                  <HairlineInput
                    id="tax-label-input"
                    name="taxLabel"
                    value={taxLabel}
                    disabled={!canEdit}
                    onChange={(e) => setTaxLabel(e.target.value)}
                    placeholder="IVA…"
                    autoComplete="off"
                    required
                  />
                </HairlineField>

                <HairlineField label="Tasa porcentual" htmlFor="tax-rate-input">
                  <PrefixedInput
                    id="tax-rate-input"
                    name="taxRatePercent"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step="0.01"
                    suffixText="%"
                    value={ratePercentInput}
                    disabled={!canEdit}
                    onChange={(e) => setRatePercentInput(e.target.value)}
                    className="font-mono-tech tabular-nums"
                    required
                  />
                </HairlineField>
              </div>

              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-input-well)] p-4 flex flex-col gap-2">
                <ArchitecturalToggle
                  checked={taxInclusive}
                  onCheckedChange={(next) => {
                    if (canEdit) setTaxInclusive(next);
                  }}
                  label={
                    taxInclusive
                      ? "Impuesto incluido en el precio publicado del catálogo"
                      : "Impuesto adicionado por separado durante el checkout"
                  }
                  description="Aplica al instante a órdenes nuevas sin alterar pedidos históricos"
                />
              </div>
            </FormSection>

            {canEdit ? (
              <div className="flex justify-end pt-1">
                <Button variant="teal" type="submit" disabled={saving}>
                  <Save className="size-4" aria-hidden="true" />
                  <span>{saving ? "Aplicando…" : "Guardar regla tributaria"}</span>
                </Button>
              </div>
            ) : null}
          </form>

          {/* Right 6-Col Live Money Simulator Card */}
          <section
            aria-label="Simulador contable de impuestos"
            className="split-card lg:col-span-6 p-6 sm:p-8 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                  <Calculator className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                    Simulador de liquidación ({currencyCode})
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Aritmética entera `Money` · {currencyDef.minorUnits} decimales
                  </p>
                </div>
              </div>
            </div>

            <HairlineField
              label={`Precio de muestra en catálogo (${currencyCode})`}
              htmlFor="tax-sample-price"
            >
              <HairlineInput
                id="tax-sample-price"
                name="samplePrice"
                type="number"
                inputMode="decimal"
                min={0}
                step={currencyDef.minorUnits === 0 ? "1" : "0.01"}
                value={sampleMajorInput}
                onChange={(e) => setSampleMajorInput(e.target.value)}
                className="font-mono-tech tabular-nums"
              />
            </HairlineField>

            {/* Visual Proportional Net vs Tax Split Bar */}
            {(() => {
              const gross = Math.max(1, simulation.grossMinor);
              const netPct =
                simulation.grossMinor > 0
                  ? Math.round((simulation.netMinor / gross) * 1000) / 10
                  : 100;
              const taxPct =
                simulation.grossMinor > 0
                  ? Math.max(0, Math.round((100 - netPct) * 10) / 10)
                  : 0;
              return (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent-teal-text)]">
                      <span className="size-2 rounded-full bg-[var(--accent-teal)]" />
                      Ingreso neto comercio ({netPct}%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent-peach-text)]">
                      <span className="size-2 rounded-full bg-[#D99B52]" />
                      {taxLabel || "Impuesto"} ({taxPct}%)
                    </span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-color)]">
                    <div
                      style={{ width: `${netPct}%` }}
                      className="h-full rounded-l-full bg-[var(--accent-teal)] transition-all duration-300"
                    />
                    {taxPct > 0 ? (
                      <div
                        style={{ width: `${taxPct}%` }}
                        className="h-full rounded-r-full bg-[#D99B52] transition-all duration-300"
                      />
                    ) : null}
                  </div>
                </div>
              );
            })()}

            <dl className="flex flex-col gap-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-5 text-[14px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-secondary)]">Base imponible neta</dt>
                <dd
                  data-testid="tax-sim-net"
                  className="font-mono-tech font-semibold text-[var(--text-primary)] tabular-nums"
                >
                  {simulation.netFormatted}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-secondary)]">
                  {taxLabel || "Impuesto"} ({(parsedBps / 100).toFixed(2)}%)
                </dt>
                <dd
                  data-testid="tax-sim-tax"
                  className="font-mono-tech font-semibold text-[var(--accent-peach-text)] tabular-nums"
                >
                  {simulation.taxFormatted}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-[var(--border-color)] pt-3.5">
                <dt className="font-bold text-[var(--text-primary)]">
                  Total cobrado al comprador
                </dt>
                <dd
                  data-testid="tax-sim-gross"
                  className="font-mono-tech text-[22px] font-bold text-[var(--accent-teal-text)] tabular-nums"
                >
                  {simulation.grossFormatted}
                </dd>
              </div>
            </dl>

            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
              Modo activo:{" "}
              <strong className="text-[var(--text-primary)]">
                {taxInclusive
                  ? "Precio catálogo ya contiene el impuesto"
                  : "Impuesto sumado sobre el precio en checkout"}
              </strong>
            </p>
          </section>
        </div>
      </div>
    </SplitPageFrame>
  );
}
