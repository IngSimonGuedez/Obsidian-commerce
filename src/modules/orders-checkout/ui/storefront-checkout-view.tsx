"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  PackageCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import type { AuthenticatedBuyerProfile } from "@/modules/customers/customers.service";
import { useStoreCart } from "@/modules/orders-checkout/cart-store";
import type { PublicCartQuoteResult } from "@/modules/orders-checkout/orders-checkout.service";
import type { SandboxPaymentOutcome } from "@/modules/orders-checkout/payment-adapters";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import type { PaymentProviderCode } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";

export interface StorefrontCheckoutViewProps {
  storeSlug: string;
  defaultCountryCode: string;
  theme: StorefrontThemeConfig;
  initialBuyer: AuthenticatedBuyerProfile | null;
}

/**
 * `#101` High-Conversion Multi-Tenant Checkout View (`/s/[storeSlug]/checkout`).
 * - Supports 1-step Guest Checkout or pre-filled Authenticated Buyer Checkout (`A4`, `RF-03`)
 * - Automatically omits shipping address & physical tariffs for 100% digital carts (`CB-03`)
 * - Revalidates prices/stock server-side with `CB-01` drift recovery
 * - Connects Stripe, Mercado Pago (instant + async LATAM cash voucher `CB-02`), and Manual Transfer
 */
export function StorefrontCheckoutView({
  storeSlug,
  defaultCountryCode,
  theme,
  initialBuyer,
}: StorefrontCheckoutViewProps) {
  const router = useRouter();
  const { lines: storedLines, hydrated, clearCart } = useStoreCart(storeSlug);
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  const [quote, setQuote] = useState<PublicCartQuoteResult | null>(null);
  const [selectedShippingCode, setSelectedShippingCode] = useState<
    string | null
  >(null);
  const [selectedProvider, setSelectedProvider] =
    useState<PaymentProviderCode>("MERCADO_PAGO");
  const [sandboxOutcome, setSandboxOutcome] =
    useState<SandboxPaymentOutcome>("INSTANT_APPROVED");

  const [buyerName, setBuyerName] = useState(initialBuyer?.fullName ?? "");
  const [buyerEmail, setBuyerEmail] = useState(initialBuyer?.email ?? "");
  const [buyerPhone, setBuyerPhone] = useState(initialBuyer?.phone ?? "");
  const [addressLine1, setAddressLine1] = useState(
    initialBuyer?.defaultShippingAddress?.addressLine1 ?? "",
  );
  const [addressLine2, setAddressLine2] = useState(
    initialBuyer?.defaultShippingAddress?.addressLine2 ?? "",
  );
  const [city, setCity] = useState(
    initialBuyer?.defaultShippingAddress?.city ?? "",
  );
  const [region, setRegion] = useState(
    initialBuyer?.defaultShippingAddress?.region ?? "",
  );
  const [postalCode, setPostalCode] = useState(
    initialBuyer?.defaultShippingAddress?.postalCode ?? "",
  );
  const [countryCode, setCountryCode] = useState(
    initialBuyer?.defaultShippingAddress?.countryCode ?? defaultCountryCode,
  );
  const [buyerNotes, setBuyerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorAlert, setErrorAlert] = useState<string | null>(null);

  const fetchQuote = useCallback(
    async (shippingCode?: string | null) => {
      if (storedLines.length === 0) {
        setQuote(null);
        return;
      }
      const res = await fetch(`/api/s/${storeSlug}/checkout/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: storedLines,
          shippingMethodCode: shippingCode,
        }),
      });
      if (!res.ok) return;
      const data: PublicCartQuoteResult = await res.json();
      setQuote(data);
      if (data.selectedShippingCode) {
        setSelectedShippingCode(data.selectedShippingCode);
      }
      if (
        data.paymentProviders.length > 0 &&
        !data.paymentProviders.some((p) => p.provider === selectedProvider)
      ) {
        setSelectedProvider(data.paymentProviders[0]!.provider);
      }
    },
    [selectedProvider, storeSlug, storedLines],
  );

  useEffect(() => {
    if (!hydrated) return;
    fetchQuote(selectedShippingCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, storedLines]);

  async function handleShippingChange(nextCode: string) {
    setSelectedShippingCode(nextCode);
    await fetchQuote(nextCode);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || !quote.totals || quote.lines.length === 0) return;

    setErrorAlert(null);
    const chosenShippingObj = quote.shippingMethods.find(
      (m) => m.code === selectedShippingCode,
    );
    const needsPostalAddress =
      quote.totals.requiresShipping &&
      chosenShippingObj?.methodType !== "PICKUP";

    try {
      setSubmitting(true);
      const idempotencyKey = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const res = await fetch(`/api/s/${storeSlug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          items: quote.lines.map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
          })),
          buyerEmail,
          buyerName,
          buyerPhone,
          buyerNotes,
          shippingMethodCode: quote.totals.requiresShipping
            ? selectedShippingCode
            : null,
          shippingAddress: needsPostalAddress
            ? {
                addressLine1,
                addressLine2,
                city,
                region,
                postalCode,
                countryCode,
              }
            : null,
          paymentProvider: selectedProvider,
          sandboxOutcome,
          expectedTotalMinor: quote.totals.totalMinor,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        const msg =
          json?.error?.message ?? "No se pudo procesar tu pedido. Revisa los datos.";
        setErrorAlert(msg);
        toast.error(msg);
        if (res.status === 409) {
          await fetchQuote(selectedShippingCode);
        }
        return;
      }

      clearCart();
      toast.success(`Pedido ${json.order.orderNumber} registrado.`);
      router.push(
        `/s/${storeSlug}/checkout/success/${encodeURIComponent(json.order.orderNumber)}?token=${encodeURIComponent(json.order.lookupToken)}`,
      );
    } catch {
      setErrorAlert("Error de conexión al confirmar la orden.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-16 text-center text-[13px] opacity-70">
        Preparando checkout seguro…
      </div>
    );
  }

  if (storedLines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center flex flex-col items-center gap-4">
        <h1 className={cn("text-[24px] font-bold", headingFont)}>
          No tienes piezas pendientes de pago
        </h1>
        <Link
          href={`/s/${storeSlug}/catalog`}
          style={{
            backgroundColor: theme.palette.accent,
            color: theme.palette.accentText,
          }}
          className="inline-flex h-11 items-center rounded-full px-6 text-[13px] font-bold"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const activePayment = quote?.paymentProviders.find(
    (p) => p.provider === selectedProvider,
  );
  const chosenShippingMethod = quote?.shippingMethods.find(
    (s) => s.code === selectedShippingCode,
  );
  const needsAddressFields =
    Boolean(quote?.totals?.requiresShipping) &&
    chosenShippingMethod?.methodType !== "PICKUP";

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/s/${storeSlug}/cart`}
            style={{ color: theme.palette.textSecondary }}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            <span>Volver al carrito</span>
          </Link>
          <h1 className={cn("mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]", headingFont)}>
            Finalizar compra
          </h1>
        </div>

        {!initialBuyer ? (
          <p className="text-[12.5px]">
            Compras como invitado ·{" "}
            <Link
              href={`/s/${storeSlug}/account/login`}
              style={{ color: theme.palette.accent }}
              className="font-bold hover:underline"
            >
              ¿Tienes cuenta en esta tienda? Inicia sesión
            </Link>
          </p>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-1.5 text-[12px] font-semibold">
            <CheckCircle2
              style={{ color: theme.palette.accent }}
              className="size-3.5"
            />
            <span>Sesión activa: {initialBuyer.email}</span>
          </span>
        )}
      </div>

      {errorAlert ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#E97870]/50 bg-[#FCECEB] px-4 py-3.5 text-[13px] font-medium text-[#8C2D27] flex items-center gap-2.5"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorAlert}</span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left 7 Cols: Contact, Delivery, and Payment Method */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* 01. Buyer Contact */}
          <section
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-2xl border border-black/10 p-6 flex flex-col gap-4"
          >
            <h2 className="text-[15px] font-bold">01 · Datos del comprador</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="chk-name"
                  className="text-[12px] font-semibold"
                >
                  Nombre completo *
                </label>
                <input
                  id="chk-name"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Valentina Mendoza"
                  className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px] focus:outline-none focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="chk-email"
                  className="text-[12px] font-semibold"
                >
                  Correo para recibo y seguimiento *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="cliente@dominio.com"
                  className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px] focus:outline-none focus:ring-2"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="chk-phone" className="text-[12px] font-semibold">
                Teléfono de contacto (opcional)
              </label>
              <input
                id="chk-phone"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="+57 310 000 0000"
                className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px] focus:outline-none focus:ring-2"
              />
            </div>
          </section>

          {/* 02. Shipping Method & Address (Omitted automatically for 100% digital CB-03) */}
          <section
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-2xl border border-black/10 p-6 flex flex-col gap-4"
          >
            <h2 className="text-[15px] font-bold">02 · Método de entrega</h2>

            {quote?.totals?.requiresShipping ? (
              <>
                <div className="flex flex-col gap-2.5">
                  {quote.shippingMethods.map((method) => {
                    const selected = method.code === selectedShippingCode;
                    return (
                      <label
                        key={method.id}
                        className={cn(
                          "flex items-center justify-between gap-4 rounded-xl border p-4 cursor-pointer transition-colors",
                          selected
                            ? "border-current bg-black/[0.03]"
                            : "border-black/12",
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="shippingMethod"
                            checked={selected}
                            onChange={() => handleShippingChange(method.code)}
                            className="mt-1"
                          />
                          <div>
                            <p className="text-[13.5px] font-bold">
                              {method.name}
                            </p>
                            <p
                              style={{ color: theme.palette.textSecondary }}
                              className="text-[12px]"
                            >
                              {method.estimatedMinDays}–{method.estimatedMaxDays}{" "}
                              días hábiles{" "}
                              {method.freeOverFormatted
                                ? `· Gratis desde ${method.freeOverFormatted}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span className="text-[13.5px] font-bold tabular-nums">
                          {selected && quote.totals?.isFreeShippingApplied
                            ? "Gratis"
                            : method.flatRateFormatted}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {needsAddressFields ? (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/10">
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <label
                        htmlFor="chk-addr1"
                        className="text-[12px] font-semibold"
                      >
                        Dirección de entrega (Calle y número) *
                      </label>
                      <input
                        id="chk-addr1"
                        required
                        value={addressLine1}
                        onChange={(e) => setAddressLine1(e.target.value)}
                        placeholder="Av. Principal 1420, Apto 4B"
                        className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="chk-city"
                        className="text-[12px] font-semibold"
                      >
                        Ciudad *
                      </label>
                      <input
                        id="chk-city"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bogotá / CDMX / Santiago"
                        className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="chk-region"
                        className="text-[12px] font-semibold"
                      >
                        Estado / Departamento / Región *
                      </label>
                      <input
                        id="chk-region"
                        required
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        placeholder="Cundinamarca"
                        className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="chk-zip"
                        className="text-[12px] font-semibold"
                      >
                        Código postal
                      </label>
                      <input
                        id="chk-zip"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="110221"
                        className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="chk-country"
                        className="text-[12px] font-semibold"
                      >
                        País (ISO) *
                      </label>
                      <input
                        id="chk-country"
                        required
                        maxLength={2}
                        value={countryCode}
                        onChange={(e) =>
                          setCountryCode(e.target.value.toUpperCase())
                        }
                        className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 font-mono-tech text-[13.5px] uppercase"
                      />
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-xl border border-black/10 p-4 flex items-center gap-3 text-[13px]">
                <PackageCheck
                  style={{ color: theme.palette.accent }}
                  className="size-5 shrink-0"
                />
                <span>
                  <strong>Entrega Digital Inmediata ($0 envío):</strong> tu pedido contiene solo archivos digitales y estará listo tras confirmar el pago.
                </span>
              </div>
            )}
          </section>

          {/* 03. Payment Provider Adapter */}
          <section
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-2xl border border-black/10 p-6 flex flex-col gap-4"
          >
            <h2 className="text-[15px] font-bold">03 · Medio de pago</h2>

            <div className="flex flex-col gap-2.5">
              {(quote?.paymentProviders ?? []).map((prov) => {
                const selected = prov.provider === selectedProvider;
                const Icon =
                  prov.provider === "MERCADO_PAGO"
                    ? Wallet
                    : prov.provider === "STRIPE"
                      ? CreditCard
                      : Landmark;
                return (
                  <label
                    key={prov.provider}
                    className={cn(
                      "flex flex-col gap-2 rounded-xl border p-4 cursor-pointer transition-colors",
                      selected
                        ? "border-current bg-black/[0.03]"
                        : "border-black/12",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentProvider"
                          checked={selected}
                          onChange={() => setSelectedProvider(prov.provider)}
                        />
                        <Icon className="size-4 shrink-0" />
                        <span className="text-[13.5px] font-bold">
                          {prov.displayName}
                        </span>
                      </div>
                      <span className="rounded-full border border-black/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold">
                        {prov.mode}
                      </span>
                    </div>
                    {selected && prov.instructions ? (
                      <p
                        style={{ color: theme.palette.textSecondary }}
                        className="pl-7 text-[12px] leading-relaxed"
                      >
                        {prov.instructions}
                      </p>
                    ) : null}
                  </label>
                );
              })}
            </div>

            {/* Sandbox Outcome Simulator when active gateway is in SANDBOX */}
            {activePayment?.mode === "SANDBOX" &&
            selectedProvider !== "MANUAL_TRANSFER" ? (
              <div className="mt-1 rounded-xl border border-dashed border-black/20 p-3.5 flex flex-col gap-2 text-[12px]">
                <label
                  htmlFor="sandbox-outcome"
                  className="font-bold uppercase tracking-[0.06em] opacity-75"
                >
                  Simulador Sandbox de Pasarela
                </label>
                <select
                  id="sandbox-outcome"
                  value={sandboxOutcome}
                  onChange={(e) =>
                    setSandboxOutcome(e.target.value as SandboxPaymentOutcome)
                  }
                  style={{ backgroundColor: theme.palette.cardBg }}
                  className="h-9 rounded-lg border border-black/15 px-3 text-[12.5px] font-medium"
                >
                  <option value="INSTANT_APPROVED">
                    Aprobar pago al instante (PAID)
                  </option>
                  {selectedProvider === "MERCADO_PAGO" ? (
                    <option value="ASYNC_PENDING">
                      Cupón efectivo / transferencia pendiente LATAM (CB-02)
                    </option>
                  ) : null}
                  <option value="DECLINED">
                    Simular rechazo bancario (HTTP 402)
                  </option>
                </select>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5 pt-1">
              <label htmlFor="chk-notes" className="text-[12px] font-semibold">
                Notas para la tienda (opcional)
              </label>
              <input
                id="chk-notes"
                value={buyerNotes}
                onChange={(e) => setBuyerNotes(e.target.value)}
                placeholder="Indicaciones de portería o referencia…"
                className="h-10 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13px]"
              />
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Order Summary & Authoritative Accounting Breakdown */}
        <aside
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-5 rounded-2xl border border-black/10 p-6 flex flex-col gap-5 lg:sticky lg:top-24"
        >
          <h2 className="text-[16px] font-bold">Tu orden verificada</h2>

          <div className="divide-y divide-black/10 max-h-72 overflow-y-auto pr-1">
            {(quote?.lines ?? []).map((line) => (
              <div
                key={line.variantId}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-[13px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-black/5">
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={line.imageUrl}
                        alt={line.productTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold truncate">{line.productTitle}</p>
                    <p
                      style={{ color: theme.palette.textSecondary }}
                      className="text-[11.5px]"
                    >
                      {line.variantTitle} × {line.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold tabular-nums shrink-0">
                  {line.lineTotalFormatted}
                </span>
              </div>
            ))}
          </div>

          {quote?.totals ? (
            <div className="flex flex-col gap-2 border-t border-black/10 pt-4 text-[13.5px]">
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  Subtotal
                </span>
                <span className="font-medium tabular-nums">
                  {quote.totals.formatted.subtotal}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  {quote.totals.taxLabel} (
                  {(quote.totals.taxRateBps / 100).toFixed(2)}%{" "}
                  {quote.totals.taxInclusive ? "incluido" : "adicional"})
                </span>
                <span className="font-medium tabular-nums">
                  {quote.totals.formatted.tax}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  Entrega
                </span>
                <span className="font-medium tabular-nums">
                  {quote.totals.formatted.shipping}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-black/15 pt-3 text-[19px] font-bold">
                <span>Total a pagar</span>
                <span
                  data-testid="checkout-authoritative-total"
                  className="tabular-nums"
                >
                  {quote.totals.formatted.total}
                </span>
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting || !quote?.totals}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="h-12 w-full rounded-full px-6 text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Lock className="size-4" aria-hidden="true" />
            <span>
              {submitting
                ? "Confirmando transacción…"
                : `Confirmar pedido · ${quote?.totals?.formatted.total ?? ""}`}
            </span>
          </button>
        </aside>
      </form>
    </div>
  );
}
