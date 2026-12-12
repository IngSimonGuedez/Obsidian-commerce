import { describe, expect, it } from "vitest";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  createTicketSchema,
  dashboardQuerySchema,
  generalSettingsSchema,
  notificationsPatchSchema,
  passwordChangeSchema,
  profileUpdateSchema,
  searchParamsToObject,
  sessionRevocationSchema,
  taxSettingsSchema,
} from "@/modules/merchant-admin/api-contracts";
import {
  InsufficientStoreRoleError,
  RateLimitExceededError,
  ResourceNotFoundError,
  StoreCurrencyLockedError,
  UnauthorizedSessionError,
} from "@/shared/domain/errors";

describe("Epic 004 — REST API Zod Contracts & HTTP Error Mapping", () => {
  it("validates dashboard, notifications, fiscal/tax settings, support tickets, and account schemas", () => {
    expect(
      dashboardQuerySchema.parse(
        searchParamsToObject("http://localhost:3000/api/stores/andina/dashboard?range=7d"),
      ),
    ).toEqual({ range: "7d" });

    expect(
      dashboardQuerySchema.parse(
        searchParamsToObject("http://localhost:3000/api/stores/andina/dashboard"),
      ),
    ).toEqual({ range: "30d" });

    expect(
      generalSettingsSchema.parse({
        storeName: "Casa Andina",
        legalName: "Casa Andina S.A.S.",
        taxId: "NIT 901.442.810-4",
        contactEmail: "",
        countryCode: "CO",
        defaultCurrencyCode: "COP",
        timezone: "America/Bogota",
      }).storeName,
    ).toBe("Casa Andina");

    expect(
      taxSettingsSchema.parse({
        taxLabel: "IVA",
        taxRateBasisPoints: 1900,
        taxInclusive: true,
      }),
    ).toEqual({
      taxLabel: "IVA",
      taxRateBasisPoints: 1900,
      taxInclusive: true,
    });

    // Rejects tax rates > 100% (10000 bps) or non-integer floats
    expect(() =>
      taxSettingsSchema.parse({
        taxLabel: "IVA",
        taxRateBasisPoints: 19.5,
        taxInclusive: true,
      }),
    ).toThrow();

    expect(
      createTicketSchema.parse({
        category: "BILLING",
        subject: "Consulta sobre facturación anual",
        message: "Quisiera confirmar el descuento del 20% al migrar a Starter anual.",
      }).priority,
    ).toBe("NORMAL");

    expect(
      notificationsPatchSchema.parse({
        action: "mark-all-read",
      }),
    ).toEqual({ action: "mark-all-read" });

    expect(
      profileUpdateSchema.parse({
        fullName: "Simón Guédez",
        preferredLocale: "es-419",
      }).preferredLocale,
    ).toBe("es-419");

    // Rejects rotating password to the exact same current password
    expect(() =>
      passwordChangeSchema.parse({
        currentPassword: "SamePassword!2026",
        newPassword: "SamePassword!2026",
      }),
    ).toThrow();

    expect(sessionRevocationSchema.parse({ scope: "others" })).toEqual({
      scope: "others",
    });
  });

  it("maps domain and Zod errors cleanly onto HTTP 400, 401, 403, 404, 409, and 429 JSON responses without leaking stacks", async () => {
    let zodErr: unknown;
    try {
      taxSettingsSchema.parse({
        taxLabel: "X",
        taxRateBasisPoints: -10,
        taxInclusive: true,
      });
    } catch (err) {
      zodErr = err;
    }

    const res400 = toApiErrorResponse(zodErr);
    expect(res400.status).toBe(400);
    expect((await res400.json()).error.code).toBe("VALIDATION_ERROR");

    const res401 = toApiErrorResponse(new UnauthorizedSessionError());
    expect(res401.status).toBe(401);

    const res403 = toApiErrorResponse(new InsufficientStoreRoleError());
    expect(res403.status).toBe(403);
    expect((await res403.json()).error.code).toBe("INSUFFICIENT_STORE_ROLE");

    const res404 = toApiErrorResponse(new ResourceNotFoundError("El ticket"));
    expect(res404.status).toBe(404);
    expect((await res404.json()).error.code).toBe("RESOURCE_NOT_FOUND");

    const res409 = toApiErrorResponse(new StoreCurrencyLockedError("COP"));
    expect(res409.status).toBe(409);
    expect((await res409.json()).error.code).toBe("STORE_CURRENCY_LOCKED");

    const res429 = toApiErrorResponse(new RateLimitExceededError(45));
    expect(res429.status).toBe(429);
    expect(res429.headers.get("Retry-After")).toBe("45");
  });
});
