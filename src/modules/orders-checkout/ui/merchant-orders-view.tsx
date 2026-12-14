"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  FileText,
  PackageCheck,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { HairlineInput } from "@/shared/ui/form-controls";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

export type OrdersFilterTab =
  | "all"
  | "pending"
  | "shipped"
  | "cancelled"
  | "receipts";

export interface MerchantOrderSummaryRow {
  readonly id: string;
  readonly orderNumber: string;
  readonly status: string;
  readonly paymentStatus: string;
  readonly fulfillmentStatus: string;
  readonly buyerName: string;
  readonly buyerEmail: string;
  readonly paymentProvider: string;
  readonly totalMinor: number;
  readonly totalFormatted: string;
  readonly itemsCount: number;
  readonly leadItemTitle: string;
  readonly leadItemImageUrl: string | null;
  readonly trackingNumber: string | null;
  readonly createdAt: string;
}

export interface MerchantOrdersViewProps {
  initialFilter: OrdersFilterTab;
  initialData: {
    readonly store: {
      readonly id: string;
      readonly slug: string;
      readonly name: string;
      readonly currencyCode: string;
    };
    readonly role: string;
    readonly metrics: {
      readonly totalOrders: number;
      readonly paidRevenueMinor: number;
      readonly paidRevenueFormatted: string;
      readonly pendingCount: number;
      readonly shippedOrDeliveredCount: number;
      readonly cancelledCount: number;
    };
    readonly orders: readonly MerchantOrderSummaryRow[];
  };
}

const FILTER_TABS: ReadonlyArray<{
  id: OrdersFilterTab;
  label: string;
  catalogRef: string;
}> = [
  { id: "all", label: "Todos los pedidos", catalogRef: "#039" },
  { id: "pending", label: "Pendientes", catalogRef: "#041" },
  { id: "shipped", label: "Enviados y entregados", catalogRef: "#042" },
  { id: "cancelled", label: "Cancelados", catalogRef: "#043" },
  { id: "receipts", label: "Facturas y comprobantes", catalogRef: "#045" },
];

export function formatOrderStatusBadge(status: string): {
  label: string;
  className: string;
} {
  switch (status) {
    case "AWAITING_PAYMENT":
      return {
        label: "Por acreditar pago",
        className:
          "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)] border border-[#E5B88B]/50",
      };
    case "PAID":
      return {
        label: "Pagado",
        className:
          "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border border-[var(--accent-teal)]/25",
      };
    case "PROCESSING":
      return {
        label: "En preparación",
        className:
          "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border border-[var(--accent-teal)]/25",
      };
    case "SHIPPED":
      return {
        label: "En tránsito",
        className:
          "bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]",
      };
    case "DELIVERED":
      return {
        label: "Entregado",
        className:
          "bg-[#E6F6EE] text-[#116944] border border-[#8AD4B0]/50",
      };
    case "CANCELLED":
      return {
        label: "Cancelado",
        className:
          "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)] border border-[var(--accent-coral)]/30",
      };
    default:
      return {
        label: status,
        className:
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-color)]",
      };
  }
}

export function formatProviderLabel(provider: string): string {
  if (provider === "MERCADO_PAGO") return "Mercado Pago";
  if (provider === "STRIPE") return "Stripe";
  if (provider === "MANUAL_TRANSFER") return "Transferencia";
  return provider;
}

/**
 * `#039`, `#041`–`#043`, `#045` Merchant Orders Pipeline & Ledger View
 */
export function MerchantOrdersView({
  initialFilter,
  initialData,
}: MerchantOrdersViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<OrdersFilterTab>(initialFilter);
  const [search, setSearch] = useState("");
  const [seeding, setSeeding] = useState(false);

  const canWrite =
    initialData.role === "OWNER" || initialData.role === "ADMIN";

  const visibleOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialData.orders.filter((o) => {
      if (
        activeTab === "pending" &&
        o.status !== "AWAITING_PAYMENT" &&
        o.status !== "PAID" &&
        o.status !== "PROCESSING"
      ) {
        return false;
      }
      if (
        activeTab === "shipped" &&
        o.status !== "SHIPPED" &&
        o.status !== "DELIVERED"
      ) {
        return false;
      }
      if (activeTab === "cancelled" && o.status !== "CANCELLED") {
        return false;
      }
      if (activeTab === "receipts" && o.paymentStatus !== "PAID") {
        return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.leadItemTitle.toLowerCase().includes(q)
      );
    });
  }, [activeTab, initialData.orders, search]);

  async function handleSeedDemoOrders() {
    try {
      setSeeding(true);
      const res = await fetch(
        `/api/stores/${initialData.store.slug}/orders`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "seed-demo" }),
        },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ?? "No se pudieron generar los pedidos demo.",
        );
        return;
      }
      toast.success(
        json.createdCount > 0
          ? `Se registraron ${json.createdCount} pedidos reales de ejemplo con clientes y Kardex.`
          : "Los pedidos de demostración ya estaban cargados en esta tienda.",
      );
      router.refresh();
    } catch {
      toast.error("Error de red al sembrar pedidos de demostración.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8E989C]">
              .03 Ventas · Operación Multi-Tenant · {initialData.store.currencyCode}
            </span>
            <h1 className="text-[26px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Libro de pedidos y{" "}
              <span className="font-editorial italic font-normal text-[#7FE0F5]">
                despachos
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canWrite ? (
              <Button
                variant="architectural"
                size="sm"
                disabled={seeding}
                onClick={handleSeedDemoOrders}
                className="border-white/20 bg-white/10 text-white hover:bg-white/18"
              >
                <Sparkles className="size-3.5 text-[#7FE0F5]" aria-hidden="true" />
                <span>
                  {seeding ? "Generando pedidos…" : "Sembrar pedidos demo"}
                </span>
              </Button>
            ) : null}

            <Link
              href={`/s/${initialData.store.slug}`}
              target="_blank"
              className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#161A1C] hover:bg-[#F1F3F5]"
            >
              <span>Probar compra en tienda</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Pedidos registrados"
            value={String(initialData.metrics.totalOrders)}
            deltaText="Ver listado completo"
            trend="positive"
            icon={<ShoppingBag className="size-5" />}
            iconTone="teal"
            sparkline={[8, 12, 11, 15, 19, 24]}
            onClick={() => setActiveTab("all")}
          />
          <SplitKpiCard
            label="Ingresos acreditados"
            value={initialData.metrics.paidRevenueFormatted}
            deltaText="0% comisión SaaS"
            trend="positive"
            icon={<Receipt className="size-5" />}
            iconTone="teal"
            sparkline={[10, 14, 18, 17, 23, 29]}
            onClick={() => setActiveTab("receipts")}
          />
          <SplitKpiCard
            label="Por cobrar o preparar"
            value={String(initialData.metrics.pendingCount)}
            deltaText="Atención prioritaria"
            trend={initialData.metrics.pendingCount > 0 ? "neutral" : "positive"}
            icon={<Clock className="size-5" />}
            iconTone="peach"
            sparkline={[4, 6, 5, 7, 5, 4]}
            onClick={() => setActiveTab("pending")}
          />
          <SplitKpiCard
            label="Enviados y entregados"
            value={String(initialData.metrics.shippedOrDeliveredCount)}
            deltaText={`${initialData.metrics.cancelledCount} cancelados`}
            trend="positive"
            icon={<Truck className="size-5" />}
            iconTone="teal"
            sparkline={[6, 9, 11, 14, 16, 21]}
            onClick={() => setActiveTab("shipped")}
          />
        </>
      }
    >
      <div className="split-card overflow-hidden">
        {/* Pipeline Filter Strip + Search */}
        <div className="flex flex-col gap-4 border-b border-[var(--border-color)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filtros de etapa de pedido"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "obsidian-pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors cursor-pointer",
                    selected
                      ? "bg-[var(--bg-header)] text-white font-semibold"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "font-mono-tech text-[10px]",
                      selected ? "text-[#7FE0F5]" : "opacity-65",
                    )}
                  >
                    {tab.catalogRef}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-full lg:w-80">
            <HairlineInput
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar #ORD, cliente o pieza…"
              aria-label="Buscar pedidos"
              leadingIcon={<Search className="size-4" />}
            />
          </div>
        </div>

        {/* Orders Ledger */}
        {visibleOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <PackageCheck className="size-6" aria-hidden="true" />
            </div>
            <div className="max-w-md">
              <p className="text-[15px] font-bold text-[var(--text-primary)]">
                Aún no hay pedidos en esta bandeja
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Realiza una compra real desde el escaparate público o pulsa{" "}
                <strong>Sembrar pedidos demo</strong> para poblar el libro con las piezas del catálogo.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/65 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <th className="py-3.5 pl-5 pr-3">Pedido y pieza</th>
                  <th className="px-3 py-3.5">Comprador</th>
                  <th className="px-3 py-3.5">Pasarela</th>
                  <th className="px-3 py-3.5">Estado</th>
                  <th className="px-3 py-3.5 text-right">Total</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Expediente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                {visibleOrders.map((order) => {
                  const badge = formatOrderStatusBadge(order.status);
                  return (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-[var(--bg-subtle)]/55"
                    >
                      <td className="py-4 pl-5 pr-3">
                        <div className="flex items-center gap-3.5">
                          <div className="size-11 shrink-0 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
                            {order.leadItemImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={order.leadItemImageUrl}
                                alt={order.leadItemTitle}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                                <ShoppingBag className="size-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/stores/${initialData.store.slug}/orders/${order.id}`}
                              className="font-mono-tech text-[13px] font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)]"
                            >
                              {order.orderNumber}
                            </Link>
                            <p className="mt-0.5 truncate max-w-[230px] text-[12px] text-[var(--text-secondary)]">
                              {order.leadItemTitle}
                              {order.itemsCount > 1
                                ? ` · ${order.itemsCount} uds.`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {order.buyerName}
                        </p>
                        <p className="text-[11.5px] text-[var(--text-secondary)]">
                          {order.buyerEmail}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        <span className="inline-flex items-center rounded-md border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-primary)]">
                          {formatProviderLabel(order.paymentProvider)}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
                            badge.className,
                          )}
                        >
                          {order.status === "CANCELLED" ? (
                            <XCircle className="size-3" aria-hidden="true" />
                          ) : null}
                          <span>{badge.label}</span>
                        </span>
                      </td>

                      <td className="px-3 py-4 text-right font-bold tabular-nums text-[var(--text-primary)]">
                        {order.totalFormatted}
                      </td>

                      <td className="py-4 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/stores/${initialData.store.slug}/orders/${order.id}?view=receipt`}
                            title="Ver comprobante imprimible (#045)"
                            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 text-[11.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          >
                            <FileText className="size-3.5" aria-hidden="true" />
                            <span>Factura</span>
                          </Link>
                          <Link
                            href={`/stores/${initialData.store.slug}/orders/${order.id}`}
                            className="inline-flex h-8 items-center rounded-full bg-[var(--accent-teal-soft)] px-3.5 text-[11.5px] font-semibold text-[var(--accent-teal-text)] hover:brightness-95"
                          >
                            Gestionar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SplitPageFrame>
  );
}
