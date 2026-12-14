"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MapPin,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import type { OrderDetailPayload } from "@/modules/orders-checkout/orders-checkout.service";
import { formatProviderLabel } from "@/modules/orders-checkout/ui/merchant-orders-view";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

export interface StorefrontOrderTrackingViewProps {
  storeSlug: string;
  orderNumber: string;
  mode: "confirmation" | "tracking";
  theme: StorefrontThemeConfig;
  initialOrder: OrderDetailPayload | null;
}

function resolveStageIndex(status: string): number {
  if (status === "AWAITING_PAYMENT") return 0;
  if (status === "PAID" || status === "PROCESSING") return 1;
  if (status === "SHIPPED") return 2;
  if (status === "DELIVERED") return 3;
  return -1;
}

const STAGES = [
  { label: "Orden registrada", icon: Clock },
  { label: "Pago acreditado", icon: CheckCircle2 },
  { label: "En tránsito", icon: Truck },
  { label: "Entregado", icon: Package },
] as const;

/**
 * `#102` Order Confirmation & `#108` Public Buyer Order Tracking View.
 * Includes interactive email verification gate if accessed by a guest without a token.
 */
export function StorefrontOrderTrackingView({
  storeSlug,
  orderNumber,
  mode,
  theme,
  initialOrder,
}: StorefrontOrderTrackingViewProps) {
  const [order, setOrder] = useState<OrderDetailPayload | null>(initialOrder);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  async function handleVerifyEmail(e: React.FormEvent) {
    e.preventDefault();
    setVerifyError(null);
    try {
      setVerifying(true);
      const res = await fetch(
        `/api/s/${storeSlug}/orders/${encodeURIComponent(orderNumber)}?email=${encodeURIComponent(verifyEmail.trim())}`,
      );
      const json = await res.json();
      if (!res.ok) {
        setVerifyError(
          json?.error?.message ??
            "El correo no coincide con el comprador de este pedido.",
        );
        return;
      }
      setOrder(json.order);
    } catch {
      setVerifyError("Error de red al verificar tu pedido.");
    } finally {
      setVerifying(false);
    }
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <form
          onSubmit={handleVerifyEmail}
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-7 flex flex-col gap-4"
        >
          <span
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="flex size-10 items-center justify-center rounded-xl"
          >
            <Lock className="size-5" />
          </span>
          <div>
            <h1 className={cn("text-[22px] font-bold", headingFont)}>
              Consultar seguimiento {orderNumber}
            </h1>
            <p
              style={{ color: theme.palette.textSecondary }}
              className="mt-1 text-[13px]"
            >
              Por privacidad, confirma el correo electrónico con el que realizaste la compra.
            </p>
          </div>

          {verifyError ? (
            <p className="rounded-lg bg-[#FCECEB] px-3 py-2 text-[12px] font-medium text-[#8C2D27]">
              {verifyError}
            </p>
          ) : null}

          <input
            type="email"
            required
            value={verifyEmail}
            onChange={(e) => setVerifyEmail(e.target.value)}
            placeholder="tu-correo@dominio.com"
            className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
          />

          <button
            type="submit"
            disabled={verifying}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="h-11 rounded-full px-5 text-[13px] font-bold cursor-pointer"
          >
            {verifying ? "Verificando…" : "Ver estado del pedido"}
          </button>
        </form>
      </div>
    );
  }

  const stageIdx = resolveStageIndex(order.status);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8 py-10 flex flex-col gap-8">
      {/* Top Confirmation / Status Banner */}
      <section
        style={{ backgroundColor: theme.palette.cardBg }}
        className="rounded-2xl border border-black/10 p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span
              style={{ color: theme.palette.accent }}
              className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em]"
            >
              {mode === "confirmation"
                ? "Orden Confirmada · #102"
                : "Seguimiento en Vivo · #108"}
            </span>
            <h1 className={cn("text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]", headingFont)}>
              {mode === "confirmation"
                ? `¡Gracias por tu compra, ${order.buyerName.split(" ")[0]}!`
                : `Pedido ${order.orderNumber}`}
            </h1>
            <p
              style={{ color: theme.palette.textSecondary }}
              className="text-[13.5px]"
            >
              Referencia:{" "}
              <strong className="font-mono-tech">{order.orderNumber}</strong> ·
              Enviamos confirmación a <strong>{order.buyerEmail}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "confirmation" ? (
              <Link
                href={`/s/${storeSlug}/orders/${encodeURIComponent(order.orderNumber)}?token=${encodeURIComponent(order.lookupToken)}`}
                style={{
                  backgroundColor: theme.palette.accent,
                  color: theme.palette.accentText,
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-bold"
              >
                <span>Seguimiento permanente</span>
                <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
            <Link
              href={`/s/${storeSlug}/catalog`}
              className="inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-[12.5px] font-semibold"
            >
              Volver a la tienda
            </Link>
          </div>
        </div>

        {/* 4-Stage Visual Progress Stepper */}
        {order.status === "CANCELLED" ? (
          <div className="rounded-xl border border-[#E97870]/45 bg-[#FCECEB] p-4 text-[#8C2D27] flex items-center gap-3 text-[13.5px] font-semibold">
            <XCircle className="size-5 shrink-0" />
            <span>
              Este pedido fue cancelado{" "}
              {order.paymentStatus === "REFUNDED"
                ? "y su pago reembolsado."
                : "."}
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {STAGES.map((st, idx) => {
              const reached = idx <= stageIdx;
              const Icon = st.icon;
              return (
                <div
                  key={st.label}
                  className={cn(
                    "rounded-xl border p-3.5 flex items-center gap-2.5 text-[12.5px] font-semibold",
                    reached
                      ? "border-current opacity-100"
                      : "border-black/10 opacity-45",
                  )}
                >
                  <Icon
                    style={reached ? { color: theme.palette.accent } : undefined}
                    className="size-4 shrink-0"
                  />
                  <span>{st.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Async Payment / Transfer Instructions Callout (`CB-02`) */}
        {order.status === "AWAITING_PAYMENT" && order.paymentInstructions ? (
          <div className="rounded-xl border border-[#E5B88B] bg-[#FDF3E7] p-4 text-[#6B421B] text-[13px] flex flex-col gap-1">
            <p className="font-bold">
              Instrucciones para acreditar tu pago ({formatProviderLabel(order.paymentProvider)})
            </p>
            <p>{order.paymentInstructions}</p>
            {order.paymentReference ? (
              <p className="font-mono-tech text-[12px] mt-0.5">
                Referencia: <strong>{order.paymentReference}</strong>
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Active Tracking Number Banner */}
        {order.trackingNumber ? (
          <div className="rounded-xl border border-black/12 p-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <div className="flex items-center gap-2.5">
              <Truck
                style={{ color: theme.palette.accent }}
                className="size-5"
              />
              <span>
                Transportista: <strong>{order.trackingCompany}</strong>
              </span>
            </div>
            <span className="font-mono-tech font-bold">
              Guía: {order.trackingNumber}
            </span>
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Purchased Pieces & Digital Deliverables */}
        <section
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-7 rounded-2xl border border-black/10 p-6 flex flex-col gap-4"
        >
          <h2 className="text-[16px] font-bold">
            Detalle de piezas ({order.items.length})
          </h2>
          <div className="divide-y divide-black/10">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/5">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.productTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-[14px] truncate">
                      {item.productTitle}
                    </p>
                    <p
                      style={{ color: theme.palette.textSecondary }}
                      className="text-[12px]"
                    >
                      {item.variantTitle} × {item.quantity} ·{" "}
                      <span className="font-mono-tech">{item.sku}</span>
                    </p>
                    {item.productKind === "DIGITAL" &&
                    order.paymentStatus === "PAID" &&
                    item.digitalDeliveryUrl ? (
                      <a
                        href={item.digitalDeliveryUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: theme.palette.accent }}
                        className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold hover:underline"
                      >
                        <Download className="size-3.5" />
                        <span>Acceder a archivo digital</span>
                      </a>
                    ) : null}
                  </div>
                </div>
                <span className="font-bold tabular-nums text-[14px]">
                  {item.lineTotalFormatted}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Right 5 Cols: Accounting Receipt + Timeline */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <section
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-2xl border border-black/10 p-6 flex flex-col gap-2.5 text-[13.5px]"
          >
            <h2 className="text-[15px] font-bold mb-1">Resumen contable</h2>
            <div className="flex justify-between">
              <span style={{ color: theme.palette.textSecondary }}>Subtotal</span>
              <span className="tabular-nums font-medium">
                {order.formatted.subtotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: theme.palette.textSecondary }}>
                {order.taxLabel} ({order.taxInclusive ? "incluido" : "adicional"})
              </span>
              <span className="tabular-nums font-medium">
                {order.formatted.tax}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: theme.palette.textSecondary }}>Envío</span>
              <span className="tabular-nums font-medium">
                {order.formatted.shipping}
              </span>
            </div>
            <div className="mt-1 flex justify-between border-t border-black/10 pt-3 text-[17px] font-bold">
              <span>Total ({order.currencyCode})</span>
              <span className="tabular-nums">{order.formatted.total}</span>
            </div>

            {order.shippingAddress ? (
              <div className="mt-3 border-t border-black/10 pt-3 text-[12.5px]">
                <p className="inline-flex items-center gap-1 font-bold">
                  <MapPin className="size-3.5" />
                  <span>Dirección de entrega</span>
                </p>
                <p
                  style={{ color: theme.palette.textSecondary }}
                  className="mt-0.5"
                >
                  {order.shippingAddress.addressLine1},{" "}
                  {order.shippingAddress.city}, {order.shippingAddress.region}
                </p>
              </div>
            ) : null}
          </section>

          <section
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-2xl border border-black/10 p-6 flex flex-col gap-3"
          >
            <h2 className="text-[15px] font-bold">Actividad del pedido</h2>
            <ol className="flex flex-col gap-3 text-[12.5px]">
              {order.events.map((ev) => (
                <li
                  key={ev.id}
                  className="border-l-2 pl-3"
                  style={{ borderColor: theme.palette.accent }}
                >
                  <p className="font-bold">{ev.title}</p>
                  <p style={{ color: theme.palette.textSecondary }}>
                    {new Date(ev.createdAt).toLocaleString("es-419")}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
