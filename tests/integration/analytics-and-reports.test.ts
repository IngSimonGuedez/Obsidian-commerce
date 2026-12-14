import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MerchantAnalyticsService } from "@/modules/analytics/merchant-analytics.service";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { CatalogCsvService } from "@/modules/catalog/catalog-csv.service";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { AuthService } from "@/modules/identity/auth.service";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { SaasFinanceReportsService } from "@/modules/superadmin/saas-finance.service";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { auditLogs, inventoryMovements } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 011 — Multi-Tenant Analytics (`#071`–`#075`), ACID CSV Import/Quota (`#038`), CMS Draft Isolation (`#132`/`#007`/`#009`) & SaaS Finance (`#123`/`#137`)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  let superadminAndOwnerAId: string;
  let regularOwnerBId: string;
  const storeASlug = "atelier-analytics-a";
  const storeBSlug = "atelier-analytics-b";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const superadmin = new SuperadminService(db);

    const regA = await auth.register({
      email: "owner-011-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Analytics A",
    });
    superadminAndOwnerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);
    await superadmin.claimInitialLocalSuperadmin(superadminAndOwnerAId);

    await onboarding.completeOnboarding(superadminAndOwnerAId, {
      companyName: "Atelier Analytics A SAS",
      storeName: "Atelier Analytics A",
      desiredSlug: storeASlug,
      countryCode: "CO",
      defaultCurrencyCode: "USD",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["stripe"],
      shippingMethods: ["national-flat"],
    });
    await onboarding.publishStore({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
    });

    const regB = await auth.register({
      email: "owner-011-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Analytics B",
    });
    regularOwnerBId = regB.user.id;
    await auth.verifyEmail(regB.verificationToken);

    await onboarding.completeOnboarding(regularOwnerBId, {
      companyName: "Atelier Analytics B SpA",
      storeName: "Atelier Analytics B",
      desiredSlug: storeBSlug,
      countryCode: "CL",
      defaultCurrencyCode: "CLP",
      timezone: "America/Santiago",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["mercadopago"],
      shippingMethods: ["national-flat"],
    });
    await onboarding.publishStore({
      actorUserId: regularOwnerBId,
      storeSlug: storeBSlug,
    });
  });

  afterAll(async () => {
    await pg.close();
  });

  it("imports CSV catalog with Kardex movements, enforces `CB-02` SKU strategies, isolates tenants, and blocks Free plan quota overflow (`CB-01`)", async () => {
    const csvSvc = new CatalogCsvService(db);

    const batchCsv = [
      "sku,title,slug,category_slug,product_kind,status,price_minor,compare_at_price_minor,stock_on_hand,brand_name,description",
      "CSV-A-01,Lámpara Estudio A,lampara-estudio-a,iluminacion,PHYSICAL,ACTIVE,15000,19000,10,Atelier A,Pieza principal",
      "CSV-A-02,Escultura Sin Movimiento,escultura-sin-movimiento,escultura,PHYSICAL,ACTIVE,22000,,4,Atelier A,Pieza dead stock",
    ].join("\n");

    const imported = await csvSvc.importStoreCatalogCsv({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      filename: "catalogo-inicial.csv",
      csvContent: batchCsv,
      duplicateStrategy: "REJECT_DUPLICATES",
    });

    expect(imported.job.importedCount).toBe(2);
    expect(imported.job.skippedCount).toBe(0);

    // Kardex `INITIAL_SEED` movements must be recorded for both physical items
    const movements = await db.select().from(inventoryMovements);
    expect(
      movements.filter((m) => m.reason === "INITIAL_SEED").length,
    ).toBeGreaterThanOrEqual(2);

    // `CB-02` REJECT_DUPLICATES blocks re-importing existing SKU in same store
    await expect(
      csvSvc.importStoreCatalogCsv({
        actorUserId: superadminAndOwnerAId,
        storeSlug: storeASlug,
        csvContent: batchCsv,
        duplicateStrategy: "REJECT_DUPLICATES",
      }),
    ).rejects.toMatchObject({ code: "DUPLICATE_SKU" });

    // `CB-02` SKIP_EXISTING skips `CSV-A-01` cleanly and imports `CSV-A-03`
    const mixedCsv = [
      "sku,title,price_minor,stock_on_hand,status",
      "CSV-A-01,Duplicada,15000,3,ACTIVE",
      "CSV-A-03,Bandeja Piedra,9000,5,ACTIVE",
    ].join("\n");

    const skippedRes = await csvSvc.importStoreCatalogCsv({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      csvContent: mixedCsv,
      duplicateStrategy: "SKIP_EXISTING",
    });
    expect(skippedRes.job.importedCount).toBe(1);
    expect(skippedRes.job.skippedCount).toBe(1);

    // `RNF-01`: Store B (CLP) exports 0 rows of Store A and CAN use `CSV-A-01` in its own isolated catalog
    const exportBEmpty = await csvSvc.exportStoreCatalogCsv({
      actorUserId: regularOwnerBId,
      storeSlug: storeBSlug,
    });
    expect(exportBEmpty.rowsCount).toBe(0);

    // `CB-01`: Free plan allows max 25 products — attempting to import 26 rows into Store B fails atomically with 0 leaked rows
    const overflowLines = ["sku,title,price_minor,stock_on_hand,status"];
    for (let i = 1; i <= 26; i += 1) {
      overflowLines.push(`CLP-SKU-${i},Pieza Chile ${i},35000,2,ACTIVE`);
    }

    await expect(
      csvSvc.importStoreCatalogCsv({
        actorUserId: regularOwnerBId,
        storeSlug: storeBSlug,
        csvContent: overflowLines.join("\n"),
      }),
    ).rejects.toMatchObject({ code: "PLAN_PRODUCT_LIMIT_REACHED" });

    const exportBAfterFailedOverflow = await csvSvc.exportStoreCatalogCsv({
      actorUserId: regularOwnerBId,
      storeSlug: storeBSlug,
    });
    expect(exportBAfterFailedOverflow.rowsCount).toBe(0);
  });

  it("computes division-safe empty analytics (`CB-03`) for Store B and accurate multi-tenant sales, dead stock, repeat LTV & funnel for Store A (`#071`–`#075`)", async () => {
    const analytics = new MerchantAnalyticsService(db);
    const checkout = new OrdersCheckoutService(db);
    const marketing = new MarketingService(db);

    // Brand-new Store B with 0 orders returns exact 0s with zero NaN (`CB-03`)
    const emptyB = await analytics.getAnalyticsWorkspace({
      actorUserId: regularOwnerBId,
      storeSlug: storeBSlug,
      range: "30d",
    });
    expect(emptyB.sales.grossSalesMinor).toBe(0);
    expect(emptyB.sales.averageOrderValueMinor).toBe(0);
    expect(emptyB.customers.repeatPurchaseRatePercent).toBe(0);
    expect(emptyB.conversions.overallConversionPercent).toBe(0);
    expect(Number.isNaN(emptyB.sales.grossDeltaPercent)).toBe(false);

    // Place 2 paid Stripe orders from the same buyer on `CSV-A-01` in Store A (leaving `CSV-A-02` & `CSV-A-03` as Dead Stock!)
    const variantA01 = await db.query.catalogProductVariants.findFirst({
      where: (t, { eq: eqFn }) => eqFn(t.sku, "CSV-A-01"),
    });
    expect(variantA01).toBeDefined();

    const quote = await checkout.quotePublicCart({
      storeSlug: storeASlug,
      items: [{ variantId: variantA01!.id, quantity: 2 }],
    });

    const order1 = await checkout.placePublicOrder({
      storeSlug: storeASlug,
      idempotencyKey: "ord-011-a1",
      buyerEmail: "comprador-vip@cliente.co",
      buyerName: "Elena Montoya",
      buyerPhone: "+57 300 111 2233",
      shippingMethodCode: quote.selectedShippingCode,
      shippingAddress: {
        addressLine1: "Cra 11 #82-01",
        city: "Bogotá",
        region: "Cundinamarca",
        countryCode: "CO",
      },
      paymentProvider: "STRIPE",
      sandboxOutcome: "INSTANT_APPROVED",
      items: [{ variantId: variantA01!.id, quantity: 2 }],
    });

    const order2 = await checkout.placePublicOrder({
      storeSlug: storeASlug,
      idempotencyKey: "ord-011-a2",
      buyerEmail: "comprador-vip@cliente.co",
      buyerName: "Elena Montoya",
      buyerPhone: "+57 300 111 2233",
      shippingMethodCode: quote.selectedShippingCode,
      shippingAddress: {
        addressLine1: "Cra 11 #82-01",
        city: "Bogotá",
        region: "Cundinamarca",
        countryCode: "CO",
      },
      paymentProvider: "STRIPE",
      sandboxOutcome: "INSTANT_APPROVED",
      items: [{ variantId: variantA01!.id, quantity: 1 }],
    });

    expect(order1.paymentStatus).toBe("PAID");
    expect(order2.paymentStatus).toBe("PAID");

    // Approve a partial `#044` return of $50.00 (5000 minor) on order2
    const afterCreateRet = await marketing.createReturnRequest({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      orderId: order2.id,
      reason: "Ajuste menor de acabado",
      refundAmountMinor: 5000,
      restockItems: false,
    });
    await marketing.resolveReturnRequest({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      returnId: afterCreateRet.returns[0]!.id,
      decision: "APPROVE_REFUND",
      resolutionNote: "Reembolso parcial aprobado",
    });

    const reportA = await analytics.getAnalyticsWorkspace({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      range: "30d",
    });

    expect(reportA.sales.paidOrdersCount).toBe(2);
    expect(reportA.sales.refundedMinor).toBe(5000);
    expect(reportA.products.totalUnitsSold).toBe(3);
    expect(reportA.products.deadStockCount).toBe(2); // CSV-A-02 and CSV-A-03 have stock > 0 and 0 sales
    expect(reportA.customers.totalCustomersCount).toBe(1);
    expect(reportA.customers.repeatCustomersCount).toBe(1);
    expect(reportA.customers.repeatPurchaseRatePercent).toBe(100);
    expect(reportA.conversions.stages).toHaveLength(4);

    // Verify Store B still sees 0 orders (`RNF-01` strict tenant isolation)
    const verifyB = await analytics.getAnalyticsWorkspace({
      actorUserId: regularOwnerBId,
      storeSlug: storeBSlug,
      range: "30d",
    });
    expect(verifyB.sales.paidOrdersCount).toBe(0);
    expect(verifyB.products.totalUnitsSold).toBe(0);
  });

  it("enforces `DRAFT` vs `PUBLISHED` isolation in `#132` CMS (`CB-04`) and consolidates `#123`/`#137` SaaS USD MRR + multi-currency GMV", async () => {
    const cms = new PlatformCmsService(db);
    const finance = new SaasFinanceReportsService(db);
    const billing = new BillingSaasService(db);

    // Non-superadmin blocked from CMS mutations & SaaS financial reports
    await expect(
      cms.listAllCmsEntries(regularOwnerBId),
    ).rejects.toMatchObject({ code: "SUPERADMIN_REQUIRED" });
    await expect(
      finance.getFinanceReportsWorkspace(regularOwnerBId),
    ).rejects.toMatchObject({ code: "SUPERADMIN_REQUIRED" });

    // Superadmin creates a `DRAFT` blog post — must NOT leak to public `/blog` (`CB-04`)
    const draftPost = await cms.saveCmsEntry(superadminAndOwnerAId, {
      entryType: "BLOG_POST",
      slug: "borrador-confidencial-011",
      title: "Borrador Confidencial Fase 2",
      excerpt: "Resumen interno en revisión editorial antes de salir en vivo.",
      bodyMarkdown: "Contenido técnico completo en preparación por arquitectura.",
      category: "Ingeniería",
      authorName: "Saimon",
      status: "DRAFT",
    });

    expect(
      await cms.getPublishedBlogPostBySlug("borrador-confidencial-011"),
    ).toBeNull();
    const publicBefore = await cms.listPublishedBlogPosts();
    expect(
      publicBefore.some((p) => p.slug === "borrador-confidencial-011"),
    ).toBe(false);

    // Publish entry -> immediately visible on `#009` + audited in `audit_logs`
    await cms.setCmsEntryStatus({
      actorUserId: superadminAndOwnerAId,
      entryId: draftPost.id,
      status: "PUBLISHED",
    });
    const livePost = await cms.getPublishedBlogPostBySlug(
      "borrador-confidencial-011",
    );
    expect(livePost?.title).toBe("Borrador Confidencial Fase 2");

    const cmsAuditRows = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "SUPERADMIN_CMS_ENTRY_STATUS_CHANGED"));
    expect(cmsAuditRows.length).toBeGreaterThanOrEqual(1);

    // Activate a paid PROFESSIONAL subscription on Store A (startTrial: false -> immediate invoice + $49 MRR)
    await billing.changeStorePlan({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      targetTier: "PROFESSIONAL",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: false,
      idempotencyKey: "sub-011-pro-1",
    });

    const txWorkspace = await finance.getTransactionsWorkspace(
      superadminAndOwnerAId,
    );
    expect(txWorkspace.summary.paidInvoicesCount).toBeGreaterThanOrEqual(1);
    expect(txWorkspace.summary.collectedUsdMinor).toBe(4900);

    const finReport = await finance.getFinanceReportsWorkspace(
      superadminAndOwnerAId,
    );
    expect(finReport.kpis.netMrrUsdMinor).toBe(4900);
    expect(finReport.kpis.projectedArrUsdMinor).toBe(58800);
    expect(finReport.kpis.paidSubscribersCount).toBe(1);
    expect(
      finReport.gmvByCurrency.some((g) => g.currencyCode === "USD"),
    ).toBe(true);
  });
});
