import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export type PlatformRole = "USER" | "PLATFORM_SUPERADMIN";
export type StoreStatus = "DRAFT" | "ACTIVE" | "SUSPENDED";
export type StoreMemberRole = "OWNER" | "ADMIN" | "STAFF";
export type SaasPlanTier = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
export type AuthActionTokenPurpose = "EMAIL_VERIFICATION" | "PASSWORD_RESET";
export type ProductFocusType = "PHYSICAL" | "DIGITAL" | "HYBRID";
export type SupportedPanelLocale = "es-419" | "es-ES" | "pt-BR" | "en-US";
export type MerchantNotificationCategory = "ORDERS" | "INVENTORY" | "ACCOUNT" | "SYSTEM";
export type SupportTicketCategory = "BILLING" | "TECHNICAL" | "TAXES_PAYMENTS" | "STOREFRONT";
export type SupportTicketPriority = "NORMAL" | "HIGH" | "URGENT";
export type SupportTicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type SupportMessageAuthorRole = "MERCHANT" | "PLATFORM_SUPPORT";
export type ProductKind = "PHYSICAL" | "DIGITAL";
export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type InventoryMovementReason =
  | "INITIAL_SEED"
  | "RESTOCK"
  | "MANUAL_CORRECTION"
  | "DAMAGE_LOSS"
  | "RETURN"
  | "ORDER_RESERVATION";

export interface CatalogProductOptionAxis {
  name: string;
  values: string[];
}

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
  phone: varchar("phone", { length: 40 }),
  preferredLocale: varchar("preferred_locale", { length: 16 })
    .$type<SupportedPanelLocale>()
    .notNull()
    .default("es-419"),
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
  paidOrdersCount: integer("paid_orders_count").notNull().default(0),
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
 * Per-store commercial, fiscal, and jurisdictional tax configuration (`#063`, `#067`).
 * `taxRateBasisPoints` uses integer basis points (`1900` = `19.00%`) to avoid float drift.
 */
export const storeSettings = pgTable("store_settings", {
  storeId: uuid("store_id")
    .primaryKey()
    .references(() => stores.id, { onDelete: "cascade" }),
  legalName: varchar("legal_name", { length: 160 }),
  taxId: varchar("tax_id", { length: 64 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 48 }),
  fiscalAddress: text("fiscal_address"),
  city: varchar("city", { length: 96 }),
  region: varchar("region", { length: 96 }),
  taxLabel: varchar("tax_label", { length: 32 }).notNull().default("IVA"),
  taxRateBasisPoints: integer("tax_rate_basis_points").notNull().default(0),
  taxInclusive: boolean("tax_inclusive").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Pre-aggregated daily operational metrics per store (`#028` Dashboard) in integer minor units.
 */
export const storeDailyMetrics = pgTable(
  "store_daily_metrics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    metricDate: varchar("metric_date", { length: 10 }).notNull(),
    grossSalesMinor: integer("gross_sales_minor").notNull().default(0),
    netRevenueMinor: integer("net_revenue_minor").notNull().default(0),
    ordersCount: integer("orders_count").notNull().default(0),
    pendingOrdersCount: integer("pending_orders_count").notNull().default(0),
    newCustomersCount: integer("new_customers_count").notNull().default(0),
    visitsCount: integer("visits_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_daily_metrics_store_date_uidx").on(table.storeId, table.metricDate),
    index("store_daily_metrics_store_idx").on(table.storeId),
  ],
);

/**
 * Operational notification feed scoped strictly by `store_id` (`#029`).
 */
export const merchantNotifications = pgTable(
  "merchant_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 24 })
      .$type<MerchantNotificationCategory>()
      .notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    body: text("body").notNull(),
    actionHref: varchar("action_href", { length: 255 }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("merchant_notifications_store_created_idx").on(table.storeId, table.createdAt),
  ],
);

/**
 * Merchant-to-SaaS support tickets scoped strictly by `store_id` (`#090` -> `#130`).
 */
export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketNumber: varchar("ticket_number", { length: 24 }).notNull().unique(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 32 })
      .$type<SupportTicketCategory>()
      .notNull(),
    priority: varchar("priority", { length: 16 })
      .$type<SupportTicketPriority>()
      .notNull()
      .default("NORMAL"),
    subject: varchar("subject", { length: 180 }).notNull(),
    status: varchar("status", { length: 24 })
      .$type<SupportTicketStatus>()
      .notNull()
      .default("OPEN"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("support_tickets_store_created_idx").on(table.storeId, table.createdAt),
    index("support_tickets_status_idx").on(table.status),
  ],
);

/**
 * Chronological conversation thread messages inside a support ticket (`#090`).
 * Includes `store_id` directly to enforce strict tenant isolation at row level.
 */
export const supportTicketMessages = pgTable(
  "support_ticket_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    authorUserId: uuid("author_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    authorRole: varchar("author_role", { length: 24 })
      .$type<SupportMessageAuthorRole>()
      .notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("support_ticket_messages_ticket_created_idx").on(table.ticketId, table.createdAt),
    index("support_ticket_messages_store_idx").on(table.storeId),
  ],
);

/**
 * Hierarchical SEO-friendly product categories isolated per `store_id` (`#034`).
 */
export const catalogCategories = pgTable(
  "catalog_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => catalogCategories.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("catalog_categories_store_slug_uidx").on(table.storeId, table.slug),
    index("catalog_categories_store_sort_idx").on(table.storeId, table.sortOrder),
  ],
);

/**
 * Store catalog products supporting physical goods and digital deliverables (`#031`–`#033`).
 */
export const catalogProducts = pgTable(
  "catalog_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => catalogCategories.id, {
      onDelete: "set null",
    }),
    title: varchar("title", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 160 }).notNull(),
    subtitle: varchar("subtitle", { length: 220 }),
    description: text("description").notNull().default(""),
    brandName: varchar("brand_name", { length: 120 }),
    productKind: varchar("product_kind", { length: 16 })
      .$type<ProductKind>()
      .notNull()
      .default("PHYSICAL"),
    status: varchar("status", { length: 16 })
      .$type<ProductStatus>()
      .notNull()
      .default("DRAFT"),
    trackInventory: boolean("track_inventory").notNull().default(true),
    allowBackorder: boolean("allow_backorder").notNull().default(false),
    hasHistoricalOrders: boolean("has_historical_orders").notNull().default(false),
    optionDefinitions: jsonb("option_definitions")
      .$type<CatalogProductOptionAxis[]>()
      .notNull()
      .default([]),
    digitalAssetKey: varchar("digital_asset_key", { length: 320 }),
    digitalExternalUrl: text("digital_external_url"),
    digitalDownloadLimit: integer("digital_download_limit"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("catalog_products_store_slug_uidx").on(table.storeId, table.slug),
    index("catalog_products_store_status_idx").on(
      table.storeId,
      table.status,
      table.updatedAt,
    ),
    index("catalog_products_store_category_idx").on(table.storeId, table.categoryId),
  ],
);

/**
 * Ordered product gallery images (max 8 per product) isolated by `store_id`.
 */
export const catalogProductImages = pgTable(
  "catalog_product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    storageKey: varchar("storage_key", { length: 320 }),
    altText: varchar("alt_text", { length: 180 }).notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("catalog_product_images_product_sort_idx").on(table.productId, table.sortOrder),
    index("catalog_product_images_store_idx").on(table.storeId),
  ],
);

/**
 * Concrete purchasable variants holding integer minor-unit pricing, store-unique SKU, and stock (`#036`).
 */
export const catalogProductVariants = pgTable(
  "catalog_product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 180 }).notNull(),
    sku: varchar("sku", { length: 80 }).notNull(),
    optionValues: jsonb("option_values")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    priceMinor: integer("price_minor").notNull(),
    compareAtPriceMinor: integer("compare_at_price_minor"),
    stockOnHand: integer("stock_on_hand").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    weightGrams: integer("weight_grams"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("catalog_product_variants_store_sku_uidx").on(table.storeId, table.sku),
    index("catalog_product_variants_product_idx").on(table.productId),
    index("catalog_product_variants_store_stock_idx").on(table.storeId, table.stockOnHand),
  ],
);

/**
 * Immutable Kardex ledger recording every inventory mutation per variant and store (`#037`).
 */
export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => catalogProductVariants.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: varchar("reason", { length: 32 })
      .$type<InventoryMovementReason>()
      .notNull(),
    deltaQuantity: integer("delta_quantity").notNull(),
    previousStock: integer("previous_stock").notNull(),
    newStock: integer("new_stock").notNull(),
    note: varchar("note", { length: 280 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("inventory_movements_variant_created_idx").on(table.variantId, table.createdAt),
    index("inventory_movements_store_created_idx").on(table.storeId, table.createdAt),
  ],
);

/**
 * Multi-tenant storefront theme configuration (`draft_config` vs `published_config`) — Epic 006 (`#056`–`#062`, `#076`).
 */
export const storefrontThemes = pgTable(
  "storefront_themes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    draftConfig: jsonb("draft_config")
      .$type<Record<string, unknown>>()
      .notNull(),
    publishedConfig: jsonb("published_config")
      .$type<Record<string, unknown>>()
      .notNull(),
    hasUnpublishedChanges: boolean("has_unpublished_changes")
      .notNull()
      .default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("storefront_themes_store_uq").on(table.storeId)],
);

/**
 * Editable informational & legal storefront pages scoped per `store_id` (`#059`, `#113`–`#115`).
 */
export const storefrontPages = pgTable(
  "storefront_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 100 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    isPublished: boolean("is_published").notNull().default(true),
    isSystemLegal: boolean("is_system_legal").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("storefront_pages_store_slug_uq").on(table.storeId, table.slug),
    index("storefront_pages_store_idx").on(table.storeId),
  ],
);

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
