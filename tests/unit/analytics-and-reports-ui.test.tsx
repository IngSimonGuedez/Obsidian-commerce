import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  safeRatePercent,
  type MerchantAnalyticsWorkspace,
} from "@/modules/analytics/merchant-analytics.service";
import {
  ConversionsAnalyticsView,
  ProductsAnalyticsView,
  SalesAnalyticsView,
} from "@/modules/analytics/ui/merchant-analytics-suite";
import {
  buildSampleCatalogCsvTemplate,
  parseCatalogCsvRows,
  serializeCatalogToCsv,
} from "@/modules/catalog/catalog-csv.service";
import { CatalogImportExportView } from "@/modules/catalog/ui/catalog-import-export-view";
import {
  CommercialBlogIndexView,
  CommercialCaseStudiesView,
} from "@/modules/commercial/ui/commercial-cms-views";
import { MerchantHelpCenterView } from "@/modules/merchant-admin/ui/merchant-help-center-view";
import {
  SuperadminCmsView,
  SuperadminFinanceReportsView,
  SuperadminTransactionsView,
} from "@/modules/superadmin/ui/superadmin-analytics-cms-views";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
  }),
  usePathname: () => "/stores/atelier-sur/analytics/sales",
}));

const MOCK_ANALYTICS: MerchantAnalyticsWorkspace = {
  store: {
    id: "st-011",
    slug: "atelier-sur",
    name: "Atelier Sur",
    currencyCode: "USD",
  },
  role: "OWNER",
  range: "30d",
  sales: {
    grossSalesMinor: 48000,
    grossSalesFormatted: "US$ 480.00",
    grossDeltaPercent: 25,
    netSalesMinor: 42000,
    netSalesFormatted: "US$ 420.00",
    netDeltaPercent: 18.5,
    collectedTaxMinor: 6000,
    collectedTaxFormatted: "US$ 60.00",
    refundedMinor: 0,
    refundedFormatted: "US$ 0.00",
    paidOrdersCount: 3,
    averageOrderValueMinor: 16000,
    averageOrderValueFormatted: "US$ 160.00",
    timeline: [
      {
        date: "2026-12-13",
        label: "13 dic",
        grossMinor: 18000,
        netMinor: 15000,
        refundedMinor: 0,
        grossFormatted: "US$ 180.00",
        netFormatted: "US$ 150.00",
        ordersCount: 1,
      },
      {
        date: "2026-12-14",
        label: "14 dic",
        grossMinor: 30000,
        netMinor: 27000,
        refundedMinor: 0,
        grossFormatted: "US$ 300.00",
        netFormatted: "US$ 270.00",
        ordersCount: 2,
      },
    ],
  },
  products: {
    totalUnitsSold: 4,
    activeSkuCount: 2,
    deadStockCount: 1,
    deadStockCapitalFormatted: "US$ 340.00",
    topPerformers: [
      {
        productId: "p-1",
        title: "Mesa Travertino",
        sku: "TRV-01",
        status: "ACTIVE",
        unitsSold: 4,
        revenueMinor: 48000,
        revenueFormatted: "US$ 480.00",
        revenueSharePercent: 100,
        stockOnHand: 5,
        immobilizedValueFormatted: "US$ 600.00",
      },
    ],
    deadStockItems: [
      {
        productId: "p-2",
        title: "Escultura Basalto",
        sku: "BSL-99",
        status: "ACTIVE",
        unitsSold: 0,
        revenueMinor: 0,
        revenueFormatted: "US$ 0.00",
        revenueSharePercent: 0,
        stockOnHand: 2,
        immobilizedValueFormatted: "US$ 340.00",
      },
    ],
  },
  orders: {
    totalOrdersInWindow: 3,
    paidCount: 3,
    fulfilledCount: 2,
    awaitingPaymentCount: 0,
    cancelledCount: 0,
    refundedCount: 0,
    fulfillmentRatePercent: 66.7,
    cancellationRatePercent: 0,
    avgHoursToShip: 11.5,
    gateways: [
      {
        provider: "STRIPE",
        label: "Stripe (Tarjetas internacionales)",
        ordersCount: 3,
        volumeMinor: 48000,
        volumeFormatted: "US$ 480.00",
        sharePercent: 100,
      },
    ],
  },
  customers: {
    totalCustomersCount: 2,
    newCustomersInWindow: 2,
    repeatCustomersCount: 1,
    repeatPurchaseRatePercent: 50,
    averageLtvMinor: 24000,
    averageLtvFormatted: "US$ 240.00",
    topCustomers: [],
  },
  conversions: {
    overallConversionPercent: 15,
    cartAbandonmentPercent: 25,
    openAbandonedCartsCount: 1,
    bottleneckStageLabel: "Fricción entre Checkout y Pago confirmado",
    bottleneckRecommendation: "Activa recordatorios automáticos.",
    stages: [
      {
        id: "VISITS",
        stepCode: "01",
        label: "Sesiones en escaparate",
        description: "Visitas",
        count: 20,
        fromTopPercent: 100,
        stepPassPercent: 100,
      },
      {
        id: "CART_INTENT",
        stepCode: "02",
        label: "Adición a bolsa",
        description: "Bolsa",
        count: 6,
        fromTopPercent: 30,
        stepPassPercent: 30,
      },
      {
        id: "CHECKOUT_STARTED",
        stepCode: "03",
        label: "Inicio de checkout",
        description: "Checkout",
        count: 4,
        fromTopPercent: 20,
        stepPassPercent: 66.7,
      },
      {
        id: "PAID_PURCHASE",
        stepCode: "04",
        label: "Compra confirmada",
        description: "Pagado",
        count: 3,
        fromTopPercent: 15,
        stepPassPercent: 75,
      },
    ],
  },
};

describe("Epic 011 — RFC-4180 CSV Engine, Zero-Division Safety (`CB-03`), Analytics Suite, Help Center & CMS/Finance UI", () => {
  it("parses quoted RFC-4180 CSV rows, flags invalid prices, and round-trips serialization (`#038`)", () => {
    expect(safeRatePercent(0, 0)).toBe(0);
    expect(safeRatePercent(15, 0)).toBe(0);
    expect(safeRatePercent(3, 12)).toBe(25);

    const csv = serializeCatalogToCsv([
      {
        sku: "cer-01",
        title: 'Vasija "Obsidiana", Edición Sur',
        slug: "vasija-obsidiana",
        categorySlug: "ceramica",
        productKind: "PHYSICAL",
        status: "ACTIVE",
        priceMinor: 9500,
        compareAtPriceMinor: 12000,
        stockOnHand: 8,
        brandName: "Taller Sur",
        description: "Esmalte mineral, cocción alta.",
      },
    ]);

    const parsed = parseCatalogCsvRows(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.sku).toBe("CER-01");
    expect(parsed.rows[0]?.title).toBe('Vasija "Obsidiana", Edición Sur');

    const invalid = parseCatalogCsvRows(
      "sku,title,price_minor,compare_at_price_minor\nBAD-1,Pieza,-50,\nBAD-2,Pieza 2,5000,4000",
    );
    expect(invalid.rows).toHaveLength(0);
    expect(invalid.errors).toHaveLength(2);
  });

  it("renders `#071` Sales, `#072` Dead Stock, `#075` Funnel, `#038` CSV Workbench, and `#089` Help Center search", () => {
    const u1 = render(<SalesAnalyticsView data={MOCK_ANALYTICS} />);
    expect(screen.getAllByText("US$ 420.00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("US$ 160.00")).toBeInTheDocument();
    u1.unmount();

    const u2 = render(<ProductsAnalyticsView data={MOCK_ANALYTICS} />);
    expect(screen.getByText("Escultura Basalto")).toBeInTheDocument();
    expect(screen.getAllByText("US$ 340.00").length).toBeGreaterThanOrEqual(1);
    u2.unmount();

    const u3 = render(<ConversionsAnalyticsView data={MOCK_ANALYTICS} />);
    expect(
      screen.getByText("Fricción entre Checkout y Pago confirmado"),
    ).toBeInTheDocument();
    u3.unmount();

    const u4 = render(
      <CatalogImportExportView
        initialWorkspace={{
          store: {
            id: "st-011",
            slug: "atelier-sur",
            name: "Atelier Sur",
            currencyCode: "USD",
            planTier: "FREE",
          },
          role: "OWNER",
          quota: {
            activeOrDraftProductsCount: 3,
            maxProducts: 25,
            remainingSlots: 22,
          },
          totalExportableVariantsCount: 3,
          sampleTemplateCsv: buildSampleCatalogCsvTemplate("USD"),
          recentJobs: [],
        }}
      />,
    );
    expect(
      screen.getAllByText(/OBS-CER-101/i).length,
    ).toBeGreaterThanOrEqual(1);
    u4.unmount();

    const u5 = render(
      <MerchantHelpCenterView
        storeSlug="atelier-sur"
        storeName="Atelier Sur"
      />,
    );
    const searchInput = screen.getByRole("searchbox", {
      name: /Buscar en el centro de ayuda/i,
    });
    fireEvent.change(searchInput, { target: { value: "ITBMS" } });
    expect(
      screen.getAllByText(/Configuración de IVA, IGV o ITBMS/i).length,
    ).toBeGreaterThanOrEqual(1);
    u5.unmount();
  });

  it("renders `#007` Case Studies, `#009` Blog, `#123` Transactions, `#132` CMS Studio, and `#137` SaaS Finance Reports", () => {
    const viewer = {
      isAuthenticated: false,
      userFullName: null,
      primaryStoreSlug: null,
    };
    const sampleCase = {
      id: "cms-1",
      entryType: "CASE_STUDY" as const,
      slug: "casa-bruma",
      title: "Casa Bruma triplicó su conversión",
      excerpt: "Migración completa en Bogotá.",
      bodyMarkdown: "Resultados auditados.",
      category: "Diseño",
      authorName: "Camila Restrepo",
      readingMinutes: 4,
      companyName: "Casa Bruma",
      countryCode: "CO",
      headlineMetric: "+184% conversión móvil",
      quoteAuthorRole: "Cofundadora",
      coverImageUrl: null,
      isFeatured: true,
      status: "PUBLISHED" as const,
      publishedAt: "2026-12-14T10:00:00.000Z",
      updatedAt: "2026-12-14T10:00:00.000Z",
    };

    const u1 = render(
      <CommercialCaseStudiesView viewer={viewer} caseStudies={[sampleCase]} />,
    );
    expect(screen.getByText("+184% conversión móvil")).toBeInTheDocument();
    u1.unmount();

    const u2 = render(
      <CommercialBlogIndexView
        viewer={viewer}
        posts={[{ ...sampleCase, entryType: "BLOG_POST", slug: "iso-4217" }]}
      />,
    );
    expect(
      screen.getByText("Casa Bruma triplicó su conversión"),
    ).toBeInTheDocument();
    u2.unmount();

    const u3 = render(
      <SuperadminTransactionsView
        data={{
          summary: {
            totalInvoicesCount: 1,
            paidInvoicesCount: 1,
            failedOrPastDueCount: 0,
            voidedCount: 0,
            collectedUsdMinor: 4900,
            collectedUsdFormatted: "US$ 49.00",
            processedWebhooksCount: 1,
          },
          transactions: [
            {
              id: "tx-1",
              invoiceNumber: "SAAS-2026-001",
              storeId: "st-1",
              storeSlug: "atelier-sur",
              storeName: "Atelier Sur",
              planTier: "PROFESSIONAL",
              billingInterval: "MONTHLY",
              billingProvider: "STRIPE_BILLING",
              status: "PAID",
              amountUsdMinor: 4900,
              amountUsdFormatted: "US$ 49.00",
              paymentMethodLabel: "Visa •••• 4242",
              description: "Suscripción mensual",
              paidAt: "2026-12-14T10:00:00.000Z",
              createdAt: "2026-12-14T10:00:00.000Z",
            },
          ],
          webhookEvents: [],
        }}
      />,
    );
    expect(screen.getByText("SAAS-2026-001")).toBeInTheDocument();
    u3.unmount();

    const u4 = render(<SuperadminCmsView initialEntries={[sampleCase]} />);
    expect(
      screen.getByText(/CMS editorial del sitio comercial/i),
    ).toBeInTheDocument();
    u4.unmount();

    render(
      <SuperadminFinanceReportsView
        data={{
          kpis: {
            netMrrUsdMinor: 6800,
            netMrrUsdFormatted: "US$ 68.00",
            projectedArrUsdMinor: 81600,
            projectedArrUsdFormatted: "US$ 816.00",
            arpuUsdMinor: 3400,
            arpuUsdFormatted: "US$ 34.00",
            atRiskMrrUsdMinor: 0,
            atRiskMrrUsdFormatted: "US$ 0.00",
            paidSubscribersCount: 2,
            churnOrCancelingCount: 0,
            churnRatePercent: 0,
            collectedLifetimeUsdMinor: 6800,
            collectedLifetimeUsdFormatted: "US$ 68.00",
            activeSaasCouponsCount: 1,
          },
          tierBreakdown: [
            {
              tier: "PROFESSIONAL",
              label: "Professional",
              activeSubscriptionsCount: 1,
              trialingCount: 0,
              mrrUsdMinor: 4900,
              mrrUsdFormatted: "US$ 49.00",
              shareOfMrrPercent: 72.1,
            },
          ],
          gmvByCurrency: [
            {
              currencyCode: "CLP",
              paidOrdersCount: 4,
              gmvMinor: 180000,
              gmvFormatted: "$180.000",
            },
          ],
        }}
      />,
    );
    expect(screen.getAllByText("US$ 68.00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("$180.000")).toBeInTheDocument();
  });
});
