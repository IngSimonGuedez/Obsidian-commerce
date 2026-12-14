import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readStoredCartLines } from "@/modules/orders-checkout/cart-store";
import { MerchantOrderDetailView } from "@/modules/orders-checkout/ui/merchant-order-detail-view";
import { MerchantOrdersView } from "@/modules/orders-checkout/ui/merchant-orders-view";
import { buildDefaultThemeConfig } from "@/modules/storefront/theme-config";
import { StorefrontProductDetailView } from "@/modules/storefront/ui/storefront-product-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/stores/atelier-sur/orders",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 007 — Merchant Orders, Printable Receipt (#045) & Storefront Cart Isolation UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("filters the Merchant Orders Ledger (#039–#045) across pending, shipped, cancelled, and receipts tabs", () => {
    render(
      <MerchantOrdersView
        initialFilter="all"
        initialData={{
          store: {
            id: "st-1",
            slug: "atelier-sur",
            name: "Atelier Sur",
            currencyCode: "USD",
          },
          role: "OWNER",
          metrics: {
            totalOrders: 2,
            paidRevenueMinor: 38000,
            paidRevenueFormatted: "US$ 380.00",
            pendingCount: 1,
            shippedOrDeliveredCount: 1,
            cancelledCount: 0,
          },
          orders: [
            {
              id: "ord-1",
              orderNumber: "ORD-2026-0001",
              status: "AWAITING_PAYMENT",
              paymentStatus: "PENDING",
              fulfillmentStatus: "UNFULFILLED",
              buyerName: "Valentina Mendoza",
              buyerEmail: "valentina@estudio.co",
              paymentProvider: "MANUAL_TRANSFER",
              totalMinor: 14000,
              totalFormatted: "US$ 140.00",
              itemsCount: 1,
              leadItemTitle: "Lámpara Akari Obsidian 04",
              leadItemImageUrl: "/demo-catalog/piece-01.png",
              trackingNumber: null,
              createdAt: "2026-12-13T18:00:00.000Z",
            },
            {
              id: "ord-2",
              orderNumber: "ORD-2026-0002",
              status: "DELIVERED",
              paymentStatus: "PAID",
              fulfillmentStatus: "DELIVERED",
              buyerName: "Mateo Salvatierra",
              buyerEmail: "mateo@lab.mx",
              paymentProvider: "STRIPE",
              totalMinor: 38000,
              totalFormatted: "US$ 380.00",
              itemsCount: 2,
              leadItemTitle: "Mesa Auxiliar Basalto 01",
              leadItemImageUrl: "/demo-catalog/piece-02.png",
              trackingNumber: "DHL-99210",
              createdAt: "2026-12-13T19:00:00.000Z",
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("ORD-2026-0001")).toBeInTheDocument();
    expect(screen.getByText("ORD-2026-0002")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Enviados y entregados/i }));
    expect(screen.queryByText("ORD-2026-0001")).not.toBeInTheDocument();
    expect(screen.getByText("ORD-2026-0002")).toBeInTheDocument();
  });

  it("switches to Printable Fiscal Receipt (#045) and gates order cancellation behind CANCELAR phrase", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        order: {
          id: "ord-10",
          orderNumber: "ORD-2026-0010",
          lookupToken: "tok-10",
          status: "CANCELLED",
          paymentStatus: "REFUNDED",
          fulfillmentStatus: "UNFULFILLED",
          currencyCode: "USD",
          subtotalMinor: 25000,
          netMinor: 21008,
          taxMinor: 3992,
          taxRateBps: 1900,
          taxLabel: "IVA",
          taxInclusive: true,
          shippingMinor: 1000,
          platformFeeMinor: 0,
          totalMinor: 26000,
          formatted: {
            subtotal: "US$ 250.00",
            net: "US$ 210.08",
            tax: "US$ 39.92",
            shipping: "US$ 10.00",
            total: "US$ 260.00",
          },
          requiresShipping: true,
          shippingMethodName: "Estándar",
          shippingAddress: {
            addressLine1: "Calle 85 #12-44",
            city: "Bogotá",
            region: "Cundinamarca",
            countryCode: "CO",
          },
          buyerEmail: "val@co.test",
          buyerName: "Valentina",
          buyerPhone: null,
          buyerNotes: null,
          customerId: "cust-1",
          paymentProvider: "STRIPE",
          paymentReference: "STRP-PI-0010",
          paymentInstructions: "",
          trackingCompany: null,
          trackingNumber: null,
          stockDeducted: true,
          stockRestored: true,
          paidAt: "2026-12-13T18:00:00Z",
          shippedAt: null,
          deliveredAt: null,
          cancelledAt: "2026-12-13T19:00:00Z",
          createdAt: "2026-12-13T18:00:00Z",
          items: [
            {
              id: "it-1",
              productId: "p-1",
              variantId: "v-1",
              productTitle: "Lámpara Akari Obsidian 04",
              variantTitle: "Estándar",
              sku: "AKA-04",
              productKind: "PHYSICAL",
              imageUrl: "/demo-catalog/piece-01.png",
              digitalDeliveryUrl: null,
              unitPriceMinor: 25000,
              unitPriceFormatted: "US$ 250.00",
              quantity: 1,
              lineTotalMinor: 25000,
              lineTotalFormatted: "US$ 250.00",
            },
          ],
          events: [],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MerchantOrderDetailView
        initialViewMode="dossier"
        initialData={{
          store: {
            id: "st-1",
            slug: "atelier-sur",
            name: "Atelier Sur",
            countryCode: "CO",
            currencyCode: "USD",
          },
          fiscal: {
            legalName: "Atelier Sur SAS",
            taxId: "NIT 901.442.110-1",
            fiscalAddress: "Calle 85 # 12-44",
            city: "Bogotá",
            region: "Cundinamarca",
            contactEmail: "hola@ateliersur.co",
          },
          role: "OWNER",
          order: {
            id: "ord-10",
            orderNumber: "ORD-2026-0010",
            lookupToken: "tok-10",
            status: "PAID",
            paymentStatus: "PAID",
            fulfillmentStatus: "UNFULFILLED",
            currencyCode: "USD",
            subtotalMinor: 25000,
            netMinor: 21008,
            taxMinor: 3992,
            taxRateBps: 1900,
            taxLabel: "IVA",
            taxInclusive: true,
            shippingMinor: 1000,
            platformFeeMinor: 0,
            totalMinor: 26000,
            formatted: {
              subtotal: "US$ 250.00",
              net: "US$ 210.08",
              tax: "US$ 39.92",
              shipping: "US$ 10.00",
              total: "US$ 260.00",
            },
            requiresShipping: true,
            shippingMethodName: "Estándar",
            shippingAddress: {
              addressLine1: "Calle 85 #12-44",
              city: "Bogotá",
              region: "Cundinamarca",
              countryCode: "CO",
            },
            buyerEmail: "val@co.test",
            buyerName: "Valentina",
            buyerPhone: null,
            buyerNotes: null,
            customerId: "cust-1",
            paymentProvider: "STRIPE",
            paymentReference: "STRP-PI-0010",
            paymentInstructions: "",
            trackingCompany: null,
            trackingNumber: null,
            stockDeducted: true,
            stockRestored: false,
            paidAt: "2026-12-13T18:00:00Z",
            shippedAt: null,
            deliveredAt: null,
            cancelledAt: null,
            createdAt: "2026-12-13T18:00:00Z",
            items: [
              {
                id: "it-1",
                productId: "p-1",
                variantId: "v-1",
                productTitle: "Lámpara Akari Obsidian 04",
                variantTitle: "Estándar",
                sku: "AKA-04",
                productKind: "PHYSICAL",
                imageUrl: "/demo-catalog/piece-01.png",
                digitalDeliveryUrl: null,
                unitPriceMinor: 25000,
                unitPriceFormatted: "US$ 250.00",
                quantity: 1,
                lineTotalMinor: 25000,
                lineTotalFormatted: "US$ 250.00",
              },
            ],
            events: [
              {
                id: "ev-1",
                actorType: "BUYER",
                title: "Pedido confirmado",
                detail: "",
                createdAt: "2026-12-13T18:00:00Z",
              },
            ],
          },
        }}
      />,
    );

    // Switch to #045 Fiscal Receipt view
    fireEvent.click(screen.getByRole("button", { name: /Comprobante #045/i }));
    expect(screen.getByTestId("printable-fiscal-receipt")).toHaveTextContent(
      "NIT 901.442.110-1",
    );

    // Trigger Cancel modal & confirm phrase CANCELAR
    fireEvent.click(screen.getByRole("button", { name: /Cancelar pedido/i }));
    const input = screen.getByPlaceholderText("CANCELAR");
    fireEvent.change(input, { target: { value: "CANCELAR" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Confirmar cancelación/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [, reqInit] = fetchMock.mock.calls[0];
    expect(JSON.parse(reqInit.body)).toMatchObject({
      action: "CANCEL_ORDER",
      restoreStock: true,
    });
  });

  it("adds items to store-isolated cart on #098 without leaking across stores", () => {
    render(
      <StorefrontProductDetailView
        storeSlug="tienda-alfa"
        theme={buildDefaultThemeConfig({ storeName: "Tienda Alfa" })}
        product={{
          id: "prod-1",
          title: "Altavoz Monolito K-09",
          slug: "altavoz-monolito-k09",
          subtitle: "Audio arquitectónico",
          description: " Cuerpo fresado.",
          brandName: "Atelier Sur",
          productKind: "PHYSICAL",
          trackInventory: true,
          allowBackorder: false,
          categoryName: "Acústica",
          categorySlug: "acustica",
          images: [
            {
              id: "img-1",
              url: "/demo-catalog/piece-03.png",
              altText: "Altavoz",
            },
          ],
          variants: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              title: "Grafito",
              sku: "MON-K09",
              priceMinor: 49000,
              formattedPrice: "US$ 490.00",
              compareAtPriceMinor: null,
              formattedCompareAtPrice: null,
              stockOnHand: 4,
              available: true,
              isDefault: true,
              optionValues: {},
            },
          ],
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Aumentar cantidad/i }));
    fireEvent.click(screen.getByRole("button", { name: /Añadir al carrito/i }));

    expect(readStoredCartLines("tienda-alfa")).toEqual([
      {
        variantId: "11111111-1111-4111-8111-111111111111",
        quantity: 2,
      },
    ]);
    expect(readStoredCartLines("tienda-beta")).toEqual([]);
  });
});
