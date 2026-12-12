import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "@/modules/identity/auth.service";
import { SlidingWindowRateLimiter } from "@/modules/identity/rate-limiter";
import { findCountryPreset } from "@/modules/tenants/country-presets";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";
import {
  EmailAlreadyRegisteredError,
  EmailVerificationRequiredError,
  FreeStoreLimitReachedError,
  InvalidOrExpiredActionTokenError,
  RateLimitExceededError,
} from "@/shared/domain/errors";

describe("AuthService & OnboardingService end-to-end PostgreSQL lifecycle", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let auth: AuthService;
  let onboarding: OnboardingService;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    auth = new AuthService(db);
    onboarding = new OnboardingService(db);
  });

  afterAll(async () => {
    await pg.close();
  });

  it("registers user with scrypt + SHA-256 hashed session, blocks duplicate email, and routes 0-store login to /onboarding", async () => {
    const reg = await auth.register({
      fullName: "Simón Guédez",
      email: "Simon@Obsidian.app",
      password: "SuperSecurePassword!2026",
    });

    expect(reg.user.email).toBe("simon@obsidian.app");
    expect(reg.user.emailVerified).toBe(false);
    expect(reg.nextPath).toBe("/onboarding");

    // Raw session token is never stored in PostgreSQL
    const storedSessions = await db.select().from(schema.authSessions);
    expect(storedSessions[0].tokenHash).not.toBe(reg.sessionToken);
    expect(storedSessions[0].tokenHash).toHaveLength(64);

    await expect(
      auth.register({
        fullName: "Duplicado",
        email: "simon@obsidian.app",
        password: "AnotherPassword123!",
      }),
    ).rejects.toThrowError(EmailAlreadyRegisteredError);

    const loginZero = await auth.login({
      email: "simon@obsidian.app",
      password: "SuperSecurePassword!2026",
    });
    expect(loginZero.nextPath).toBe("/onboarding");
  });

  it("provisions DRAFT store before email verification, requires verification to publish ACTIVE, and enforces 2-Free-store quota", async () => {
    const session = await auth.login({
      email: "simon@obsidian.app",
      password: "SuperSecurePassword!2026",
    });

    const coPreset = findCountryPreset("CO");
    expect(coPreset.currencyCode).toBe("COP");
    expect(coPreset.timezone).toBe("America/Bogota");

    // Store 1 created immediately in DRAFT (unverified email)
    const first = await onboarding.completeOnboarding(session.user.id, {
      companyName: "Grupo Andino SAS",
      storeName: "Atelier Sur",
      countryCode: coPreset.countryCode,
      defaultCurrencyCode: coPreset.currencyCode,
      timezone: coPreset.timezone,
      businessType: "Marca propia",
      commercialCategory: "Diseño e Iluminación",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["mercadopago", "stripe"],
      shippingMethods: ["national-flat"],
    });

    expect(first.store.slug).toBe("atelier-sur");
    expect(first.store.status).toBe("DRAFT");

    // Single-store login routes directly to /stores/atelier-sur
    const loginOne = await auth.login({
      email: "simon@obsidian.app",
      password: "SuperSecurePassword!2026",
    });
    expect(loginOne.nextPath).toBe("/stores/atelier-sur");

    // Cannot publish while email is unverified
    await expect(
      onboarding.publishStore({
        actorUserId: session.user.id,
        storeSlug: "atelier-sur",
      }),
    ).rejects.toThrowError(EmailVerificationRequiredError);

    // Issue and consume single-use email verification token
    const verifyToken = await auth.issueEmailVerificationToken(session.user.id);
    const verifiedUser = await auth.verifyEmail(verifyToken);
    expect(verifiedUser.emailVerified).toBe(true);

    // Replaying consumed token fails
    await expect(auth.verifyEmail(verifyToken)).rejects.toThrowError(
      InvalidOrExpiredActionTokenError,
    );

    // Now publishing store 1 succeeds -> ACTIVE
    const published = await onboarding.publishStore({
      actorUserId: session.user.id,
      storeSlug: "atelier-sur",
    });
    expect(published.status).toBe("ACTIVE");

    // Store 2 with colliding name auto-adjusts to `atelier-sur-2` and starts ACTIVE (owner already verified)
    const second = await onboarding.completeOnboarding(session.user.id, {
      companyName: "Grupo Andino MX",
      storeName: "Atelier Sur",
      countryCode: "MX",
      defaultCurrencyCode: "MXN",
      timezone: "America/Mexico_City",
      businessType: "Marca propia",
      commercialCategory: "Mobiliario",
      productFocus: "HYBRID",
      themeTemplateId: "obsidian-editorial",
      paymentMethods: ["stripe"],
      shippingMethods: ["express"],
    });
    expect(second.store.slug).toBe("atelier-sur-2");
    expect(second.wasSlugAdjusted).toBe(true);
    expect(second.store.status).toBe("ACTIVE");

    // Multi-store login (2+ stores) routes to /stores selector
    const loginTwo = await auth.login({
      email: "simon@obsidian.app",
      password: "SuperSecurePassword!2026",
    });
    expect(loginTwo.nextPath).toBe("/stores");

    // 3rd FREE store by same owner is blocked by FreeStoreLimitReachedError
    await expect(
      onboarding.completeOnboarding(session.user.id, {
        companyName: "Tercera Marca",
        storeName: "Tercera Tienda Gratis",
        countryCode: "CL",
        defaultCurrencyCode: "CLP",
        timezone: "America/Santiago",
        businessType: "Retail",
        commercialCategory: "Moda",
        productFocus: "PHYSICAL",
        themeTemplateId: "obsidian-monolith",
        paymentMethods: ["mercadopago"],
        shippingMethods: ["pickup"],
      }),
    ).rejects.toThrowError(FreeStoreLimitReachedError);
  });

  it("resets password once, revokes existing sessions, and enforces rate limiting", async () => {
    const activeLogin = await auth.login({
      email: "simon@obsidian.app",
      password: "SuperSecurePassword!2026",
    });

    const beforeReset = await auth.resolveSession(activeLogin.sessionToken);
    expect(beforeReset).not.toBeNull();

    const recovery = await auth.requestPasswordReset("simon@obsidian.app");
    expect(recovery.resetToken).not.toBeNull();

    await auth.resetPassword({
      rawResetToken: recovery.resetToken!,
      newPassword: "UpdatedObsidianKey!99",
    });

    // Previous session was automatically revoked upon password change
    const afterReset = await auth.resolveSession(activeLogin.sessionToken);
    expect(afterReset).toBeNull();

    // Sliding window rate limiter blocks brute force
    const limiter = new SlidingWindowRateLimiter({ maxAttempts: 3, windowMs: 60_000 });
    limiter.consume("127.0.0.1:simon@obsidian.app", 1000);
    limiter.consume("127.0.0.1:simon@obsidian.app", 2000);
    limiter.consume("127.0.0.1:simon@obsidian.app", 3000);
    expect(() =>
      limiter.consume("127.0.0.1:simon@obsidian.app", 4000),
    ).toThrowError(RateLimitExceededError);
  });
});
