import {
  boolean,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export type PlatformRole = "USER" | "PLATFORM_SUPERADMIN";
export type StoreStatus = "DRAFT" | "ACTIVE" | "SUSPENDED";
export type StoreMemberRole = "OWNER" | "ADMIN" | "STAFF";
export type SaasPlanTier = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
export type AuthActionTokenPurpose = "EMAIL_VERIFICATION" | "PASSWORD_RESET";
export type ProductFocusType = "PHYSICAL" | "DIGITAL" | "HYBRID";

/**
 * ISO 4217 supported currencies table (LATAM + Global).
 */
export const currencies = pgTable("currencies", {
  code: varchar("code", { length: 3 }).primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  symbol: varchar("symbol", { length: 8 }).notNull(),
  minorUnits: smallint("minor_units").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Global SaaS identity accounts (merchants, staff, and platform administrators).
 */
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  platformRole: varchar("platform_role", { length: 32 })
    .$type<PlatformRole>()
    .notNull()
    .default("USER"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Root tenant table (`stores`). Every merchant-owned domain entity scopes to `stores.id`.
 */
export const stores = pgTable("stores", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 63 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  status: varchar("status", { length: 24 })
    .$type<StoreStatus>()
    .notNull()
    .default("ACTIVE"),
  planTier: varchar("plan_tier", { length: 24 })
    .$type<SaasPlanTier>()
    .notNull()
    .default("FREE"),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  defaultCurrencyCode: varchar("default_currency_code", { length: 3 })
    .notNull()
    .references(() => currencies.code),
  timezone: varchar("timezone", { length: 64 }).notNull(),
  ownerUserId: uuid("owner_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Per-store RBAC memberships isolating user access strictly by `store_id`.
 */
export const storeMemberships = pgTable(
  "store_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 24 }).$type<StoreMemberRole>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_memberships_store_user_uidx").on(table.storeId, table.userId),
    index("store_memberships_store_idx").on(table.storeId),
  ],
);

/**
 * Active opaque browser/API sessions storing ONLY SHA-256 digests of raw session cookies.
 */
export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    userAgent: varchar("user_agent", { length: 255 }),
    ipAddress: varchar("ip_address", { length: 64 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("auth_sessions_user_idx").on(table.userId)],
);

/**
 * Single-use expiring verification and password-reset tokens (SHA-256 hashed).
 */
export const authActionTokens = pgTable(
  "auth_action_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: varchar("purpose", { length: 32 })
      .$type<AuthActionTokenPurpose>()
      .notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("auth_action_tokens_user_idx").on(table.userId)],
);

/**
 * Rich initial business profile captured during the 4-chapter Store Onboarding flow (`#027`).
 */
export const storeOnboardingProfiles = pgTable("store_onboarding_profiles", {
  storeId: uuid("store_id")
    .primaryKey()
    .references(() => stores.id, { onDelete: "cascade" }),
  companyName: varchar("company_name", { length: 160 }).notNull(),
  businessType: varchar("business_type", { length: 64 }).notNull(),
  commercialCategory: varchar("commercial_category", { length: 80 }).notNull(),
  productFocus: varchar("product_focus", { length: 24 })
    .$type<ProductFocusType>()
    .notNull(),
  themeTemplateId: varchar("theme_template_id", { length: 48 }).notNull(),
  paymentMethods: jsonb("payment_methods").$type<string[]>().notNull().default([]),
  shippingMethods: jsonb("shipping_methods").$type<string[]>().notNull().default([]),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Immutable audit trail for critical tenant and superadmin mutations.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id").references(() => stores.id, { onDelete: "set null" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: varchar("action", { length: 96 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 128 }).notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_store_idx").on(table.storeId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
);
