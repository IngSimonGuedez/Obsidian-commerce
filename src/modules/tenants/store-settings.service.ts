import { eq } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { findCountryPreset } from "@/modules/tenants/country-presets";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeOnboardingProfiles,
  storeSettings,
  stores,
  type StoreMemberRole,
} from "@/shared/db/schema";
import { DomainError, StoreCurrencyLockedError } from "@/shared/domain/errors";
import {
  CURRENCY_CATALOG,
  Money,
  type CurrencyCode,
} from "@/shared/domain/money";
import { assertValidIanaTimezone, nowUtc } from "@/shared/domain/utc-date";

export interface UpdateGeneralSettingsInput {
  storeName: string;
  legalName?: string | null;
  taxId?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  fiscalAddress?: string | null;
  city?: string | null;
  region?: string | null;
  countryCode: string;
  defaultCurrencyCode: CurrencyCode;
  timezone: string;
}

export interface UpdateTaxSettingsInput {
  taxLabel: string;
  taxRateBasisPoints: number;
  taxInclusive: boolean;
}

export interface StoreSettingsView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly status: "DRAFT" | "ACTIVE" | "SUSPENDED";
    readonly planTier: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
    readonly countryCode: string;
    readonly defaultCurrencyCode: CurrencyCode;
    readonly timezone: string;
    readonly paidOrdersCount: number;
  };
  readonly role: StoreMemberRole;
  readonly currencyLocked: boolean;
  readonly settings: {
    readonly legalName: string;
    readonly taxId: string;
    readonly contactEmail: string;
    readonly contactPhone: string;
    readonly fiscalAddress: string;
    readonly city: string;
    readonly region: string;
    readonly taxLabel: string;
    readonly taxRateBasisPoints: number;
    readonly taxInclusive: boolean;
    readonly updatedAt: Date;
  };
}

export interface TaxCalculationSimulation {
  readonly netMinor: number;
  readonly taxMinor: number;
  readonly grossMinor: number;
  readonly netFormatted: string;
  readonly taxFormatted: string;
  readonly grossFormatted: string;
}

/**
 * Pure deterministic tax breakdown calculator backed by `Money.calculateTax()` (`#067`).
 * Guarantees `netMinor + taxMinor === grossMinor` across 0-decimal (`CLP`) and 2-decimal currencies.
 */
export function simulateJurisdictionalTax(params: {
  sampleAmountMinor: number;
  currencyCode: CurrencyCode;
  taxRateBasisPoints: number;
  taxInclusive: boolean;
  locale?: string;
}): TaxCalculationSimulation {
  if (
    !Number.isInteger(params.taxRateBasisPoints) ||
    params.taxRateBasisPoints < 0 ||
    params.taxRateBasisPoints > 10000
  ) {
    throw new DomainError(
      "INVALID_TAX_RATE",
      "La tasa impositiva debe expresarse entre 0% y 100% (0 a 10000 puntos básicos).",
      400,
    );
  }

  const baseMoney = Money.fromMinor(
    Math.max(0, Math.trunc(params.sampleAmountMinor)),
    params.currencyCode,
  );
  const breakdown = baseMoney.calculateTax({
    ratePercent: params.taxRateBasisPoints / 100,
    inclusive: params.taxInclusive,
  });

  const locale = params.locale ?? "es-419";
  return {
    netMinor: breakdown.net.amountMinor,
    taxMinor: breakdown.tax.amountMinor,
    grossMinor: breakdown.gross.amountMinor,
    netFormatted: breakdown.net.format(locale),
    taxFormatted: breakdown.tax.format(locale),
    grossFormatted: breakdown.gross.format(locale),
  };
}

/**
 * Commercial, Fiscal & Jurisdictional Tax Settings Service (`#063`, `#067`).
 * Enforces strict tenant isolation (`store_id`), `OWNER`/`ADMIN` role boundaries (`CB-03`),
 * and post-first-order base currency immutability (`CB-01`).
 */
export class StoreSettingsService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  /**
   * Returns store metadata and fiscal/tax settings, lazily seeding `store_settings`
   * if the store was created before Epic 004.
   */
  public async getSettings(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<StoreSettingsView> {
    const { store, role } = await requireAuthorizedStoreMembership(
      this.db,
      params,
    );
    const settingsRow = await this.ensureSettingsRow(store);

    return this.toView(store, role, settingsRow);
  }

  /**
   * Updates commercial identity, fiscal taxpayer details, timezone, and base currency (`#063`).
   * Rejects currency mutations with `StoreCurrencyLockedError` (`409`) once `paidOrdersCount > 0`.
   */
  public async updateGeneralSettings(params: {
    actorUserId: string;
    storeSlug: string;
    input: UpdateGeneralSettingsInput;
  }): Promise<StoreSettingsView> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const { input } = params;
    const trimmedName = input.storeName.trim();
    if (trimmedName.length < 2) {
      throw new DomainError(
        "INVALID_STORE_NAME",
        "El nombre comercial de la tienda debe tener al menos 2 caracteres.",
        400,
      );
    }

    if (!CURRENCY_CATALOG[input.defaultCurrencyCode]) {
      throw new DomainError(
        "UNSUPPORTED_CURRENCY",
        `La moneda "${input.defaultCurrencyCode}" no está habilitada en el catálogo ISO 4217.`,
        400,
      );
    }

    assertValidIanaTimezone(input.timezone.trim());

    const normalizedEmail = input.contactEmail?.trim() || null;
    if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new DomainError(
        "INVALID_CONTACT_EMAIL",
        "Ingresa un correo electrónico de contacto comercial válido.",
        400,
      );
    }

    const currencyChanged =
      input.defaultCurrencyCode !== (store.defaultCurrencyCode as CurrencyCode);
    if (currencyChanged && store.paidOrdersCount > 0) {
      throw new StoreCurrencyLockedError(store.defaultCurrencyCode);
    }

    await this.ensureSettingsRow(store);
    const now = nowUtc();

    const { updatedStore, updatedSettings } = await this.db.transaction(
      async (tx) => {
        // Re-check paidOrdersCount inside transaction to prevent concurrent race
        const [freshStore] = await tx
          .select()
          .from(stores)
          .where(eq(stores.id, store.id))
          .limit(1);

        if (
          input.defaultCurrencyCode !== freshStore.defaultCurrencyCode &&
          freshStore.paidOrdersCount > 0
        ) {
          throw new StoreCurrencyLockedError(freshStore.defaultCurrencyCode);
        }

        const [nextStore] = await tx
          .update(stores)
          .set({
            name: trimmedName,
            countryCode: input.countryCode.trim().toUpperCase(),
            defaultCurrencyCode: input.defaultCurrencyCode,
            timezone: input.timezone.trim(),
            updatedAt: now,
          })
          .where(eq(stores.id, store.id))
          .returning();

        const [nextSettings] = await tx
          .update(storeSettings)
          .set({
            legalName: input.legalName?.trim() || null,
            taxId: input.taxId?.trim() || null,
            contactEmail: normalizedEmail,
            contactPhone: input.contactPhone?.trim() || null,
            fiscalAddress: input.fiscalAddress?.trim() || null,
            city: input.city?.trim() || null,
            region: input.region?.trim() || null,
            updatedAt: now,
          })
          .where(eq(storeSettings.storeId, store.id))
          .returning();

        return { updatedStore: nextStore, updatedSettings: nextSettings };
      },
    );

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "store.settings_updated",
      entityType: "store",
      entityId: store.id,
      metadata: {
        previousCurrency: store.defaultCurrencyCode,
        nextCurrency: updatedStore.defaultCurrencyCode,
        currencyChanged,
        timezone: updatedStore.timezone,
        countryCode: updatedStore.countryCode,
        hasTaxId: Boolean(updatedSettings.taxId),
      },
    });

    return this.toView(updatedStore, role, updatedSettings);
  }

  /**
   * Updates jurisdictional tax label, integer basis points, and price inclusion mode (`#067`).
   */
  public async updateTaxSettings(params: {
    actorUserId: string;
    storeSlug: string;
    input: UpdateTaxSettingsInput;
  }): Promise<StoreSettingsView> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const trimmedLabel = params.input.taxLabel.trim();
    if (trimmedLabel.length < 2 || trimmedLabel.length > 32) {
      throw new DomainError(
        "INVALID_TAX_LABEL",
        "La etiqueta del impuesto debe tener entre 2 y 32 caracteres (ej. IVA, IGV, ITBMS).",
        400,
      );
    }

    if (
      !Number.isInteger(params.input.taxRateBasisPoints) ||
      params.input.taxRateBasisPoints < 0 ||
      params.input.taxRateBasisPoints > 10000
    ) {
      throw new DomainError(
        "INVALID_TAX_RATE",
        "La tasa de impuesto debe estar entre 0% y 100%.",
        400,
      );
    }

    await this.ensureSettingsRow(store);
    const now = nowUtc();

    const [updatedSettings] = await this.db
      .update(storeSettings)
      .set({
        taxLabel: trimmedLabel,
        taxRateBasisPoints: params.input.taxRateBasisPoints,
        taxInclusive: params.input.taxInclusive,
        updatedAt: now,
      })
      .where(eq(storeSettings.storeId, store.id))
      .returning();

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "store.taxes_updated",
      entityType: "store_settings",
      entityId: store.id,
      metadata: {
        taxLabel: updatedSettings.taxLabel,
        taxRateBasisPoints: updatedSettings.taxRateBasisPoints,
        taxInclusive: updatedSettings.taxInclusive,
      },
    });

    return this.toView(store, role, updatedSettings);
  }

  private async ensureSettingsRow(
    store: typeof stores.$inferSelect,
  ): Promise<typeof storeSettings.$inferSelect> {
    const [existing] = await this.db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.storeId, store.id))
      .limit(1);

    if (existing) return existing;

    const [onboardingProfile] = await this.db
      .select()
      .from(storeOnboardingProfiles)
      .where(eq(storeOnboardingProfiles.storeId, store.id))
      .limit(1);

    const preset = findCountryPreset(store.countryCode);

    const [inserted] = await this.db
      .insert(storeSettings)
      .values({
        storeId: store.id,
        legalName: onboardingProfile?.companyName ?? store.name,
        taxLabel: preset.defaultTaxName,
        taxRateBasisPoints: preset.defaultTaxRateBasisPoints,
        taxInclusive: preset.countryCode !== "US",
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) return inserted;

    const [reloaded] = await this.db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.storeId, store.id))
      .limit(1);

    return reloaded;
  }

  private toView(
    store: typeof stores.$inferSelect,
    role: StoreMemberRole,
    settings: typeof storeSettings.$inferSelect,
  ): StoreSettingsView {
    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        status: store.status,
        planTier: store.planTier,
        countryCode: store.countryCode,
        defaultCurrencyCode: store.defaultCurrencyCode as CurrencyCode,
        timezone: store.timezone,
        paidOrdersCount: store.paidOrdersCount,
      },
      role,
      currencyLocked: store.paidOrdersCount > 0,
      settings: {
        legalName: settings.legalName ?? "",
        taxId: settings.taxId ?? "",
        contactEmail: settings.contactEmail ?? "",
        contactPhone: settings.contactPhone ?? "",
        fiscalAddress: settings.fiscalAddress ?? "",
        city: settings.city ?? "",
        region: settings.region ?? "",
        taxLabel: settings.taxLabel,
        taxRateBasisPoints: settings.taxRateBasisPoints,
        taxInclusive: settings.taxInclusive,
        updatedAt: settings.updatedAt,
      },
    };
  }
}
