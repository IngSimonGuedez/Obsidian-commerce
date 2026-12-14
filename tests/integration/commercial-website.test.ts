import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { commercialContactSchema } from "@/modules/commercial/api-contracts";
import {
  CONTACT_RATE_LIMIT_MAX_SUBMISSIONS,
  CommercialService,
} from "@/modules/commercial/commercial.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { auditLogs, commercialLeads } from "@/shared/db/schema";

describe("Epic 002 — Commercial Contact Lead Persistence, Validation & Rate-Limiting (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("rejects empty or malformed contact payloads with descriptive field errors (`RF-02`)", () => {
    const result = commercialContactSchema.safeParse({
      fullName: "A",
      workEmail: "correo-invalido",
      companyName: "",
      message: "corto",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path[0]);
      expect(paths).toContain("fullName");
      expect(paths).toContain("workEmail");
      expect(paths).toContain("companyName");
      expect(paths).toContain("message");
    }
  });

  it("persists validated commercial leads with audit log trail and blocks burst spam with HTTP 429 (`CB-01`)", async () => {
    const service = new CommercialService(db);
    const fingerprint = "190.24.11.88";

    for (let i = 1; i <= CONTACT_RATE_LIMIT_MAX_SUBMISSIONS; i += 1) {
      const submitted = await service.submitContactLead({
        fullName: "Camila Mendoza",
        workEmail: `camila-${i}@atelierandino.co`,
        companyName: "Atelier Andino SAS",
        countryCode: "CO",
        monthlyVolumeBand: "10K_TO_100K",
        topic: "ENTERPRISE_MIGRATION",
        message:
          "Buscamos migrar 3 tiendas regionales con catálogo híbrido y cobros en COP y USD.",
        requesterFingerprint: fingerprint,
      });

      expect(submitted.referenceCode).toMatch(/^LEAD-\d{4}-\d{4}-[A-Z0-9]+$/);
    }

    const storedLeads = await db.select().from(commercialLeads);
    expect(storedLeads.length).toBe(CONTACT_RATE_LIMIT_MAX_SUBMISSIONS);

    const auditEntries = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "COMMERCIAL_CONTACT_LEAD_SUBMITTED"));
    expect(auditEntries.length).toBe(CONTACT_RATE_LIMIT_MAX_SUBMISSIONS);

    // 4th automated submission within the 15-minute window MUST be blocked with HTTP 429 (`CB-01`)
    await expect(
      service.submitContactLead({
        fullName: "Bot Automatizado",
        workEmail: "spam@bot.test",
        companyName: "Spam Corp",
        countryCode: "US",
        monthlyVolumeBand: "NEW_LAUNCH",
        topic: "SALES_INQUIRY",
        message: "Intento automatizado repetitivo desde la misma dirección IP.",
        requesterFingerprint: fingerprint,
      }),
    ).rejects.toMatchObject({
      code: "TOO_MANY_CONTACT_REQUESTS",
      httpStatus: 429,
    });
  });
});
