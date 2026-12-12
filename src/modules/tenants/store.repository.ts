import { and, eq } from "drizzle-orm";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeMemberships,
  stores,
  type StoreMemberRole,
  type StoreStatus,
} from "@/shared/db/schema";
import type { CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";
import {
  assertTenantContext,
  validateStoreSlug,
  type TenantContext,
} from "@/modules/tenants/tenant-context";

export interface CreateStoreInput {
  ownerUserId: string;
  slug: string;
  name: string;
  countryCode: string;
  defaultCurrencyCode: CurrencyCode;
  timezone: string;
  status?: StoreStatus;
}

/**
 * Repository governing root store provisioning and strictly tenant-scoped membership/profile queries.
 */
export class StoreRepository {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Atomically creates a new merchant store and assigns the creator as `OWNER` in `store_memberships`.
   */
  public async createStoreWithOwner(input: CreateStoreInput) {
    const validSlug = validateStoreSlug(input.slug);

    return this.db.transaction(async (tx) => {
      const [createdStore] = await tx
        .insert(stores)
        .values({
          slug: validSlug,
          name: input.name.trim(),
          status: input.status ?? "ACTIVE",
          countryCode: input.countryCode.trim().toUpperCase(),
          defaultCurrencyCode: input.defaultCurrencyCode,
          timezone: input.timezone.trim(),
          ownerUserId: input.ownerUserId,
        })
        .returning();

      await tx.insert(storeMemberships).values({
        storeId: createdStore.id,
        userId: input.ownerUserId,
        role: "OWNER",
      });

      return createdStore;
    });
  }

  /**
   * Resolves a store by its public slug during host/route classification.
   */
  public async findBySlug(rawSlug: string) {
    const normalized = rawSlug.trim().toLowerCase();
    const [found] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, normalized))
      .limit(1);

    return found ?? null;
  }

  /**
   * Lists team memberships strictly isolated to `tenant.storeId`.
   */
  public async listMembershipsForTenant(tenant: TenantContext) {
    assertTenantContext(tenant);

    return this.db
      .select()
      .from(storeMemberships)
      .where(eq(storeMemberships.storeId, tenant.storeId));
  }

  /**
   * Finds a specific membership by ID only if it belongs to `tenant.storeId`.
   * Prevents cross-tenant ID enumeration (`CB-04`).
   */
  public async findMembershipByIdForTenant(
    tenant: TenantContext,
    membershipId: string,
  ) {
    assertTenantContext(tenant);

    const [found] = await this.db
      .select()
      .from(storeMemberships)
      .where(
        and(
          eq(storeMemberships.id, membershipId),
          eq(storeMemberships.storeId, tenant.storeId),
        ),
      )
      .limit(1);

    return found ?? null;
  }

  /**
   * Adds a team member strictly inside `tenant.storeId`.
   */
  public async addMemberToTenant(
    tenant: TenantContext,
    params: { userId: string; role: StoreMemberRole },
  ) {
    assertTenantContext(tenant);

    const [membership] = await this.db
      .insert(storeMemberships)
      .values({
        storeId: tenant.storeId,
        userId: params.userId,
        role: params.role,
      })
      .returning();

    return membership;
  }

  /**
   * Updates store profile fields strictly scoped to `tenant.storeId`.
   */
  public async updateProfileForTenant(
    tenant: TenantContext,
    targetStoreId: string,
    patch: { name?: string; timezone?: string },
  ) {
    assertTenantContext(tenant);

    if (targetStoreId !== tenant.storeId) {
      return null;
    }

    const [updated] = await this.db
      .update(stores)
      .set({
        ...(patch.name ? { name: patch.name.trim() } : {}),
        ...(patch.timezone ? { timezone: patch.timezone.trim() } : {}),
        updatedAt: nowUtc(),
      })
      .where(eq(stores.id, tenant.storeId))
      .returning();

    return updated ?? null;
  }
}
