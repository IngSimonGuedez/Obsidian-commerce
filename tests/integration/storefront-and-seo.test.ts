import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { AuthService } from "@/modules/identity/auth.service";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { auditLogs, stores } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 006 — Multi-Tenant Storefront, Draft/Publish Isolation & SEO (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerId: string;
  const storeSlug = "casa-sol-006";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const reg = await auth.register({
      email: "owner-006@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner Storefront 006",
    });
    ownerId = reg.user.id;

    await onboarding.completeOnboarding(ownerId, {
      companyName: "Casa Sol SAS",
      storeName: "Casa Sol",
      desiredSlug: storeSlug,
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
  });

  afterAll(async () => {
    await pg.close();
  });

  it("keeps draft theme edits isolated from live public storefront until explicitly published (RF-01)", async () => {
    const sf = new StorefrontService(db);
    const initial = await sf.getMerchantEditorWorkspace({
      actorUserId: ownerId,
      storeSlug,
    });

    const originalHeadline = initial.themeState.publishedConfig.hero.headline;

    await sf.saveThemeDraft({
      actorUserId: ownerId,
      storeSlug,
      config: {
        ...initial.themeState.draftConfig,
        templateId: "boutique-editorial",
        hero: {
          ...initial.themeState.draftConfig.hero,
          headline: "Nueva Temporada Secreta en Borrador",
        },
      },
    });

    // Public buyers still see original published headline
    const publicBefore = await sf.getPublicBootstrap({ storeSlug });
    expect(publicBefore?.theme.hero.headline).toBe(originalHeadline);

    // Store owner with previewDraft=true sees the draft headline
    const ownerPreview = await sf.getPublicBootstrap({
      storeSlug,
      previewDraft: true,
      viewerUserId: ownerId,
    });
    expect(ownerPreview?.isPreviewDraft).toBe(true);
    expect(ownerPreview?.theme.hero.headline).toBe(
      "Nueva Temporada Secreta en Borrador",
    );

    // Publish draft -> public storefront updates and records audit log
    await sf.publishOrDiscardDraft({
      actorUserId: ownerId,
      storeSlug,
      action: "publish",
    });

    const publicAfter = await sf.getPublicBootstrap({ storeSlug });
    expect(publicAfter?.theme.hero.headline).toBe(
      "Nueva Temporada Secreta en Borrador",
    );
    expect(publicAfter?.theme.templateId).toBe("boutique-editorial");

    const logs = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.actorUserId, ownerId),
          eq(auditLogs.action, "storefront.theme_published"),
        ),
      );
    expect(logs.length).toBeGreaterThanOrEqual(1);
  });

  it("exposes strictly ACTIVE products publicly, hides DRAFT/ARCHIVED (CB-01), and respects sitemap indexing (RF-03)", async () => {
    const catalog = new CatalogService(db);
    const sf = new StorefrontService(db);

    await catalog.createProduct({
      actorUserId: ownerId,
      storeSlug,
      title: "Vaso Basalto Activo",
      description: "Visible al público",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [],
      variants: [
        {
          title: "Estándar",
          sku: "VAS-ACT-01",
          optionValues: {},
          priceMinor: 3500,
          compareAtPriceMinor: null,
          stockOnHand: 10,
          lowStockThreshold: 2,
          weightGrams: 300,
          isDefault: true,
        },
      ],
    });

    await catalog.createProduct({
      actorUserId: ownerId,
      storeSlug,
      title: "Prototipo Borrador Privado",
      description: "No debe salir al público",
      productKind: "PHYSICAL",
      status: "DRAFT",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [],
      variants: [
        {
          title: "Estándar",
          sku: "PRT-DRF-01",
          optionValues: {},
          priceMinor: 9900,
          compareAtPriceMinor: null,
          stockOnHand: 5,
          lowStockThreshold: 1,
          weightGrams: 200,
          isDefault: true,
        },
      ],
    });

    const publicList = await sf.listPublicCatalogProducts({ storeSlug });
    expect(publicList.map((p) => p.title)).toContain("Vaso Basalto Activo");
    expect(publicList.map((p) => p.title)).not.toContain(
      "Prototipo Borrador Privado",
    );

    const draftDetail = await sf.getPublicProductDetail({
      storeSlug,
      productSlug: "prototipo-borrador-privado",
    });
    expect(draftDetail).toBeNull();

    // While store is DRAFT, sitemap must report indexable = false (`RF-03`)
    const sitemapDraft = await sf.buildSitemapData(storeSlug);
    expect(sitemapDraft?.indexable).toBe(false);

    // Promote store to ACTIVE -> sitemap becomes indexable and includes only ACTIVE product
    await db
      .update(stores)
      .set({ status: "ACTIVE" })
      .where(eq(stores.slug, storeSlug));

    const sitemapActive = await sf.buildSitemapData(storeSlug);
    expect(sitemapActive?.indexable).toBe(true);
    expect(
      sitemapActive?.urls.some((u) => u.path.endsWith("/products/vaso-basalto-activo")),
    ).toBe(true);
    expect(
      sitemapActive?.urls.some((u) =>
        u.path.endsWith("/products/prototipo-borrador-privado"),
      ),
    ).toBe(false);
  });

  it("provisions default legal pages and protects system legal pages from deletion (#059)", async () => {
    const sf = new StorefrontService(db);
    const workspace = await sf.getMerchantEditorWorkspace({
      actorUserId: ownerId,
      storeSlug,
    });

    const slugs = workspace.pages.map((p) => p.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(["shipping", "privacy", "terms", "about"]),
    );

    const shippingPage = workspace.pages.find((p) => p.slug === "shipping")!;
    await expect(
      sf.deletePage({
        actorUserId: ownerId,
        storeSlug,
        pageId: shippingPage.id,
      }),
    ).rejects.toThrow(/legales base/i);

    const custom = await sf.upsertPage({
      actorUserId: ownerId,
      storeSlug,
      slug: "garantia",
      title: "Garantía de Marca",
      bodyMarkdown: "Dos años de garantía directa.",
      isPublished: true,
    });
    expect(custom.slug).toBe("garantia");

    const publicPage = await sf.getPublicPage({
      storeSlug,
      pageSlug: "garantia",
    });
    expect(publicPage?.title).toBe("Garantía de Marca");

    await sf.deletePage({ actorUserId: ownerId, storeSlug, pageId: custom.id });
    expect(
      await sf.getPublicPage({ storeSlug, pageSlug: "garantia" }),
    ).toBeNull();
  });
});
