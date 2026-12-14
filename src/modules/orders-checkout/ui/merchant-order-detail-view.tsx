"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { OrderDetailPayload } from "@/modules/orders-checkout/orders-checkout.service";
import {
  formatOrderStatusBadge,
  formatProviderLabel,
} from "@/modules/orders-checkout/ui/merchant-orders-view";
import { Button } from "@/shared/ui/button";
import {
  ArchitecturalToggle,
  FormSection,
  HairlineField,
  HairlineInput,
} from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

export interface MerchantOrderDetailViewProps {
  initialViewMode?: "dossier" | "receipt";
  initialData: {
    readonly store: {
      readonly id: string;
      readonly slug: string;
      readonly name: string;
      readonly countryCode: string;
      readonly currencyCode: string;
    };
    readonly fiscal: {
      readonly legalName: string;
      readonly taxId: string;
      readonly fiscalAddress: string;
      readonly city: string;
      readonly region: string;
      readonly contactEmail: string;
    };
    readonly role: string;
    readonly order: OrderDetailPayload;
  };
}

/**
 * `#040` Asymmetric Order Dossier & `#045` Printable Fiscal Receipt View.
 * Uses bespoke `overlapContent` command slab instead of repetitive 4-box KPIs.
 */
export function MerchantOrderDetailView({
  initialViewMode = "dossier",
  initialData,
}: MerchantOrderDetailViewProps) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetailPayload>(initialData.order);
  const [viewMode, setViewMode] = useState<"dossier" | "receipt">(
    initialViewMode,
  );
  const [trackingCompany, setTrackingCompany] = useState(
    initialData.order.trackingCompany ?? "DHL Express",
  );
  const [trackingNumber, setTrackingNumber] = useState(
    initialData.order.trackingNumber ?? "",
  );
  const [restoreStockOnCancel, setRestoreStockOnCancel] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const canWrite =
    initialData.role === "OWNER" || initialData.role === "ADMIN";
  const badge = formatOrderStatusBadge(order.status);

  async function runTransition(
    action:
      | "MARK_PAID"
      | "START_PROCESSING"
      | "MARK_SHIPPED"
      | "MARK_DELIVERED"
      | "CANCEL_ORDER",
    extra?: {
      trackingCompany?: string;
      trackingNumber?: string;
      restoreStock?: boolean;
    },
  ) {
    try {
      setBusyAction(action);
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/orders/${order.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            ...extra,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ?? "No se pudo actualizar el estado del pedido.",
        );
        return;
      }
      setOrder(json.order);
      toast.success("Estado del pedido actualizado.");
      router.refresh();
    } catch {
      toast.error("Error de conexión al actualizar el pedido.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Link
              href={`/stores/${initialData.store.slug}/orders`}
              className="inline-flex w-fit items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Volver al libro de pedidos</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono-tech text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] text-white">
                {order.orderNumber}
              </h1>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold",
                  badge.className,
                )}
              >
                {badge.label}
              </span>
            </div>
          </div>

          {/* Mode Switcher: #040 Dossier vs #045 Fiscal Receipt */}
          <div className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1">
            <button
              type="button"
              onClick={() => setViewMode("dossier")}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer",
                viewMode === "dossier"
                  ? "bg-white text-[#161A1C] font-bold"
                  : "text-[#98A2A6] hover:text-white font-medium",
              )}
            >
              Expediente #040
            </button>
            <button
              type="button"
              onClick={() => setViewMode("receipt")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer",
                viewMode === "receipt"
                  ? "bg-white text-[#161A1C] font-bold"
                  : "text-[#98A2A6] hover:text-white font-medium",
              )}
            >
              <FileText className="size-3.5" aria-hidden="true" />
              <span>Comprobante #045</span>
            </button>
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-6 text-[12.5px]">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Importe total
              </span>
              <p className="mt-0.5 text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
                {order.formatted.total}
              </p>
            </div>
            <div className="h-9 w-px bg-[var(--border-color)] hidden sm:block" />
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Medio de pago
              </span>
              <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                {formatProviderLabel(order.paymentProvider)} ·{" "}
                <span className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
                  {order.paymentReference ?? "SIN-REF"}
                </span>
              </p>
            </div>
            <div className="h-9 w-px bg-[var(--border-color)] hidden sm:block" />
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Seguimiento público
              </span>
              <div className="mt-0.5">
                <Link
                  href={`/s/${initialData.store.slug}/orders/${order.orderNumber}?token=${encodeURIComponent(order.lookupToken)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-teal-text)] hover:underline"
                >
                  <span>Abrir vista comprador #108</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {canWrite && order.status !== "CANCELLED" ? (
            <div className="flex flex-wrap items-center gap-2">
              {order.paymentStatus !== "PAID" ? (
                <Button
                  variant="teal"
                  size="sm"
                  disabled={busyAction !== null}
                  onClick={() => runTransition("MARK_PAID")}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>Acreditar pago</span>
                </Button>
              ) : null}

              {order.paymentStatus === "PAID" &&
              order.requiresShipping &&
              order.status === "PAID" ? (
                <Button
                  variant="teal-soft"
                  size="sm"
                  disabled={busyAction !== null}
                  onClick={() => runTransition("START_PROCESSING")}
                >
                  <Package className="size-3.5" aria-hidden="true" />
                  <span>Preparar empaque</span>
                </Button>
              ) : null}

              {order.requiresShipping && order.status === "SHIPPED" ? (
                <Button
                  variant="teal"
                  size="sm"
                  disabled={busyAction !== null}
                  onClick={() => runTransition("MARK_DELIVERED")}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>Confirmar entrega</span>
                </Button>
              ) : null}

              {order.status !== "DELIVERED" ? (
                <Button
                  variant="amber-line"
                  size="sm"
                  disabled={busyAction !== null}
                  onClick={() => setCancelModalOpen(true)}
                >
                  <XCircle className="size-3.5" aria-hidden="true" />
                  <span>Cancelar pedido</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      }
    >
      {viewMode === "receipt" ? (
        /* #045 Printable Fiscal Receipt Sheet */
        <section
          data-testid="printable-fiscal-receipt"
          className="split-card mx-auto max-w-4xl p-8 sm:p-11 flex flex-col gap-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[var(--border-color)] pb-7">
            <div>
              <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-teal-text)]">
                Comprobante Comercial / Recibo de Venta · #045
              </span>
              <h2 className="mt-1 text-[24px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                {initialData.fiscal.legalName}
              </h2>
              <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                ID Tributario: {initialData.fiscal.taxId} ·{" "}
                {initialData.store.countryCode}
              </p>
              {initialData.fiscal.fiscalAddress ? (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {initialData.fiscal.fiscalAddress}
                  {initialData.fiscal.city
                    ? `, ${initialData.fiscal.city}`
                    : ""}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2">
              <Button
                variant="dark-pill"
                size="sm"
                onClick={() => window.print()}
                className="print:hidden"
              >
                <Printer className="size-3.5" aria-hidden="true" />
                <span>Imprimir / Guardar PDF</span>
              </Button>
              <p className="font-mono-tech text-[15px] font-bold text-[var(--text-primary)]">
                {order.orderNumber}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Emitido: {new Date(order.createdAt).toLocaleString("es-419")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[13px]">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/55 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Facturado a
              </p>
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {order.buyerName}
              </p>
              <p className="text-[var(--text-secondary)]">{order.buyerEmail}</p>
              {order.buyerPhone ? (
                <p className="text-[var(--text-secondary)]">
                  {order.buyerPhone}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/55 p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Liquidación y entrega
              </p>
              <p className="mt-1 font-semibold text-[var(--text-primary)]">
                {formatProviderLabel(order.paymentProvider)} (
                {order.paymentStatus})
              </p>
              <p className="text-[var(--text-secondary)]">
                {order.shippingMethodName ?? "Entrega Digital"}
              </p>
              {order.shippingAddress ? (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {order.shippingAddress.addressLine1},{" "}
                  {order.shippingAddress.city}
                </p>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <th className="py-3 pr-3">Descripción / SKU</th>
                  <th className="px-3 py-3 text-right">Cant.</th>
                  <th className="px-3 py-3 text-right">Unitario</th>
                  <th className="py-3 pl-3 text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 pr-3">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {item.productTitle} — {item.variantTitle}
                      </p>
                      <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        SKU: {item.sku}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">
                      {item.unitPriceFormatted}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-semibold tabular-nums">
                      {item.lineTotalFormatted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto w-full max-w-xs flex flex-col gap-2 border-t border-[var(--border-color)] pt-4 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Base neta</span>
              <span className="tabular-nums font-medium">
                {order.formatted.net}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">
                {order.taxLabel} ({(order.taxRateBps / 100).toFixed(2)}%{" "}
                {order.taxInclusive ? "incluido" : "adicional"})
              </span>
              <span className="tabular-nums font-medium">
                {order.formatted.tax}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Despacho</span>
              <span className="tabular-nums font-medium">
                {order.formatted.shipping}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-[var(--border-strong)] pt-3 text-[16px] font-bold">
              <span>Total ({order.currencyCode})</span>
              <span className="tabular-nums">{order.formatted.total}</span>
            </div>
          </div>
        </section>
      ) : (
        /* #040 Asymmetric 7 / 5 Operational Order Dossier */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Pieces + Fulfillment Dispatch Form + Chronological Timeline */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            <section className="split-card p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
                <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Piezas comprometidas ({order.items.length})
                </h2>
                <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                  {order.stockRestored
                    ? "Kardex restituido (RETURN)"
                    : "Kardex reservado (ORDER_RESERVATION)"}
                </span>
              </div>

              <div className="divide-y divide-[var(--border-color)]">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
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
                        <p className="font-bold text-[13.5px] text-[var(--text-primary)] truncate">
                          {item.productTitle}
                        </p>
                        <p className="text-[12px] text-[var(--text-secondary)]">
                          {item.variantTitle} ·{" "}
                          <span className="font-mono-tech">{item.sku}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-bold text-[13.5px] tabular-nums text-[var(--text-primary)]">
                        {item.lineTotalFormatted}
                      </p>
                      <p className="text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                        {item.quantity} × {item.unitPriceFormatted}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Tracking & Dispatch Control */}
            {canWrite &&
            order.requiresShipping &&
            order.status !== "CANCELLED" &&
            order.status !== "DELIVERED" ? (
              <section className="split-card p-6">
                <FormSection
                  title="Despacho y guía de seguimiento"
                  description="Al registrar el número de guía el comprador lo verá reflejado al instante en #108."
                  tone="teal"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <HairlineField
                      label="Transportista / Courier"
                      htmlFor="track-company"
                    >
                      <HairlineInput
                        id="track-company"
                        value={trackingCompany}
                        onChange={(e) => setTrackingCompany(e.target.value)}
                        placeholder="DHL, FedEx, Coordinadora, Chilexpress…"
                      />
                    </HairlineField>
                    <HairlineField
                      label="Código de seguimiento"
                      htmlFor="track-number"
                    >
                      <HairlineInput
                        id="track-number"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Ej. DHL-90418273"
                        className="font-mono-tech"
                      />
                    </HairlineField>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      variant="teal"
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("MARK_SHIPPED", {
                          trackingCompany,
                          trackingNumber,
                        })
                      }
                    >
                      <Truck className="size-3.5" aria-hidden="true" />
                      <span>Marcar como enviado</span>
                    </Button>
                  </div>
                </FormSection>
              </section>
            ) : null}

            {/* Immutable Event Timeline */}
            <section className="split-card p-6 flex flex-col gap-4">
              <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                Bitácora auditable del pedido
              </h2>
              <ol className="relative ml-2 border-l border-[var(--border-strong)] pl-5 flex flex-col gap-4">
                {order.events.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span
                      className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-[var(--accent-teal)] ring-4 ring-[var(--bg-card)]"
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[13px] font-bold text-[var(--text-primary)]">
                        {ev.title}
                      </p>
                      <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        {new Date(ev.createdAt).toLocaleString("es-419")}
                      </span>
                    </div>
                    {ev.detail ? (
                      <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                        {ev.detail}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Right 5 Cols: Customer Card + Shipping Destination + Accounting Summary */}
          <aside className="xl:col-span-5 flex flex-col gap-6">
            <section className="split-card p-6 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <User className="size-3.5" aria-hidden="true" />
                  <span>Expediente del cliente</span>
                </span>
                <Link
                  href={`/stores/${initialData.store.slug}/customers/${order.customerId}`}
                  className="text-[12px] font-semibold text-[var(--accent-teal-text)] hover:underline"
                >
                  Ver perfil #047 →
                </Link>
              </div>
              <div>
                <p className="text-[15px] font-bold text-[var(--text-primary)]">
                  {order.buyerName}
                </p>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {order.buyerEmail}
                </p>
                {order.buyerPhone ? (
                  <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                    {order.buyerPhone}
                  </p>
                ) : null}
              </div>
            </section>

            <section className="split-card p-6 flex flex-col gap-3">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                <MapPin className="size-3.5" aria-hidden="true" />
                <span>Destino y logística</span>
              </span>
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                {order.shippingMethodName ?? "Entrega Digital Inmediata"}
              </p>
              {order.shippingAddress ? (
                <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                  {order.shippingAddress.addressLine1}
                  {order.shippingAddress.addressLine2
                    ? `, ${order.shippingAddress.addressLine2}`
                    : ""}
                  <br />
                  {order.shippingAddress.city}, {order.shippingAddress.region} ·{" "}
                  {order.shippingAddress.countryCode}
                </p>
              ) : (
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Sin dirección física requerida (entrega digital o retiro).
                </p>
              )}
              {order.trackingNumber ? (
                <div className="mt-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[12px]">
                  <span className="text-[var(--text-secondary)]">
                    Guía activa:{" "}
                  </span>
                  <strong className="font-mono-tech text-[var(--text-primary)]">
                    {order.trackingCompany} · {order.trackingNumber}
                  </strong>
                </div>
              ) : null}
            </section>

            <section className="split-card p-6 flex flex-col gap-3 text-[13px]">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Liquidación financiera ({order.currencyCode})
              </h2>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Subtotal</span>
                <span className="font-medium tabular-nums">
                  {order.formatted.subtotal}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">
                  {order.taxLabel} ({(order.taxRateBps / 100).toFixed(2)}%{" "}
                  {order.taxInclusive ? "incl." : "excl."})
                </span>
                <span className="font-medium tabular-nums">
                  {order.formatted.tax}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Envío</span>
                <span className="font-medium tabular-nums">
                  {order.formatted.shipping}
                </span>
              </div>
              <div className="flex justify-between text-[var(--accent-teal-text)]">
                <span>Comisión plataforma SaaS</span>
                <span className="font-mono-tech font-semibold">0%</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-[var(--border-color)] pt-3 text-[16px] font-bold text-[var(--text-primary)]">
                <span>Total</span>
                <span className="tabular-nums">{order.formatted.total}</span>
              </div>

              {canWrite && order.status !== "CANCELLED" ? (
                <div className="mt-3 border-t border-[var(--border-color)] pt-3">
                  <ArchitecturalToggle
                    checked={restoreStockOnCancel}
                    onCheckedChange={setRestoreStockOnCancel}
                    label="Restituir stock al Kardex si se cancela"
                    description="Devuelve automáticamente las unidades reservadas (RETURN)."
                  />
                </div>
              ) : order.stockRestored ? (
                <div className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-teal-text)]">
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Inventario restituido en el Kardex</span>
                </div>
              ) : null}
            </section>
          </aside>
        </div>
      )}

      <SplitConfirmDialog
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={() =>
          runTransition("CANCEL_ORDER", {
            restoreStock: restoreStockOnCancel,
          })
        }
        title="Cancelar pedido comercial"
        entityLabel={`${order.orderNumber} · ${order.buyerName}`}
        consequence={
          restoreStockOnCancel
            ? "El pedido pasará a CANCELLED (y REFUNDED si estaba pagado) y sus unidades volverán automáticamente al inventario Kardex."
            : "El pedido pasará a CANCELLED sin devolver unidades al inventario disponible."
        }
        confirmationPhrase="CANCELAR"
        confirmButtonLabel="Confirmar cancelación"
      />
    </SplitPageFrame>
  );
}
