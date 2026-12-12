import { and, eq } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { slugifyStoreName } from "@/modules/tenants/country-presets";
import {
  RESERVED_STORE_SLUGS,
  validateStoreSlug,
} from "@/modules/tenants/tenant-context";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeMemberships,
  storeOnboardingProfiles,
  stores,
  users,
  type ProductFocusType,
} from "@/shared/db/schema";
import {
  DomainError,
  EmailVerificationRequiredError,
  FreeStoreLimitReachedError,
  StoreUnavailableError,
  UnauthorizedSessionError,
} from "@/shared/domain/errors";
import type { CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export const MAX_FREE_STORES_PER_OWNER = 2;

export interface CompleteOnboardingInput {
  companyName: string;
  storeName: string;
  desiredSlug?: string;
  countryCode: string;
  defaultCurrencyCode: CurrencyCode;
  timezone: string;
  businessType: string;
  commercialCategory: string;
  productFocus: ProductFocusType;
  themeTemplateId: string;
  paymentMethods: string[];
  shippingMethods: string[];
}

/**
 * Store Onboarding & Lifecycle Provisioning Service (`#026` / `#027`).
 * Enforces the 2-free-stores per account limit, resolves slug collisions cleanly,
 * and gates public store publication on verified merchant email.
 */
export class OnboardingService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  /**
   * Resolves a collision-free, non-reserved store slug (`mi-tienda` -> `mi-tienda-2`).
   */
  public async resolveAvailableSlug(
    desiredRaw: string,
  ): Promise<{ slug: string; wasAdjusted: boolean }> {
    let baseCandidate = slugifyStoreName(desiredRaw);
    if (RESERVED_STORE_SLUGS.has(baseCandidate)) {
      baseCandidate = `${baseCandidate}-shop`;
    }

    const validBase = validateStoreSlug(baseCandidate);
    const existingBase = await this.db
      .select({ id: stores.id })
      .from(stores)
      .where(eq(stores.slug, validBase))
      .limit(1);

    if (existingBase.length === 0) {
      return { slug: validBase, wasAdjusted: validBase !== desiredRaw.trim().toLowerCase() };
    }

    for (let suffix = 2; suffix <= 99; suffix += 1) {
      const candidate = validateStoreSlug(`${validBase.slice(0, 58)}-${suffix}`);
      const taken = await this.db
        .select({ id: stores.id })
        .from(stores)
        .where(eq(stores.slug, candidate))
        .limit(1);

      if (taken.length === 0) {
        return { slug: candidate, wasAdjusted: true };
      }
    }

    throw new DomainError(
      "SLUG_EXHAUSTED",
      "No fue posible sugerir un identificador libre para ese nombre. Elige una variante distinta.",
      409,
    );
  }

  /**
   * Atomically creates a configured store, owner membership, and 9-field onboarding profile.
   */
  public async completeOnboarding(
    actorUserId: string,
    input: CompleteOnboardingInput,
  ) {
    const [owner] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!owner) {
      throw new UnauthorizedSessionError();
    }

    const ownedFreeStores = await this.db
      .select({ id: stores.id })
      .from(stores)
      .where(and(eq(stores.ownerUserId, owner.id), eq(stores.planTier, "FREE")));

    if (ownedFreeStores.length >= MAX_FREE_STORES_PER_OWNER) {
      throw new FreeStoreLimitReachedError(MAX_FREE_STORES_PER_OWNER);
    }

    const seedForSlug = input.desiredSlug?.trim() || input.storeName;
    const { slug, wasAdjusted } = await this.resolveAvailableSlug(seedForSlug);

    // Frictionless Shopify-style rule: verified owners launch ACTIVE; unverified start DRAFT
    const initialStatus = owner.emailVerifiedAt !== null ? "ACTIVE" : "DRAFT";

    const createdStore = await this.db.transaction(async (tx) => {
      const [storeRow] = await tx
        .insert(stores)
        .values({
          slug,
          name: input.storeName.trim(),
          status: initialStatus,
          planTier: "FREE",
          countryCode: input.countryCode.trim().toUpperCase(),
          defaultCurrencyCode: input.defaultCurrencyCode,
          timezone: input.timezone.trim(),
          ownerUserId: owner.id,
        })
        .returning();

      await tx.insert(storeMemberships).values({
        storeId: storeRow.id,
        userId: owner.id,
        role: "OWNER",
      });

      await tx.insert(storeOnboardingProfiles).values({
        storeId: storeRow.id,
        companyName: input.companyName.trim(),
        businessType: input.businessType.trim(),
        commercialCategory: input.commercialCategory.trim(),
        productFocus: input.productFocus,
        themeTemplateId: input.themeTemplateId.trim(),
        paymentMethods: input.paymentMethods,
        shippingMethods: input.shippingMethods,
      });

      return storeRow;
    });

    await this.audit.record({
      storeId: createdStore.id,
      actorUserId: owner.id,
      action: "store.onboarded",
      entityType: "store",
      entityId: createdStore.id,
      metadata: {
        slug: createdStore.slug,
        status: createdStore.status,
        countryCode: createdStore.countryCode,
        currency: createdStore.defaultCurrencyCode,
        wasSlugAdjusted: wasAdjusted,
      },
    });

    return {
      store: createdStore,
      wasSlugAdjusted: wasAdjusted,
    };
  }

  /**
   * Publishes a `DRAFT` store to `ACTIVE` only if the acting owner has verified their email (`RF-04` / `CB-02`).
   */
  public async publishStore(params: {
    actorUserId: string;
    storeSlug: string;
  }) {
    const [actor] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, params.actorUserId))
      .limit(1);

    if (!actor) {
      throw new UnauthorizedSessionError();
    }

    if (actor.emailVerifiedAt === null) {
      throw new EmailVerificationRequiredError();
    }

    const [storeRow] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, params.storeSlug.trim().toLowerCase()))
      .limit(1);

    if (!storeRow) {
      throw new StoreUnavailableError(params.storeSlug);
    }

    const [membership] = await this.db
      .select()
      .from(storeMemberships)
      .where(
        and(
          eq(storeMemberships.storeId, storeRow.id),
          eq(storeMemberships.userId, actor.id),
        ),
      )
      .limit(1);

    if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) {
      throw new UnauthorizedSessionError();
    }

    const [published] = await this.db
      .update(stores)
      .set({ status: "ACTIVE", updatedAt: nowUtc() })
      .where(eq(stores.id, storeRow.id))
      .returning();

    await this.audit.record({
      storeId: storeRow.id,
      actorUserId: actor.id,
      action: "store.published",
      entityType: "store",
      entityId: storeRow.id,
    });

    return published;
  }

  /**
   * Fetches store details and onboarding profile strictly for an authorized member.
   */
  public async getAuthorizedStoreBundle(params: {
    actorUserId: string;
    storeSlug: string;
  }) {
    const normalizedSlug = params.storeSlug.trim().toLowerCase();
    const [storeRow] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, normalizedSlug))
      .limit(1);

    if (!storeRow) return null;

    const [membership] = await this.db
      .select()
      .from(storeMemberships)
      .where(
        and(
          eq(storeMemberships.storeId, storeRow.id),
          eq(storeMemberships.userId, params.actorUserId),
        ),
      )
      .limit(1);

    if (!membership) return null;

    const [profile] = await this.db
      .select()
      .from(storeOnboardingProfiles)
      .where(eq(storeOnboardingProfiles.storeId, storeRow.id))
      .limit(1);

    return {
      store: storeRow,
      role: membership.role,
      onboardingProfile: profile ?? null,
    };
  }
}
