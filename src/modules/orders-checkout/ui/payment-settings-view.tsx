"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Landmark, Save, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";
import type {
  PaymentConfigMode,
  PaymentProviderCode,
} from "@/shared/db/schema";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  FormSection,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface EditablePaymentConfig {
  provider: PaymentProviderCode;
  isEnabled: boolean;
  mode: PaymentConfigMode;
  displayName: string;
  publicKey: string;
  instructions: string;
}

export interface PaymentSettingsViewProps {
  initialData: {
    readonly store: {
      readonly id: string;
      readonly slug: string;
      readonly name: string;
      readonly currencyCode: string;
      readonly countryCode: string;
    };
    readonly role: string;
    readonly platformFeePercent: number;
    readonly configs: ReadonlyArray<{
      readonly id: string;
      readonly provider: PaymentProviderCode;
      readonly isEnabled: boolean;
      readonly mode: PaymentConfigMode;
      readonly displayName: string;
      readonly publicKey: string;
      readonly instructions: string;
    }>;
  };
}

function providerIcon(provider: PaymentProviderCode) {
  if (provider === "MERCADO_PAGO") return <Wallet className="size-5" />;
  if (provider === "STRIPE") return <CreditCard className="size-5" />;
  return <Landmark className="size-5" />;
}

/**
 * `#064` Store Payment Gateways Routing Matrix (Stripe, Mercado Pago, Manual Transfer).
 */
export function PaymentSettingsView({ initialData }: PaymentSettingsViewProps) {
  const router = useRouter();
  const canEdit =
    initialData.role === "OWNER" || initialData.role === "ADMIN";

  const [configs, setConfigs] = useState<EditablePaymentConfig[]>(
    initialData.configs.map((c) => ({
      provider: c.provider,
      isEnabled: c.isEnabled,
      mode: c.mode,
      displayName: c.displayName,
      publicKey: c.publicKey,
      instructions: c.instructions,
    })),
  );
  const [saving, setSaving] = useState(false);

  function updateItem(
    provider: PaymentProviderCode,
    patch: Partial<EditablePaymentConfig>,
  ) {
    setConfigs((prev) =>
      prev.map((item) =>
        item.provider === provider ? { ...item, ...patch } : item,
      ),
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/settings/payments`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ configs }),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ?? "No se pudo guardar la configuración de pagos.",
        );
        return;
      }
      toast.success("Métodos de pago actualizados en el checkout.");
      router.refresh();
    } catch {
      toast.error("Error de red al actualizar pasarelas.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8E989C]">
              .09 Configuración Comercial · PaymentProviderAdapter · #064
            </span>
            <h1 className="text-[26px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Pasarelas y métodos de{" "}
              <span className="font-editorial italic font-normal text-[#7FE0F5]">
                cobro
              </span>
            </h1>
          </div>

          {canEdit ? (
            <Button
              variant="teal"
              disabled={saving}
              onClick={handleSave}
            >
              <Save className="size-4" aria-hidden="true" />
              <span>{saving ? "Guardando…" : "Guardar pasarelas"}</span>
            </Button>
          ) : null}
        </div>
      }
      overlapContent={
        <div className="split-card-floating flex flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Política de 0% comisión propia del SaaS garantizada
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Tu tienda liquida el 100% de cada orden en{" "}
                <strong>{initialData.store.currencyCode}</strong> directamente en tus adaptadores activos.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[var(--accent-teal-text)]">
            {configs.filter((c) => c.isEnabled).length} / 3 ACTIVOS EN CHECKOUT
          </span>
        </div>
      }
    >
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {configs.map((cfg) => (
          <section
            key={cfg.provider}
            className="split-card p-6 flex flex-col justify-between gap-6"
          >
            <FormSection
              title={
                cfg.provider === "MERCADO_PAGO"
                  ? "Mercado Pago LATAM"
                  : cfg.provider === "STRIPE"
                    ? "Stripe Internacional"
                    : "Transferencia / Pago Manual"
              }
              description={
                cfg.provider === "MERCADO_PAGO"
                  ? "Tarjetas locales, QR y efectivo asíncrono (OXXO, Efecty, PagoEfectivo)."
                  : cfg.provider === "STRIPE"
                    ? "Cobro global instantáneo Visa, Mastercard y Amex."
                    : "Acreditación verificada manualmente por el comercio en #040."
              }
              tone={cfg.isEnabled ? "teal" : "default"}
              badge={
                <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                  {providerIcon(cfg.provider)}
                </span>
              }
            >
              <ArchitecturalToggle
                checked={cfg.isEnabled}
                onCheckedChange={(checked) =>
                  updateItem(cfg.provider, { isEnabled: checked })
                }
                label={cfg.isEnabled ? "Habilitado en checkout" : "Desactivado"}
              />

              <HairlineField
                label="Nombre visible al comprador"
                htmlFor={`pay-name-${cfg.provider}`}
                required
              >
                <HairlineInput
                  id={`pay-name-${cfg.provider}`}
                  value={cfg.displayName}
                  disabled={!canEdit}
                  onChange={(e) =>
                    updateItem(cfg.provider, { displayName: e.target.value })
                  }
                />
              </HairlineField>

              <HairlineField
                label="Entorno operativo"
                htmlFor={`pay-mode-${cfg.provider}`}
              >
                <HairlineSelect
                  id={`pay-mode-${cfg.provider}`}
                  value={cfg.mode}
                  disabled={!canEdit}
                  onChange={(e) =>
                    updateItem(cfg.provider, {
                      mode: e.target.value as PaymentConfigMode,
                    })
                  }
                  options={[
                    {
                      value: "SANDBOX",
                      label: "Sandbox (Simulador local sin llaves pagas)",
                    },
                    {
                      value: "LIVE",
                      label: "Producción (Llave pública conectada)",
                    },
                  ]}
                />
              </HairlineField>

              {cfg.provider !== "MANUAL_TRANSFER" ? (
                <HairlineField
                  label="Public Key (opcional en Sandbox)"
                  htmlFor={`pay-pk-${cfg.provider}`}
                  badge={cfg.provider}
                >
                  <HairlineInput
                    id={`pay-pk-${cfg.provider}`}
                    value={cfg.publicKey}
                    disabled={!canEdit}
                    onChange={(e) =>
                      updateItem(cfg.provider, { publicKey: e.target.value })
                    }
                    placeholder={
                      cfg.provider === "STRIPE"
                        ? "pk_test_..."
                        : "APP_USR-..."
                    }
                    className="font-mono-tech"
                  />
                </HairlineField>
              ) : null}

              <HairlineField
                label="Instrucciones / Datos bancarios"
                htmlFor={`pay-inst-${cfg.provider}`}
                hint="Se muestran al comprador en #101 y en el recibo #102."
              >
                <HairlineTextarea
                  id={`pay-inst-${cfg.provider}`}
                  rows={3}
                  maxLength={500}
                  disabled={!canEdit}
                  value={cfg.instructions}
                  onChange={(next) =>
                    updateItem(cfg.provider, { instructions: next })
                  }
                />
              </HairlineField>
            </FormSection>
          </section>
        ))}
      </form>
    </SplitPageFrame>
  );
}
