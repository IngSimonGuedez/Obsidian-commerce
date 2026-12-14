"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionWorkspacePayload } from "@/modules/billing/billing-saas.service";
import { BillingSubnav } from "@/modules/billing/ui/billing-subnav";
import type { SaasBillingProvider } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface BillingPaymentMethodsViewProps {
  initialData: SubscriptionWorkspacePayload;
}

type CardBrand = "Visa" | "Mastercard" | "Amex" | "Mercado Pago";

export function BillingPaymentMethodsView({
  initialData,
}: BillingPaymentMethodsViewProps) {
  const router = useRouter();
  const [data, setData] = useState<SubscriptionWorkspacePayload>(initialData);

  const [provider, setProvider] =
    useState<SaasBillingProvider>("STRIPE_BILLING");
  const [brand, setBrand] = useState<CardBrand>("Visa");
  const [holderName, setHolderName] = useState<string>(initialData.store.name);
  const [last4, setLast4] = useState<string>("");
  const [expMonth, setExpMonth] = useState<string>("12");
  const [expYear, setExpYear] = useState<string>("2029");
  const [setAsDefault, setSetAsDefault] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [busyMethodId, setBusyMethodId] = useState<string | null>(null);

  const isOwner = data.role === "OWNER";
  const defaultMethod =
    data.paymentMethods.find((m) => m.isDefault) ?? data.paymentMethods[0] ?? null;

  async function handleAddMethod(e: React.FormEvent) {
    e.preventDefault();
    if (!isOwner || submitting) return;

    const cleanLast4 = last4.replace(/\D/g, "").slice(0, 4);
    if (cleanLast4.length !== 4) {
      toast.error("Ingresa exactamente los últimos 4 dígitos de la tarjeta.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/payment-methods`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider,
            holderName: holderName.trim(),
            brand,
            last4: cleanLast4,
            expMonth: Number(expMonth),
            expYear: Number(expYear),
            setAsDefault,
          }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo vincular el medio de pago.",
        );
      }

      setData(payload);
      setLast4("");
      toast.success(`Instrumento ${brand} •••• ${cleanLast4} tokenizado`, {
        description:
          "Guardado en bóveda PCI mediante token opaco sin almacenar PAN ni CVV.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al guardar medio de pago.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetDefault(methodId: string) {
    if (!isOwner || busyMethodId) return;
    setBusyMethodId(methodId);
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/payment-methods/${methodId}`,
        { method: "PATCH" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el medio principal.",
        );
      }
      setData(payload);
      toast.success("Medio de pago principal actualizado");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al actualizar.",
      );
    } finally {
      setBusyMethodId(null);
    }
  }

  async function handleRemove(methodId: string, label: string) {
    if (!isOwner || busyMethodId) return;
    setBusyMethodId(methodId);
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/payment-methods/${methodId}`,
        { method: "DELETE" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo eliminar el medio de pago.",
        );
      }
      setData(payload);
      toast.success(`${label} desvinculado de la tienda`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar.");
    } finally {
      setBusyMethodId(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BillingSubnav
              storeSlug={data.store.slug}
              active="payment-methods"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 py-1 text-[12px] font-medium text-[var(--text-header-muted)]">
              <Lock className="size-3.5 text-[#5CE0A8]" />
              <span>Bóveda PCI-DSS · Cero PAN o CVV en servidor</span>
            </span>
          </div>

          <div>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Métodos de pago de la suscripción
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Administra las tarjetas o cuentas tokenizadas con las que{" "}
              <strong className="font-semibold text-white">
                {data.store.name}
              </strong>{" "}
              liquida sus ciclos SaaS en Stripe Billing o Mercado Pago.
            </p>
          </div>
        </div>
      }
      overlapContent={
        <section
          aria-label="Instrumento principal activo"
          className="split-card-floating px-6 py-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <CreditCard className="size-5" />
            </div>
            <div>
              <p className="text-[14.5px] font-bold text-[var(--text-primary)] tabular-nums">
                {defaultMethod
                  ? `${defaultMethod.brand} •••• ${defaultMethod.last4} · Vence ${String(defaultMethod.expMonth).padStart(2, "0")}/${defaultMethod.expYear}`
                  : "Sin instrumento predeterminado registrado"}
              </p>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                {defaultMethod
                  ? `Titular: ${defaultMethod.holderName} · ${defaultMethod.provider === "MERCADO_PAGO_SUBSCRIPTIONS" ? "Mercado Pago Suscripciones" : "Stripe Billing"}`
                  : "Puedes iniciar una prueba gratuita de 14 días sin tarjeta o vincular un token Sandbox."}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[11.5px] font-semibold text-[var(--text-secondary)] w-fit">
            <CheckCircle2 className="size-3.5 text-[var(--accent-teal)]" />
            <span>
              {isOwner
                ? "Titular autorizado (OWNER)"
                : `Modo lectura (${data.role})`}
            </span>
          </span>
        </section>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Col 7: Saved Tokenized Instruments */}
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Instrumentos tokenizados ({data.paymentMethods.length})
            </h2>
          </div>

          {data.paymentMethods.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <CreditCard className="size-8 text-[var(--text-muted)]" />
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                Ningún medio de pago vinculado todavía
              </p>
              <p className="max-w-sm text-[12.5px] text-[var(--text-secondary)]">
                Utiliza el formulario adjunto para registrar un token de cobro en Stripe Billing o Mercado Pago Suscripciones.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {data.paymentMethods.map((method) => {
                const isBusy = busyMethodId === method.id;
                const label = `${method.brand} •••• ${method.last4}`;
                return (
                  <li
                    key={method.id}
                    className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)] font-mono-tech text-[11px] font-bold">
                        {method.brand.slice(0, 4).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                            {label}
                          </p>
                          {method.isDefault ? (
                            <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--accent-teal-text)]">
                              Principal
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] tabular-nums">
                          Expira {String(method.expMonth).padStart(2, "0")}/
                          {method.expYear} · {method.holderName} ·{" "}
                          {method.provider === "MERCADO_PAGO_SUBSCRIPTIONS"
                            ? "Mercado Pago"
                            : "Stripe Billing"}
                        </p>
                      </div>
                    </div>

                    {isOwner ? (
                      <div className="flex items-center gap-2">
                        {!method.isDefault ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSetDefault(method.id)}
                            className="obsidian-pressable rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                          >
                            Marcar principal
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Eliminar ${label}`}
                          onClick={() => handleRemove(method.id, label)}
                          className="obsidian-pressable inline-flex size-8 items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral-text)] cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Col 5: PCI-Safe Tokenization Form */}
        <section className="split-card lg:col-span-5 p-6">
          <div className="border-b border-[var(--border-color)] pb-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Vincular instrumento tokenizado
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
              Simulación Sandbox PCI-segura: solo almacenamos marca, últimos 4 dígitos y referencia de token opaco.
            </p>
          </div>

          <form onSubmit={handleAddMethod} className="mt-5 flex flex-col gap-4">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="pm-provider"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Pasarela procesadora
              </label>
              <select
                id="pm-provider"
                disabled={!isOwner || submitting}
                value={provider}
                onChange={(e) => {
                  const next = e.target.value as SaasBillingProvider;
                  setProvider(next);
                  if (next === "MERCADO_PAGO_SUBSCRIPTIONS") {
                    setBrand("Mercado Pago");
                  } else if (brand === "Mercado Pago") {
                    setBrand("Visa");
                  }
                }}
                className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
              >
                <option value="STRIPE_BILLING">
                  Stripe Billing (Internacional USD)
                </option>
                <option value="MERCADO_PAGO_SUBSCRIPTIONS">
                  Mercado Pago Suscripciones (LATAM)
                </option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="studio-field flex flex-col gap-1.5">
                <label
                  htmlFor="pm-brand"
                  className="text-[12px] font-semibold text-[var(--text-primary)]"
                >
                  Red / Marca
                </label>
                <select
                  id="pm-brand"
                  disabled={!isOwner || submitting}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value as CardBrand)}
                  className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                >
                  <option value="Visa">Visa</option>
                  <option value="Mastercard">Mastercard</option>
                  <option value="Amex">Amex</option>
                  <option value="Mercado Pago">Mercado Pago</option>
                </select>
              </div>

              <div className="studio-field flex flex-col gap-1.5">
                <label
                  htmlFor="pm-last4"
                  className="text-[12px] font-semibold text-[var(--text-primary)]"
                >
                  Últimos 4 dígitos
                </label>
                <input
                  id="pm-last4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  disabled={!isOwner || submitting}
                  placeholder="4242"
                  value={last4}
                  onChange={(e) =>
                    setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  className="studio-control font-mono-tech h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
                />
              </div>
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="pm-holder"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Nombre del titular o razón social
              </label>
              <input
                id="pm-holder"
                type="text"
                required
                disabled={!isOwner || submitting}
                placeholder="Ej. Empresa Luz del Cielo C.A."
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="studio-field flex flex-col gap-1.5">
                <label
                  htmlFor="pm-exp-month"
                  className="text-[12px] font-semibold text-[var(--text-primary)]"
                >
                  Mes vencimiento
                </label>
                <select
                  id="pm-exp-month"
                  disabled={!isOwner || submitting}
                  value={expMonth}
                  onChange={(e) => setExpMonth(e.target.value)}
                  className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
                >
                  {Array.from({ length: 12 }, (_, idx) => {
                    const m = idx + 1;
                    return (
                      <option key={m} value={m}>
                        {String(m).padStart(2, "0")}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="studio-field flex flex-col gap-1.5">
                <label
                  htmlFor="pm-exp-year"
                  className="text-[12px] font-semibold text-[var(--text-primary)]"
                >
                  Año vencimiento
                </label>
                <select
                  id="pm-exp-year"
                  disabled={!isOwner || submitting}
                  value={expYear}
                  onChange={(e) => setExpYear(e.target.value)}
                  className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
                >
                  {Array.from({ length: 10 }, (_, idx) => {
                    const yr = 2026 + idx;
                    return (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-[12.5px] font-medium text-[var(--text-primary)] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                disabled={!isOwner || submitting}
                checked={setAsDefault}
                onChange={(e) => setSetAsDefault(e.target.checked)}
                className="size-4 rounded accent-[var(--accent-teal)]"
              />
              <span>Definir como método principal de renovación</span>
            </label>

            <button
              type="submit"
              disabled={!isOwner || submitting}
              className={cn(
                "obsidian-pressable mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] hover:brightness-110 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
              )}
            >
              <Plus className="size-4" />
              <span>
                {submitting ? "Tokenizando..." : "Guardar instrumento seguro"}
              </span>
            </button>
          </form>
        </section>
      </div>
    </SplitPageFrame>
  );
}
