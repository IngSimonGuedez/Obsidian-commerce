import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { StoreRepository } from "@/modules/tenants/store.repository";
import {
  createTenantContext,
  validateStoreSlug,
} from "@/modules/tenants/tenant-context";
import type { DatabaseClient } from "@/shared/db/client";
import * as schema from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";
import {
  InvalidStoreSlugError,
  ReservedStoreSlugError,
  StoreUnavailableError,
  TenantIsolationError,
} from "@/shared/domain/errors";

describe("Multi-tenant PostgreSQL isolation & immutable AuditService (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  beforeAll(async () => {
    pg = new PGlite();
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;

    // Apply real Drizzle-generated PostgreSQL migration SQL
    const drizzleDir = path.resolve(process.cwd(), "drizzle");
    const sqlFiles = fs
      .readdirSync(drizzleDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of sqlFiles) {
      const rawSql = fs.readFileSync(path.join(drizzleDir, file), "utf8");
      const statements = rawSql
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await pg.exec(stmt);
      }
    }
  });

  afterAll(async () => {
    await pg.close();
  });

  it("idempotently seeds all 9 LATAM and global currencies into PostgreSQL", async () => {
    const firstCount = await seedFoundationalCurrencies(db);
    const secondCount = await seedFoundationalCurrencies(db);

    expect(firstCount).toBe(9);
    expect(secondCount).toBe(9);

    const allCurrencies = await db.select().from(schema.currencies);
    expect(allCurrencies).toHaveLength(9);

    const clp = allCurrencies.find((c) => c.code === "CLP");
    expect(clp?.minorUnits).toBe(0);
  });

  it("blocks reserved and malformed store slugs before hitting the database", () => {
    expect(() => validateStoreSlug("admin")).toThrowError(ReservedStoreSlugError);
    expect(() => validateStoreSlug("api")).toThrowError(ReservedStoreSlugError);
    expect(() => validateStoreSlug("-bad-slug-")).toThrowError(InvalidStoreSlugError);
    expect(validateStoreSlug("  Atelier-Andino  ")).toBe("atelier-andino");
  });

  it("strictly isolates Store A from reading or mutating Store B data (cross-tenant negative tests)", async () => {
    const storeRepo = new StoreRepository(db);

    const [ownerA, ownerB, staffB] = await db
      .insert(schema.users)
      .values([
        {
          email: "owner.a@atelier.mx",
          passwordHash: "argon2id$hashed-a",
          fullName: "Simón México",
        },
        {
          email: "owner.b@estudio.co",
          passwordHash: "argon2id$hashed-b",
          fullName: "Valeria Colombia",
        },
        {
          email: "staff.b@estudio.co",
          passwordHash: "argon2id$hashed-staff",
          fullName: "Colaborador Bogotá",
        },
      ])
      .returning();

    const storeA = await storeRepo.createStoreWithOwner({
      ownerUserId: ownerA.id,
      slug: "atelier-mx",
      name: "Atelier México",
      countryCode: "MX",
      defaultCurrencyCode: "MXN",
      timezone: "America/Mexico_City",
    });

    const storeB = await storeRepo.createStoreWithOwner({
      ownerUserId: ownerB.id,
      slug: "estudio-co",
      name: "Estudio Bogotá",
      countryCode: "CO",
      defaultCurrencyCode: "COP",
      timezone: "America/Bogota",
    });

    const tenantA = createTenantContext({
      storeId: storeA.id,
      storeSlug: storeA.slug,
      status: storeA.status,
      requireActive: true,
    });

    const tenantB = createTenantContext({
      storeId: storeB.id,
      storeSlug: storeB.slug,
      status: storeB.status,
      requireActive: true,
    });

    const addedStaffB = await storeRepo.addMemberToTenant(tenantB, {
      userId: staffB.id,
      role: "STAFF",
    });

    // 1. Tenant A only sees its own 1 membership, never Store B's 2 memberships
    const membersInA = await storeRepo.listMembershipsForTenant(tenantA);
    const membersInB = await storeRepo.listMembershipsForTenant(tenantB);
    expect(membersInA).toHaveLength(1);
    expect(membersInB).toHaveLength(2);

    // 2. Passing Store B's membership ID under Tenant A's context returns null (CB-04)
    const crossReadAttempt = await storeRepo.findMembershipByIdForTenant(
      tenantA,
      addedStaffB.id,
    );
    expect(crossReadAttempt).toBeNull();

    // 3. Attempting to update Store B's profile while authenticated in Tenant A is rejected
    const crossUpdateAttempt = await storeRepo.updateProfileForTenant(
      tenantA,
      storeB.id,
      { name: "Intento Intrusivo" },
    );
    expect(crossUpdateAttempt).toBeNull();

    const untouchedB = await storeRepo.findBySlug("estudio-co");
    expect(untouchedB?.name).toBe("Estudio Bogotá");

    // 4. Empty storeId or suspended public store throws domain isolation errors
    expect(() =>
      createTenantContext({ storeId: "", storeSlug: "x", status: "ACTIVE" }),
    ).toThrowError(TenantIsolationError);

    expect(() =>
      createTenantContext({
        storeId: storeA.id,
        storeSlug: storeA.slug,
        status: "SUSPENDED",
        requireActive: true,
      }),
    ).toThrowError(StoreUnavailableError);
  });

  it("persists UTC audit logs isolated by tenant and redacts accidental secrets", async () => {
    const storeRepo = new StoreRepository(db);
    const auditService = new AuditService(db);

    const storeA = await storeRepo.findBySlug("atelier-mx");
    const storeB = await storeRepo.findBySlug("estudio-co");
    expect(storeA).not.toBeNull();
    expect(storeB).not.toBeNull();

    await auditService.record({
      storeId: storeA!.id,
      actorUserId: storeA!.ownerUserId,
      action: "store.payment_gateway.updated",
      entityType: "payment_provider",
      entityId: "mercadopago",
      metadata: {
        provider: "mercadopago",
        apiKey: "APP_USR-123456-SECRET",
        nested: {
          webhookSecret: "whsec_live_99999",
          country: "MX",
        },
      },
    });

    await auditService.record({
      storeId: storeB!.id,
      actorUserId: storeB!.ownerUserId,
      action: "store.created",
      entityType: "store",
      entityId: storeB!.id,
      metadata: { currency: "COP" },
    });

    const tenantA = createTenantContext({
      storeId: storeA!.id,
      storeSlug: storeA!.slug,
      status: storeA!.status,
    });

    const logsA = await auditService.listForTenant(tenantA);
    expect(logsA).toHaveLength(1);
    expect(logsA[0].action).toBe("store.payment_gateway.updated");
    expect(logsA[0].metadata).toEqual({
      provider: "mercadopago",
      apiKey: "[REDACTED]",
      nested: {
        webhookSecret: "[REDACTED]",
        country: "MX",
      },
    });
    expect(logsA[0].createdAt).toBeInstanceOf(Date);
  });
});
