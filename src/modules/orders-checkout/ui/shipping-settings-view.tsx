"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageCheck, Plus, Save, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import type { ShippingMethodType } from "@/shared/db/schema";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  FormSection,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  PrefixedInput,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

export interface ShippingMethodRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly methodType: ShippingMethodType;
  readonly flatRateMinor: number;
  readonly flatRateFormatted: string;
  readonly freeOverMinor: number | null;
  readonly freeOverFormatted: string | null;
  readonly estimatedMinDays: number;
  readonly estimatedMaxDays: number;
  readonly isActive: boolean;
}

export interface ShippingSettingsViewProps {
  initialData: {
    readonly store: {
      readonly id: string;
      readonly slug: string;
      readonly name: string;
      readonly currencyCode: CurrencyCode;
    };
    readonly role: string;
    readonly methods: readonly ShippingMethodRow[];
  };
}

/**
 * `#065` Asymmetric 7 / 5 Shipping Tariffs & Free-Shipping Threshold Studio.
 */
export function ShippingSettingsView({
  initialData,
}: ShippingSettingsViewProps) {
  const router = useRouter();
  const canEdit =
    initialData.role === "OWNER" || initialData.role === "ADMIN";
  const currency = CURRENCY_CATALOG[initialData.store.currencyCode];
  const factor = currency.minorUnits === 0 ? 1 : 100;

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [methodType, setMethodType] = useState<ShippingMethodType>("STANDARD");
  const [rateMajor, setRateMajor] = useState("0");
  const [freeOverMajor, setFreeOverMajor] = useState("");
  const [minDays, setMinDays] = useState("2");
  const [maxDays, setMaxDays] = useState("5");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);

  function loadMethodForEdit(m: ShippingMethodRow) {
    setEditingId(m.id);
    setCode(m.code);
    setName(m.name);
    setDescription(m.description);
    setMethodType(m.methodType);
    setRateMajor(String(m.flatRateMinor / factor));
    setFreeOverMajor(
      m.freeOverMinor !== null ? String(m.freeOverMinor / factor) : "",
    );
    setMinDays(String(m.estimatedMinDays));
    setMaxDays(String(m.estimatedMaxDays));
    setIsActive(m.isActive);
  }

  function resetNew() {
    setEditingId(undefined);
    setCode("");
    setName("");
    setDescription("");
    setMethodType("STANDARD");
    setRateMajor("0");
    setFreeOverMajor("");
    setMinDays("2");
    setMaxDays("5");
    setIsActive(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      const flatRateMinor = Math.max(
        0,
        Math.round(Number(rateMajor || "0") * factor),
      );
      const freeOverMinor =
        freeOverMajor.trim() !== ""
          ? Math.max(0, Math.round(Number(freeOverMajor) * factor))
          : null;

      const slugCode =
        code.trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

      const res = await fetch(
        `/api/stores/${initialData.store.slug}/settings/shipping`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingId,
            code: slugCode,
            name,
            description,
            methodType,
            flatRateMinor,
            freeOverMinor,
            estimatedMinDays: Number(minDays) || 1,
            estimatedMaxDays: Number(maxDays) || 3,
            isActive,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ?? "No se pudo guardar la tarifa de envío.",
        );
        return;
      }
      toast.success(
        editingId
          ? "Tarifa de envío actualizada."
          : "Nuevo método de envío registrado.",
      );
      resetNew();
      router.refresh();
    } catch {
      toast.error("Error de red al guardar el método de envío.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(methodId: string) {
    try {
      setBusy(true);
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/settings/shipping/${methodId}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ?? "No se pudo eliminar el método de envío.",
        );
        return;
      }
      toast.success("Método de envío eliminado.");
      if (editingId === methodId) resetNew();
      router.refresh();
    } catch {
      toast.error("Error de red al eliminar tarifa.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8E989C]">
              .09 Configuración Comercial · Logística y Despacho · #065
            </span>
            <h1 className="text-[26px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Tarifas de envío y{" "}
              <span className="font-editorial italic font-normal text-[#7FE0F5]">
                umbrales gratis
              </span>
            </h1>
          </div>

          {editingId ? (
            <Button variant="white-pill" size="sm" onClick={resetNew}>
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Crear nueva tarifa</span>
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Configured Shipping Methods + Digital Rule */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          {initialData.methods.map((m) => (
            <article
              key={m.id}
              className={cn(
                "split-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
                editingId === m.id && "ring-2 ring-[var(--accent-teal)]",
              )}
            >
              <div className="flex items-start gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                  <Truck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[14.5px] font-bold text-[var(--text-primary)]">
                      {m.name}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                        m.isActive
                          ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                      )}
                    >
                      {m.isActive ? "Activo" : "Pausado"}
                    </span>
                  </div>
                  {m.description ? (
                    <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                      {m.description}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--text-secondary)]">
                    <span className="font-mono-tech">
                      {m.estimatedMinDays}–{m.estimatedMaxDays} días hábiles
                    </span>
                    {m.freeOverFormatted ? (
                      <span className="rounded-full bg-[var(--accent-peach-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent-peach-text)]">
                        Envío gratis desde {m.freeOverFormatted}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-[17px] font-bold tabular-nums text-[var(--text-primary)]">
                  {m.flatRateFormatted}
                </span>
                {canEdit ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="architectural"
                      size="sm"
                      onClick={() => loadMethodForEdit(m)}
                    >
                      Editar
                    </Button>
                    {initialData.methods.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        aria-label={`Eliminar ${m.name}`}
                        onClick={() => handleDelete(m.id)}
                      >
                        <Trash2 className="size-4 text-[var(--accent-coral)]" />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          ))}

          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex items-start gap-3.5 text-[12.5px]">
            <PackageCheck className="size-5 shrink-0 text-[var(--accent-teal)] mt-0.5" />
            <div>
              <p className="font-bold text-[var(--text-primary)]">
                Exención automática para productos digitales (CB-03)
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                Cuando el carrito del comprador contiene exclusivamente piezas digitales (PDF, CAD, LUTs o licencias), el checkout omite dirección postal y aplica costo de envío cero automáticamente.
              </p>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Tariff Studio Form */}
        {canEdit ? (
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-5 split-card p-6 flex flex-col gap-5"
          >
            <FormSection
              title={editingId ? "Editar tarifa seleccionada" : "Nueva tarifa de entrega"}
              description={`Valores expresados en ${initialData.store.currencyCode}.`}
              tone="teal"
            >
              <HairlineField label="Nombre del método" htmlFor="ship-name" required>
                <HairlineInput
                  id="ship-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Courier Nacional 48 h"
                />
              </HairlineField>

              <HairlineField label="Modalidad logística" htmlFor="ship-type">
                <HairlineSelect
                  id="ship-type"
                  value={methodType}
                  onChange={(e) =>
                    setMethodType(e.target.value as ShippingMethodType)
                  }
                  options={[
                    { value: "STANDARD", label: "Estándar a domicilio" },
                    { value: "EXPRESS", label: "Express prioritario" },
                    { value: "PICKUP", label: "Retiro en local / showroom ($0)" },
                  ]}
                />
              </HairlineField>

              {methodType !== "PICKUP" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <HairlineField
                    label="Tarifa plana"
                    htmlFor="ship-rate"
                    required
                  >
                    <PrefixedInput
                      id="ship-rate"
                      type="number"
                      step={currency.minorUnits === 0 ? "1" : "0.01"}
                      min="0"
                      prefixText={currency.symbol}
                      suffixText={initialData.store.currencyCode}
                      value={rateMajor}
                      onChange={(e) => setRateMajor(e.target.value)}
                    />
                  </HairlineField>

                  <HairlineField
                    label="Gratis desde (opcional)"
                    htmlFor="ship-free"
                  >
                    <PrefixedInput
                      id="ship-free"
                      type="number"
                      step={currency.minorUnits === 0 ? "1" : "0.01"}
                      min="0"
                      prefixText={currency.symbol}
                      value={freeOverMajor}
                      onChange={(e) => setFreeOverMajor(e.target.value)}
                      placeholder="Sin umbral"
                    />
                  </HairlineField>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-4">
                <HairlineField label="Días mín." htmlFor="ship-min">
                  <HairlineInput
                    id="ship-min"
                    type="number"
                    min="0"
                    max="60"
                    value={minDays}
                    onChange={(e) => setMinDays(e.target.value)}
                  />
                </HairlineField>
                <HairlineField label="Días máx." htmlFor="ship-max">
                  <HairlineInput
                    id="ship-max"
                    type="number"
                    min="0"
                    max="90"
                    value={maxDays}
                    onChange={(e) => setMaxDays(e.target.value)}
                  />
                </HairlineField>
              </div>

              <HairlineField
                label="Descripción breve"
                htmlFor="ship-desc"
              >
                <HairlineInput
                  id="ship-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Entrega asegurada con código de seguimiento."
                />
              </HairlineField>

              <ArchitecturalToggle
                checked={isActive}
                onCheckedChange={setIsActive}
                label="Ofrecer en el checkout público"
              />

              <div className="flex justify-end gap-2 pt-2">
                {editingId ? (
                  <Button variant="architectural" size="sm" onClick={resetNew}>
                    Cancelar edición
                  </Button>
                ) : null}
                <Button variant="teal" size="sm" type="submit" disabled={busy}>
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>
                    {editingId ? "Guardar cambios" : "Agregar tarifa"}
                  </span>
                </Button>
              </div>
            </FormSection>
          </form>
        ) : null}
      </div>
    </SplitPageFrame>
  );
}
