import { eq } from "drizzle-orm";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MerchantDashboardService } from "@/modules/analytics/merchant-dashboard.service";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { AuthService } from "@/modules/identity/auth.service";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";
import { SupportTicketService } from "@/modules/platform-ops/support-tickets.service";
import { findCountryPreset } from "@/modules/tenants/country-presets";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import {
  StoreSettingsService,
  simulateJurisdictionalTax,
} from "@/modules/tenants/store-settings.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";
import {
  InsufficientStoreRoleError,
  InvalidCredentialsError,
  ResourceNotFoundError,
  StoreCurrencyLockedError,
} from "@/shared/domain/errors";

describe("Epic 004 — Merchant Core, Fiscal/Tax Settings, Tickets & Session Security (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let auth: AuthService;
  let onboarding: OnboardingService;
  let settings: StoreSettingsService;
  let dashboard: MerchantDashboardService;
  let notifications: MerchantNotificationService;
  let tickets: SupportTicketService;
  let account: AccountSecurityService;

  let ownerAId: string;
  let ownerASessionDesktop: string;
  let ownerASessionMobile: string;
  let storeASlug: string;
  let storeAId: string;

  let ownerBId: string;
  let storeBSlug: string;
  let staffAId: string;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    auth = new AuthService(db);
    onboarding = new OnboardingService(db);
    settings = new StoreSettingsService(db);
    dashboard = new MerchantDashboardService(db);
    notifications = new MerchantNotificationService(db);
    tickets = new SupportTicketService(db);
    account = new AccountSecurityService(db);

    const regA = await auth.register({
      fullName: "Valeria Mendoza",
      email: "valeria@andina.co",
      password: "InitialPassword!2026",
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0",
      ipAddress: "190.24.10.12",
    });
    ownerAId = regA.user.id;
    ownerASessionDesktop = regA.sessionToken;

    const loginMobile = await auth.login({
      email: "valeria@andina.co",
      password: "InitialPassword!2026",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/605.1",
      ipAddress: "190.24.10.99",
    });
    ownerASessionMobile = loginMobile.sessionToken;

    const presetCo = findCountryPreset("CO");
    const createdA = await onboarding.completeOnboarding(ownerAId, {
      companyName: "Casa Andina S.A.S.",
      storeName: "Casa Andina",
      countryCode: presetCo.countryCode,
      defaultCurrencyCode: presetCo.currencyCode,
      timezone: presetCo.timezone,
      businessType: "Marca propia",
      commercialCategory: "Diseño y Hogar",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["mercadopago", "stripe"],
      shippingMethods: ["national-flat"],
    });
    storeASlug = createdA.store.slug;
    storeAId = createdA.store.id;

    const regB = await auth.register({
      fullName: "Mateo Silva",
      email: "mateo@pacifico.cl",
      password: "PacificPassword!2026",
    });
    ownerBId = regB.user.id;

    const presetCl = findCountryPreset("CL");
    const createdB = await onboarding.completeOnboarding(ownerBId, {
      companyName: "Pacífico SpA",
      storeName: "Estudio Pacífico",
      countryCode: presetCl.countryCode,
      defaultCurrencyCode: presetCl.currencyCode,
      timezone: presetCl.timezone,
      businessType: "Retail",
      commercialCategory: "Arquitectura",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-editorial",
      paymentMethods: ["stripe"],
      shippingMethods: ["pickup"],
    });
    storeBSlug = createdB.store.slug;

    const regStaff = await auth.register({
      fullName: "Camila Operadora",
      email: "camila@andina.co",
      password: "StaffPassword!2026",
    });
    staffAId = regStaff.user.id;
    await db.insert(schema.storeMemberships).values({
      storeId: storeAId,
      userId: staffAId,
      role: "STAFF",
    });
  }, 30_000);

  afterAll(async () => {
    await pg.close();
  });

  it("returns guided zero-NaN empty dashboard for a brand-new store and computes exact comparative period deltas once daily metrics arrive (#028)", async () => {
    const refDate = new Date("2026-12-11T15:00:00.000Z");

    const emptySnap = await dashboard.getDashboardSnapshot({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      range: "7d",
      referenceDate: refDate,
    });

    expect(emptySnap.hasRecordedActivity).toBe(false);
    expect(emptySnap.kpis.grossSalesMinor).toBe(0);
    expect(emptySnap.kpis.grossSalesDeltaPercent).toBe(0);
    expect(Number.isNaN(emptySnap.kpis.conversionRatePercent)).toBe(false);
    expect(emptySnap.activationChecklist.length).toBe(4);

    // Seed previous 7d window (2026-12-01) and current 7d window (2026-12-10)
    await dashboard.recordDailySnapshot({
      storeId: storeAId,
      metricDate: "2026-12-01",
      grossSalesMinor: 20_000_00,
      netRevenueMinor: 16_806_72,
      ordersCount: 4,
      pendingOrdersCount: 0,
      newCustomersCount: 3,
      visitsCount: 100,
    });
    await dashboard.recordDailySnapshot({
      storeId: storeAId,
      metricDate: "2026-12-10",
      grossSalesMinor: 30_000_00,
      netRevenueMinor: 25_210_08,
      ordersCount: 6,
      pendingOrdersCount: 2,
      newCustomersCount: 5,
      visitsCount: 120,
    });

    const activeSnap = await dashboard.getDashboardSnapshot({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      range: "7d",
      referenceDate: refDate,
    });

    expect(activeSnap.hasRecordedActivity).toBe(true);
    expect(activeSnap.kpis.grossSalesMinor).toBe(30_000_00);
    expect(activeSnap.kpis.grossSalesDeltaPercent).toBe(50);
    expect(activeSnap.kpis.pendingOrdersCount).toBe(2);
    expect(activeSnap.kpis.conversionRatePercent).toBe(5);
  });

  it("allows changing base currency before paid orders, blocks currency mutation once paidOrdersCount > 0 (CB-01), and blocks STAFF mutations (CB-03)", async () => {
    const initial = await settings.getSettings({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });
    expect(initial.store.defaultCurrencyCode).toBe("COP");
    expect(initial.currencyLocked).toBe(false);
    expect(initial.settings.taxLabel).toBe("IVA");
    expect(initial.settings.taxRateBasisPoints).toBe(1900);

    // STAFF can read settings but cannot mutate general or tax settings (CB-03)
    await expect(
      settings.updateGeneralSettings({
        actorUserId: staffAId,
        storeSlug: storeASlug,
        input: {
          storeName: "Intento Staff",
          countryCode: "CO",
          defaultCurrencyCode: "COP",
          timezone: "America/Bogota",
        },
      }),
    ).rejects.toThrowError(InsufficientStoreRoleError);

    // OWNER updates fiscal identity and switches currency COP -> USD while paidOrdersCount === 0
    const updatedBeforeOrders = await settings.updateGeneralSettings({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      input: {
        storeName: "Casa Andina Atelier",
        legalName: "Casa Andina Diseño S.A.S.",
        taxId: "NIT 901.442.810-4",
        contactEmail: "facturacion@andina.co",
        contactPhone: "+57 310 555 0192",
        fiscalAddress: "Calle 85 # 12-44, Oficina 402",
        city: "Bogotá",
        region: "Cundinamarca",
        countryCode: "CO",
        defaultCurrencyCode: "USD",
        timezone: "America/Bogota",
      },
    });
    expect(updatedBeforeOrders.store.defaultCurrencyCode).toBe("USD");
    expect(updatedBeforeOrders.settings.taxId).toBe("NIT 901.442.810-4");

    // Simulate first paid order arriving on Store A
    await db
      .update(schema.stores)
      .set({ paidOrdersCount: 1 })
      .where(eq(schema.stores.id, storeAId));

    // Attempting to switch USD -> MXN after first paid order fails with StoreCurrencyLockedError (409)
    await expect(
      settings.updateGeneralSettings({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        input: {
          storeName: "Casa Andina Atelier",
          legalName: "Casa Andina Diseño S.A.S.",
          taxId: "NIT 901.442.810-4",
          countryCode: "CO",
          defaultCurrencyCode: "MXN",
          timezone: "America/Bogota",
        },
      }),
    ).rejects.toThrowError(StoreCurrencyLockedError);

    // Updating fiscal fields WITHOUT changing currency still succeeds when locked
    const updatedSameCurrency = await settings.updateGeneralSettings({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      input: {
        storeName: "Casa Andina Oficial",
        legalName: "Casa Andina Diseño S.A.S.",
        taxId: "NIT 901.442.810-4",
        countryCode: "CO",
        defaultCurrencyCode: "USD",
        timezone: "America/Bogota",
      },
    });
    expect(updatedSameCurrency.store.name).toBe("Casa Andina Oficial");
    expect(updatedSameCurrency.currencyLocked).toBe(true);
  });

  it("updates jurisdictional tax rules (#067) and preserves exact minor-unit arithmetic across USD (2 dec.) and CLP (0 dec.)", async () => {
    const updatedTax = await settings.updateTaxSettings({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      input: {
        taxLabel: "IGV",
        taxRateBasisPoints: 1800,
        taxInclusive: false,
      },
    });

    expect(updatedTax.settings.taxLabel).toBe("IGV");
    expect(updatedTax.settings.taxRateBasisPoints).toBe(1800);
    expect(updatedTax.settings.taxInclusive).toBe(false);

    const usdExclusive = simulateJurisdictionalTax({
      sampleAmountMinor: 10000,
      currencyCode: "USD",
      taxRateBasisPoints: 1800,
      taxInclusive: false,
    });
    expect(usdExclusive.netMinor).toBe(10000);
    expect(usdExclusive.taxMinor).toBe(1800);
    expect(usdExclusive.grossMinor).toBe(11800);

    const clpInclusive = simulateJurisdictionalTax({
      sampleAmountMinor: 15990,
      currencyCode: "CLP",
      taxRateBasisPoints: 1900,
      taxInclusive: true,
    });
    expect(clpInclusive.netMinor + clpInclusive.taxMinor).toBe(15990);
    expect(clpInclusive.grossMinor).toBe(15990);
  });

  it("enforces strict Tenant A vs Tenant B isolation across notifications (#029), support tickets (#090), and settings", async () => {
    // Owner A has onboarding notifications seeded automatically
    const feedA = await notifications.listForStore({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });
    expect(feedA.items.length).toBeGreaterThanOrEqual(1);
    const targetNotificationId = feedA.items[0].id;

    // Owner B cannot access Store A notifications or mark Store A notificationId under Store B
    await expect(
      notifications.listForStore({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
      }),
    ).rejects.toThrowError(ResourceNotFoundError);

    await expect(
      notifications.markRead({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        notificationId: targetNotificationId,
      }),
    ).rejects.toThrowError(ResourceNotFoundError);

    // Owner A marks notification as read
    const marked = await notifications.markRead({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      notificationId: targetNotificationId,
    });
    expect(marked.isRead).toBe(true);

    // Owner A creates a support ticket (#090)
    const createdTicket = await tickets.createTicket({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      category: "TAXES_PAYMENTS",
      priority: "HIGH",
      subject: "Duda sobre configuración de retención IVA",
      message:
        "Necesito confirmar cómo aparece el NIT en el comprobante descargable de la orden.",
    });
    expect(createdTicket.ticket.status).toBe("OPEN");
    expect(createdTicket.ticket.ticketNumber).toMatch(/^TKT-\d{4}-[A-F0-9]{6}$/);
    expect(createdTicket.messages).toHaveLength(1);

    // Owner B cannot read or reply to Store A's ticket even knowing its UUID
    await expect(
      tickets.getTicketThread({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        ticketId: createdTicket.ticket.id,
      }),
    ).rejects.toThrowError(ResourceNotFoundError);

    await expect(
      tickets.replyToTicket({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        ticketId: createdTicket.ticket.id,
        message: "Intento de inyección cruzada entre tenants.",
      }),
    ).rejects.toThrowError(ResourceNotFoundError);

    // Owner A replies cleanly
    const replied = await tickets.replyToTicket({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      ticketId: createdTicket.ticket.id,
      message: "Adjunto datos fiscales actualizados en Configuración General.",
    });
    expect(replied.messages).toHaveLength(2);
  });

  it("updates user profile (#091), rotates password with scrypt, and revokes all remote sessions while preserving current session (#092 / CB-02)", async () => {
    const updatedProfile = await account.updateProfile(ownerAId, {
      fullName: "Valeria Mendoza Salazar",
      phone: "+57 310 555 0192",
      preferredLocale: "es-419",
    });
    expect(updatedProfile.fullName).toBe("Valeria Mendoza Salazar");
    expect(updatedProfile.phone).toBe("+57 310 555 0192");

    // Both desktop and mobile sessions are currently active
    const sessionsBefore = await account.listActiveSessions({
      actorUserId: ownerAId,
      currentSessionToken: ownerASessionDesktop,
    });
    expect(sessionsBefore).toHaveLength(2);
    expect(sessionsBefore.filter((s) => s.isCurrent)).toHaveLength(1);

    // Wrong current password fails
    await expect(
      account.changePassword({
        actorUserId: ownerAId,
        currentPassword: "WrongPassword!000",
        newPassword: "RotatedPassword!2027",
        currentSessionToken: ownerASessionDesktop,
      }),
    ).rejects.toThrowError(InvalidCredentialsError);

    // Revoking all remote sessions (CB-02) keeps desktop alive and kills mobile immediately
    const revocation = await account.revokeAllOtherSessions({
      actorUserId: ownerAId,
      currentSessionToken: ownerASessionDesktop,
    });
    expect(revocation.revokedCount).toBe(1);

    const desktopStillValid = await auth.resolveSession(ownerASessionDesktop);
    const mobileNowRevoked = await auth.resolveSession(ownerASessionMobile);
    expect(desktopStillValid?.user.id).toBe(ownerAId);
    expect(mobileNowRevoked).toBeNull();

    // Create a second session again and verify password rotation also revokes remote sessions
    const secondLogin = await auth.login({
      email: "valeria@andina.co",
      password: "InitialPassword!2026",
    });
    expect(await auth.resolveSession(secondLogin.sessionToken)).not.toBeNull();

    const rotation = await account.changePassword({
      actorUserId: ownerAId,
      currentPassword: "InitialPassword!2026",
      newPassword: "RotatedPassword!2027",
      currentSessionToken: ownerASessionDesktop,
    });
    expect(rotation.revokedRemoteSessions).toBe(1);
    expect(await auth.resolveSession(ownerASessionDesktop)).not.toBeNull();
    expect(await auth.resolveSession(secondLogin.sessionToken)).toBeNull();
  });
});
