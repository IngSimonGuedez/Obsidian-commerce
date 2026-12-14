"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";
import type { MerchantCustomerDetailPayload } from "@/modules/customers/customers.service";
import {
  formatOrderStatusBadge,
  formatProviderLabel,
} from "@/modules/orders-checkout/ui/merchant-orders-view";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#047` Asymmetric 4 / 8 Editorial Customer Dossier View.
 */
export function MerchantCustomerDetailView({
  initialData,
}: {
  initialData: MerchantCustomerDetailPayload;
}) {
  const { customer, orders, store } = initialData;
  const initials = customer.fullName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3">
          <Link
            href={`/stores/${store.slug}/customers`}
            className="inline-flex w-fit items-center gap-1.5 text-[12px] font-medium text-[#98A2A6] hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Volver al directorio de clientes</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="flex size-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 font-mono-tech text-[15px] font-bold text-[#7FE0F5]">
              {initials || "CL"}
            </span>
            <div>
              <h1 className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.03em] text-white">
                {customer.fullName}
              </h1>
              <p className="text-[13px] text-[#9BA5A9]">
                {customer.hasAccount
                  ? "Comprador con cuenta registrada en esta tienda"
                  : "Comprador invitado (Guest Checkout)"}{" "}
                · Cliente desde{" "}
                {new Date(customer.createdAt).toLocaleDateString("es-419")}
              </p>
            </div>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 4 Cols: LTV Monolith + Contact & Shipping Address */}
        <aside className="xl:col-span-4 flex flex-col gap-5">
          <section className="rounded-2xl bg-[var(--bg-header)] text-white p-6 flex flex-col gap-4">
            <span className="font-mono-tech text-[10.5px] uppercase tracking-[0.14em] text-[#8E989C]">
              Valor acumulado en {store.name}
            </span>
            <p className="text-[32px] font-bold tracking-[-0.035em] tabular-nums text-white">
              {customer.totalSpentFormatted}
            </p>
            <div className="grid grid-cols-2 gap-3 border-t border-white/12 pt-4 text-[12px]">
              <div>
                <span className="text-[#8E989C]">Pedidos</span>
                <p className="mt-0.5 text-[16px] font-bold tabular-nums">
                  {customer.ordersCount}
                </p>
              </div>
              <div>
                <span className="text-[#8E989C]">Ticket promedio</span>
                <p className="mt-0.5 text-[16px] font-bold tabular-nums text-[#7FE0F5]">
                  {customer.averageOrderFormatted}
                </p>
              </div>
            </div>
          </section>

          <section className="split-card p-6 flex flex-col gap-3.5 text-[13px]">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Contacto verificado
            </h2>
            <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
              <Mail className="size-4 text-[var(--text-secondary)]" />
              <span>{customer.email}</span>
            </div>
            {customer.phone ? (
              <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
                <Phone className="size-4 text-[var(--text-secondary)]" />
                <span>{customer.phone}</span>
              </div>
            ) : null}
          </section>

          <section className="split-card p-6 flex flex-col gap-3 text-[13px]">
            <h2 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              <MapPin className="size-3.5" aria-hidden="true" />
              <span>Dirección habitual de entrega</span>
            </h2>
            {customer.defaultShippingAddress ? (
              <p className="leading-relaxed text-[var(--text-primary)]">
                {customer.defaultShippingAddress.addressLine1}
                {customer.defaultShippingAddress.addressLine2
                  ? `, ${customer.defaultShippingAddress.addressLine2}`
                  : ""}
                <br />
                {customer.defaultShippingAddress.city},{" "}
                {customer.defaultShippingAddress.region} ·{" "}
                {customer.defaultShippingAddress.countryCode}
              </p>
            ) : (
              <p className="text-[var(--text-secondary)]">
                Sin dirección postal registrada todavía.
              </p>
            )}
          </section>
        </aside>

        {/* Right 8 Cols: Purchase History in this Store */}
        <section className="xl:col-span-8 split-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] p-5">
            <div>
              <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                Historial de pedidos ({orders.length})
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Registros exclusivos de {store.name} (`store_id` aislado).
              </p>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <ShoppingBag className="size-7 text-[var(--text-muted)]" />
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Este cliente aún no registra pedidos completados.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/65 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <th className="py-3 pl-5 pr-3">N.º Pedido</th>
                    <th className="px-3 py-3">Fecha</th>
                    <th className="px-3 py-3">Medio de pago</th>
                    <th className="px-3 py-3">Estado</th>
                    <th className="py-3 pl-3 pr-5 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {orders.map((ord) => {
                    const badge = formatOrderStatusBadge(ord.status);
                    return (
                      <tr
                        key={ord.id}
                        className="hover:bg-[var(--bg-subtle)]/55 transition-colors"
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <Link
                            href={`/stores/${store.slug}/orders/${ord.id}`}
                            className="font-mono-tech font-bold text-[var(--text-primary)] hover:text-[var(--accent-teal)]"
                          >
                            {ord.orderNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-3.5 text-[var(--text-secondary)]">
                          {new Date(ord.createdAt).toLocaleDateString("es-419")}
                        </td>
                        <td className="px-3 py-3.5">
                          {formatProviderLabel(ord.paymentProvider)}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              badge.className,
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-bold tabular-nums">
                          {ord.totalFormatted}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
