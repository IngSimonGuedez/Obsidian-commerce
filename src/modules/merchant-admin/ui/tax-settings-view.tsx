"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { simulateJurisdictionalTax } from "@/modules/tenants/tax-simulator";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";
import { CURRENCY_CATALOG } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  HairlineField,
  HairlineInput,
} from "@/shared/ui/form-controls";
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
 * `#067` Jurisdictional Taxes Workbench:
 * - Regional LATAM quick-presets + exact integer basis-points form
 * - Live `Money.calculateTax()` minor-unit breakdown simulator in the store's ISO 4217 currency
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <header className="max-w-2xl flex flex-col gap-2">
        <h1 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-obsidian-smoke">
          Arquitectura{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            tributaria
          </span>
        </h1>
        <p className="text-sm text-obsidian-secondary">
          Configura el impuesto indirecto aplicable a nuevas órdenes. Los pedidos históricos ya cobrados conservan de forma inmutable la tasa con la que se liquidaron.
        </p>
      </header>

      {/* Regional LATAM Quick-Apply Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline-subtle)] pb-5">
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
                "min-h-8 px-3 text-xs transition-colors cursor-pointer border",
                active
                  ? "border-obsidian-turquoise bg-obsidian-turquoise/15 text-obsidian-smoke font-medium"
                  : "border-[var(--hairline-subtle)] bg-obsidian-deep/65 text-obsidian-secondary hover:text-obsidian-smoke",
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 6-Col Tax Rule Form Slab */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-6 obsidian-elevated-slab rounded-[16px] p-7 sm:p-8 flex flex-col gap-7"
        >
          <HairlineField
            label="Denominación del impuesto (IVA / IGV / ITBMS / ITBIS)"
            htmlFor="tax-label-input"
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

          <HairlineField
            label="Tasa porcentual (%)"
            htmlFor="tax-rate-input"
          >
            <HairlineInput
              id="tax-rate-input"
              name="taxRatePercent"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.01"
              value={ratePercentInput}
              disabled={!canEdit}
              onChange={(e) => setRatePercentInput(e.target.value)}
              className="font-mono-tech tabular-nums"
              required
            />
          </HairlineField>

          <div className="flex flex-col gap-2 border-t border-[var(--hairline-subtle)] pt-4">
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
            />
            <p className="text-xs text-obsidian-muted leading-relaxed">
              Persistencia exacta:{" "}
              <span className="font-mono-tech text-obsidian-secondary tabular-nums">
                {parsedBps} bps
              </span>{" "}
              ({(parsedBps / 100).toFixed(2)}%) sin deriva de punto flotante.
            </p>
          </div>

          {canEdit ? (
            <div className="flex justify-end pt-2">
              <Button variant="turquoise" type="submit" disabled={saving}>
                <Save className="size-4" aria-hidden="true" />
                <span>{saving ? "Aplicando…" : "Guardar regla tributaria"}</span>
              </Button>
            </div>
          ) : null}
        </form>

        {/* Right 6-Col Live Money Arithmetic Ledger */}
        <section
          aria-label="Simulador contable de impuestos"
          className="lg:col-span-6 border border-[var(--frame-amber)] bg-obsidian-graphite/75 p-7 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
            <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
              Simulador de{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                liquidación ({currencyCode})
              </span>
            </h2>
            <span className="font-mono-tech text-xs text-obsidian-muted">
              {currencyDef.minorUnits} decimales
            </span>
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

          <dl className="flex flex-col gap-4 border-t border-[var(--hairline-subtle)] pt-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-obsidian-secondary">Base imponible neta</dt>
              <dd
                data-testid="tax-sim-net"
                className="font-mono-tech text-obsidian-smoke tabular-nums"
              >
                {simulation.netFormatted}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-obsidian-secondary">
                {taxLabel || "Impuesto"} ({(parsedBps / 100).toFixed(2)}%)
              </dt>
              <dd
                data-testid="tax-sim-tax"
                className="font-mono-tech text-obsidian-amber tabular-nums"
              >
                {simulation.taxFormatted}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-[var(--hairline-strong)] pt-4">
              <dt className="font-medium text-obsidian-smoke">
                Total cobrado al comprador
              </dt>
              <dd
                data-testid="tax-sim-gross"
                className="font-mono-tech text-lg text-obsidian-turquoise tabular-nums"
              >
                {simulation.grossFormatted}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
