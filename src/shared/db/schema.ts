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
export type PaymentProviderCode = "STRIPE" | "MERCADO_PAGO" | "MANUAL_TRANSFER";
export type PaymentConfigMode = "SANDBOX" | "LIVE";
export type ShippingMethodType = "STANDARD" | "EXPRESS" | "PICKUP";
export type StoreOrderStatus =
  | "AWAITING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";
export type OrderPaymentStatus = "PENDING" | "PAID" | "REFUNDED" | "FAILED";
export type OrderFulfillmentStatus =
  | "UNFULFILLED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "NOT_REQUIRED";
export type OrderEventActorType = "BUYER" | "MERCHANT" | "WEBHOOK" | "SYSTEM";
export type SaasBillingInterval = "MONTHLY" | "YEARLY";
export type SaasSubscriptionStatus =
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED";
export type SaasBillingProvider =
  | "STRIPE_BILLING"
  | "MERCADO_PAGO_SUBSCRIPTIONS";
export type SaasInvoiceStatus = "PAID" | "PAST_DUE" | "VOID";
export type CommercialLeadTopic =
  | "SALES_INQUIRY"
  | "ENTERPRISE_MIGRATION"
  | "PARTNERSHIPS"
  | "COMPLIANCE_LEGAL";
export type CommercialLeadStatus = "NEW" | "CONTACTED" | "ARCHIVED";
export type CouponDiscountType = "PERCENTAGE" | "FIXED_AMOUNT";
export type PromotionRuleType =
  | "MIN_SUBTOTAL_PERCENT"
  | "FREE_SHIPPING_THRESHOLD"
  | "VOLUME_QUANTITY_PERCENT";
export type AbandonedCartRecoveryStatus =
  | "OPEN"
  | "REMINDER_SENT"
  | "RECOVERED";
export type CustomerSegmentCode =
  | "ALL_CUSTOMERS"
  | "VIP"
  | "REPEAT"
  | "FIRST_TIME"
  | "AT_RISK";
export type CampaignStatus = "DRAFT" | "SENT";
export type ProductReviewStatus = "PENDING" | "APPROVED" | "HIDDEN";
export type ReturnRequestStatus =
  | "REQUESTED"
  | "APPROVED_REFUNDED"
  | "REJECTED";
export type SaasCouponDiscountType = "PERCENTAGE" | "FIXED_USD";
export type SaasCmsEntryType = "BLOG_POST" | "CASE_STUDY";
export type SaasCmsEntryStatus = "DRAFT" | "PUBLISHED";
export type CatalogCsvDuplicateStrategy =
  | "REJECT_DUPLICATES"
  | "SKIP_EXISTING";
export type CustomDomainSslStatus = "PENDING_DNS" | "ACTIVE_SSL";
export type CurrencyRoundingMode = "EXACT" | "NEAREST_UNIT";
export type MediaBannerPlacement =
  | "HERO_PRIMARY"
  | "COLLECTION_STRIP"
  | "ANNOUNCEMENT_PROMO";
export type GlobalProviderCategory =
  | "PAYMENTS"
  | "EMAIL"
  | "DNS_SSL"
  | "STORAGE";
export type GlobalProviderStatus = "OPERATIONAL" | "DEGRADED" | "DISABLED";
export type TeamInvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
export type MarketplaceAppApprovalStatus = "APPROVED" | "PENDING" | "SUSPENDED";
export type StoreInstalledAppStatus = "ACTIVE" | "PAUSED";
export type AnnouncementSeverity = "INFO" | "WARNING" | "CRITICAL";
export type SecurityBlockSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type B2bPaymentTerms = "PREPAID" | "NET_15" | "NET_30" | "NET_60";
export type B2bCompanyApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";
export type B2bRfqStatus =
  | "SUBMITTED"
  | "QUOTED"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

export interface B2bRfqLineItem {
  variantId: string;
  sku: string;
  title: string;
  quantity: number;
  retailUnitMinor: number;
  wholesaleUnitMinor: number;
}
export type PosRegisterStatus = "OPEN" | "CLOSED";
export type PosPaymentMethod = "CASH" | "CARD_TERMINAL" | "TRANSFER_QR";

export interface PosSaleLineItem {
  variantId: string;
  sku: string;
  title: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}
export type LogisticsCarrierCode =
  | "SERVIENTREGA"
  | "COORDINADORA"
  | "CHILEXPRESS"
  | "ESTAFETA"
  | "OLVA"
  | "CORREIOS"
  | "DHL_EXPRESS"
  | "FEDEX";
export type ShipmentDirection = "OUTBOUND" | "RETURN";
export type ShipmentStatus =
  | "LABEL_CREATED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "EXCEPTION";

export interface ShipmentTrackingEvent {
  status: ShipmentStatus;
  note: string;
  at: string;
}
export type AiGenerationKind = "PRODUCT_COPY" | "VISUAL_BRIEF" | "SEO_META";
export type AiCopyTone = "EDITORIAL" | "CONVERSATIONAL" | "TECHNICAL" | "LUXURY";
export type AiRecommendationStrategy = "CROSS_SELL" | "UPSELL" | "COMPLEMENTARY";
export type SalesChannelCode =
  | "INSTAGRAM_SHOP"
  | "FACEBOOK_COMMERCE"
  | "GOOGLE_SHOPPING"
  | "MERCADO_LIBRE"
  | "AMAZON_SELLER"
  | "TIKTOK_SHOP";
export type SalesChannelStatus = "CONNECTED" | "PAUSED" | "ERROR";

export interface BuyerSavedAddress extends ShippingAddressSnapshot {
  id: string;
  label: string;
  recipientName: string;
  phone?: string;
  isDefault: boolean;
}

export interface ShippingAddressSnapshot {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  postalCode?: string;
  countryCode: string;
}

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
  suspensionReason: text("suspension_reason"),
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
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
 * Per-store payment gateway configuration (`#064` — Stripe, Mercado Pago, Manual Transfer).
 */
export const storePaymentConfigs = pgTable(
  "store_payment_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 32 })
      .$type<PaymentProviderCode>()
      .notNull(),
    isEnabled: boolean("is_enabled").notNull().default(false),
    mode: varchar("mode", { length: 16 })
      .$type<PaymentConfigMode>()
      .notNull()
      .default("SANDBOX"),
    displayName: varchar("display_name", { length: 120 }).notNull(),
    publicKey: varchar("public_key", { length: 255 }),
    instructions: text("instructions").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_payment_configs_store_provider_uq").on(
      table.storeId,
      table.provider,
    ),
    index("store_payment_configs_store_idx").on(table.storeId),
  ],
);

/**
 * Per-store shipping tariffs and free-shipping thresholds (`#065`).
 */
export const storeShippingMethods = pgTable(
  "store_shipping_methods",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 48 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: varchar("description", { length: 240 }).notNull().default(""),
    methodType: varchar("method_type", { length: 24 })
      .$type<ShippingMethodType>()
      .notNull()
      .default("STANDARD"),
    flatRateMinor: integer("flat_rate_minor").notNull().default(0),
    freeOverMinor: integer("free_over_minor"),
    estimatedMinDays: integer("estimated_min_days").notNull().default(2),
    estimatedMaxDays: integer("estimated_max_days").notNull().default(5),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_shipping_methods_store_code_uq").on(table.storeId, table.code),
    index("store_shipping_methods_store_sort_idx").on(table.storeId, table.sortOrder),
  ],
);

/**
 * Per-store isolated customer directory & optional buyer account (`#046`, `#047`, `#103`, `#104`).
 */
export const storeCustomers = pgTable(
  "store_customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 48 }),
    passwordHash: text("password_hash"),
    defaultShippingAddress: jsonb("default_shipping_address").$type<ShippingAddressSnapshot | null>(),
    savedAddresses: jsonb("saved_addresses")
      .$type<BuyerSavedAddress[]>()
      .notNull()
      .default([]),
    loyaltyPointsBalance: integer("loyalty_points_balance").notNull().default(0),
    ordersCount: integer("orders_count").notNull().default(0),
    totalSpentMinor: integer("total_spent_minor").notNull().default(0),
    lastOrderAt: timestamp("last_order_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_customers_store_email_uq").on(table.storeId, table.email),
    index("store_customers_store_spent_idx").on(table.storeId, table.totalSpentMinor),
  ],
);

/**
 * Isolated buyer sessions scoped strictly to `store_id` (`RF-03`).
 */
export const storeCustomerSessions = pgTable(
  "store_customer_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => storeCustomers.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("store_customer_sessions_customer_idx").on(table.customerId),
    index("store_customer_sessions_store_idx").on(table.storeId),
  ],
);

/**
 * Immutable accounting & operational store orders (`#039`–`#045`, `#101`–`#102`, `#107`–`#108`).
 */
export const storeOrders = pgTable(
  "store_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => storeCustomers.id, { onDelete: "restrict" }),
    orderNumber: varchar("order_number", { length: 32 }).notNull(),
    lookupToken: varchar("lookup_token", { length: 64 }).notNull(),
    idempotencyKey: varchar("idempotency_key", { length: 96 }).notNull(),
    status: varchar("status", { length: 24 })
      .$type<StoreOrderStatus>()
      .notNull()
      .default("AWAITING_PAYMENT"),
    paymentStatus: varchar("payment_status", { length: 24 })
      .$type<OrderPaymentStatus>()
      .notNull()
      .default("PENDING"),
    fulfillmentStatus: varchar("fulfillment_status", { length: 24 })
      .$type<OrderFulfillmentStatus>()
      .notNull()
      .default("UNFULFILLED"),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    subtotalMinor: integer("subtotal_minor").notNull(),
    netMinor: integer("net_minor").notNull(),
    taxMinor: integer("tax_minor").notNull().default(0),
    taxRateBps: integer("tax_rate_bps").notNull().default(0),
    taxLabel: varchar("tax_label", { length: 32 }).notNull().default("IVA"),
    taxInclusive: boolean("tax_inclusive").notNull().default(true),
    shippingMinor: integer("shipping_minor").notNull().default(0),
    platformFeeMinor: integer("platform_fee_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull(),
    requiresShipping: boolean("requires_shipping").notNull().default(true),
    shippingMethodCode: varchar("shipping_method_code", { length: 48 }),
    shippingMethodName: varchar("shipping_method_name", { length: 120 }),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddressSnapshot | null>(),
    buyerEmail: varchar("buyer_email", { length: 255 }).notNull(),
    buyerName: varchar("buyer_name", { length: 160 }).notNull(),
    buyerPhone: varchar("buyer_phone", { length: 48 }),
    buyerNotes: varchar("buyer_notes", { length: 400 }),
    paymentProvider: varchar("payment_provider", { length: 32 })
      .$type<PaymentProviderCode>()
      .notNull(),
    paymentReference: varchar("payment_reference", { length: 120 }),
    paymentInstructions: text("payment_instructions"),
    trackingCompany: varchar("tracking_company", { length: 80 }),
    trackingNumber: varchar("tracking_number", { length: 120 }),
    stockDeducted: boolean("stock_deducted").notNull().default(true),
    stockRestored: boolean("stock_restored").notNull().default(false),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_orders_store_number_uq").on(table.storeId, table.orderNumber),
    uniqueIndex("store_orders_store_idempotency_uq").on(
      table.storeId,
      table.idempotencyKey,
    ),
    index("store_orders_store_status_created_idx").on(
      table.storeId,
      table.status,
      table.createdAt,
    ),
    index("store_orders_customer_created_idx").on(table.customerId, table.createdAt),
  ],
);

/**
 * Snapshot line items per store order preserving historical unit prices, SKUs, and photos.
 */
export const storeOrderItems = pgTable(
  "store_order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => storeOrders.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => catalogProducts.id, {
      onDelete: "set null",
    }),
    variantId: uuid("variant_id").references(() => catalogProductVariants.id, {
      onDelete: "set null",
    }),
    productTitle: varchar("product_title", { length: 180 }).notNull(),
    variantTitle: varchar("variant_title", { length: 180 }).notNull(),
    sku: varchar("sku", { length: 80 }).notNull(),
    productKind: varchar("product_kind", { length: 16 })
      .$type<ProductKind>()
      .notNull()
      .default("PHYSICAL"),
    imageUrl: text("image_url"),
    digitalDeliveryUrl: text("digital_delivery_url"),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalMinor: integer("line_total_minor").notNull(),
  },
  (table) => [
    index("store_order_items_order_idx").on(table.orderId),
    index("store_order_items_store_idx").on(table.storeId),
  ],
);

/**
 * Chronological status & operational event ledger per store order (`#040`, `#108`).
 */
export const storeOrderEvents = pgTable(
  "store_order_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => storeOrders.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    actorType: varchar("actor_type", { length: 24 })
      .$type<OrderEventActorType>()
      .notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("store_order_events_order_created_idx").on(table.orderId, table.createdAt),
  ],
);

/**
 * Idempotency registry preventing duplicate payment webhook execution (`RF-01`).
 */
export const storePaymentWebhookEvents = pgTable(
  "store_payment_webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 32 })
      .$type<PaymentProviderCode>()
      .notNull(),
    providerEventId: varchar("provider_event_id", { length: 128 }).notNull(),
    orderId: uuid("order_id").references(() => storeOrders.id, {
      onDelete: "set null",
    }),
    processedAt: timestamp("processed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("store_payment_webhooks_provider_event_uq").on(
      table.storeId,
      table.provider,
      table.providerEventId,
    ),
  ],
);

/**
 * Per-store recurring SaaS subscription state (`#085`, `#086`).
 */
export const saasSubscriptions = pgTable(
  "saas_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    planTier: varchar("plan_tier", { length: 24 })
      .$type<SaasPlanTier>()
      .notNull()
      .default("FREE"),
    billingInterval: varchar("billing_interval", { length: 16 })
      .$type<SaasBillingInterval>()
      .notNull()
      .default("MONTHLY"),
    status: varchar("status", { length: 24 })
      .$type<SaasSubscriptionStatus>()
      .notNull()
      .default("ACTIVE"),
    billingProvider: varchar("billing_provider", { length: 36 })
      .$type<SaasBillingProvider>()
      .notNull()
      .default("STRIPE_BILLING"),
    priceUsdMinor: integer("price_usd_minor").notNull().default(0),
    trialUsed: boolean("trial_used").notNull().default(false),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true })
      .defaultNow()
      .notNull(),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
    }).notNull(),
    gracePeriodEndsAt: timestamp("grace_period_ends_at", {
      withTimezone: true,
    }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    lastIdempotencyKey: varchar("last_idempotency_key", { length: 96 }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("saas_subscriptions_store_uq").on(table.storeId)],
);

/**
 * PCI-safe tokenized subscription payment instruments per store (`#088`).
 */
export const saasPaymentMethods = pgTable(
  "saas_payment_methods",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 36 })
      .$type<SaasBillingProvider>()
      .notNull()
      .default("STRIPE_BILLING"),
    brand: varchar("brand", { length: 32 }).notNull(),
    last4: varchar("last4", { length: 4 }).notNull(),
    expMonth: integer("exp_month").notNull(),
    expYear: integer("exp_year").notNull(),
    holderName: varchar("holder_name", { length: 160 }).notNull(),
    providerToken: varchar("provider_token", { length: 160 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("saas_payment_methods_store_idx").on(table.storeId)],
);

/**
 * Recurring SaaS subscription invoices in USD minor units (`#087`).
 */
export const saasBillingInvoices = pgTable(
  "saas_billing_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    invoiceNumber: varchar("invoice_number", { length: 40 }).notNull().unique(),
    planTier: varchar("plan_tier", { length: 24 })
      .$type<SaasPlanTier>()
      .notNull(),
    billingInterval: varchar("billing_interval", { length: 16 })
      .$type<SaasBillingInterval>()
      .notNull(),
    amountMinor: integer("amount_minor").notNull(),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .default("USD"),
    status: varchar("status", { length: 20 })
      .$type<SaasInvoiceStatus>()
      .notNull()
      .default("PAID"),
    billingProvider: varchar("billing_provider", { length: 36 })
      .$type<SaasBillingProvider>()
      .notNull(),
    paymentMethodLabel: varchar("payment_method_label", {
      length: 96,
    }).notNull(),
    description: varchar("description", { length: 220 }).notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("saas_billing_invoices_store_created_idx").on(
      table.storeId,
      table.createdAt,
    ),
  ],
);

/**
 * Idempotency registry for recurring SaaS billing webhooks (`RNF-01`).
 */
export const saasBillingWebhookEvents = pgTable(
  "saas_billing_webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: varchar("provider", { length: 36 })
      .$type<SaasBillingProvider>()
      .notNull(),
    providerEventId: varchar("provider_event_id", { length: 128 }).notNull(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    processedAt: timestamp("processed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("saas_billing_webhooks_provider_event_uq").on(
      table.provider,
      table.providerEventId,
    ),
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

/**
 * Public commercial SaaS contact & enterprise inquiry leads (`#010` · Epic 002 `RF-02` / `CB-01`).
 */
export const commercialLeads = pgTable(
  "commercial_leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: varchar("reference_code", { length: 32 }).notNull().unique(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    workEmail: varchar("work_email", { length: 255 }).notNull(),
    companyName: varchar("company_name", { length: 160 }).notNull(),
    countryCode: varchar("country_code", { length: 2 }).notNull().default("CO"),
    monthlyVolumeBand: varchar("monthly_volume_band", { length: 48 })
      .notNull()
      .default("NEW_LAUNCH"),
    topic: varchar("topic", { length: 36 })
      .$type<CommercialLeadTopic>()
      .notNull()
      .default("SALES_INQUIRY"),
    message: text("message").notNull(),
    requesterFingerprint: varchar("requester_fingerprint", {
      length: 128,
    }).notNull(),
    status: varchar("status", { length: 24 })
      .$type<CommercialLeadStatus>()
      .notNull()
      .default("NEW"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("commercial_leads_fingerprint_created_idx").on(
      table.requesterFingerprint,
      table.createdAt,
    ),
    index("commercial_leads_email_created_idx").on(
      table.workEmail,
      table.createdAt,
    ),
  ],
);

/**
 * Global SaaS Commercial Plan Catalog governed by Superadmin (`#121` · Epic 009 `RF-02` / `CB-01`).
 */
export const saasPlatformPlans = pgTable("saas_platform_plans", {
  tier: varchar("tier", { length: 24 }).$type<SaasPlanTier>().primaryKey(),
  code: varchar("code", { length: 8 }).notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  tagline: varchar("tagline", { length: 220 }).notNull(),
  monthlyUsdMinor: integer("monthly_usd_minor").notNull().default(0),
  yearlyMonthlyEquivalentUsdMinor: integer(
    "yearly_monthly_equivalent_usd_minor",
  )
    .notNull()
    .default(0),
  yearlyTotalUsdMinor: integer("yearly_total_usd_minor").notNull().default(0),
  trialDays: integer("trial_days").notNull().default(14),
  maxProducts: integer("max_products"),
  maxTeamMembers: integer("max_team_members").notNull().default(1),
  maxStoresOwned: integer("max_stores_owned").notNull().default(2),
  customDomainAllowed: boolean("custom_domain_allowed")
    .notNull()
    .default(false),
  isPubliclyListed: boolean("is_publicly_listed").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Singleton Master Platform Settings governed by Superadmin (`#133` · Epic 009).
 */
export const platformGlobalSettings = pgTable("platform_global_settings", {
  id: varchar("id", { length: 24 }).primaryKey().default("global"),
  platformName: varchar("platform_name", { length: 120 })
    .notNull()
    .default("OBSIDIAN Commerce"),
  supportEmail: varchar("support_email", { length: 255 })
    .notNull()
    .default("soporte@obsidian.commerce"),
  salesEmail: varchar("sales_email", { length: 255 })
    .notNull()
    .default("ventas@obsidian.commerce"),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  allowNewRegistrations: boolean("allow_new_registrations")
    .notNull()
    .default(true),
  defaultTrialDays: integer("default_trial_days").notNull().default(14),
  pastDueGraceDays: integer("past_due_grace_days").notNull().default(7),
  maxFreeStoresPerOwner: integer("max_free_stores_per_owner")
    .notNull()
    .default(2),
  platformAnnouncement: varchar("platform_announcement", { length: 280 }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Per-store promotional discount coupons (`#051` · Epic 010 `RF-01` / `CB-01` / `CB-03`).
 * `discountValue` holds basis points when `PERCENTAGE` (`1500` = `15%`) or minor units when `FIXED_AMOUNT`.
 */
export const storeCoupons = pgTable(
  "store_coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 40 }).notNull(),
    description: varchar("description", { length: 220 }).notNull().default(""),
    discountType: varchar("discount_type", { length: 20 })
      .$type<CouponDiscountType>()
      .notNull()
      .default("PERCENTAGE"),
    discountValue: integer("discount_value").notNull(),
    minOrderMinor: integer("min_order_minor").notNull().default(0),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_coupons_store_code_uq").on(table.storeId, table.code),
  ],
);

/**
 * Automatic store-wide promotional rules (`#052` · Epic 010).
 */
export const storePromotions = pgTable(
  "store_promotions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 140 }).notNull(),
    ruleType: varchar("rule_type", { length: 36 })
      .$type<PromotionRuleType>()
      .notNull()
      .default("MIN_SUBTOTAL_PERCENT"),
    thresholdValue: integer("threshold_value").notNull().default(0),
    rewardValue: integer("reward_value").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_promotions_store_idx").on(table.storeId)],
);

/**
 * Abandoned checkout leads & recovery reminders per store (`#053` · Epic 010).
 */
export const storeAbandonedCarts = pgTable(
  "store_abandoned_carts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    buyerEmail: varchar("buyer_email", { length: 255 }).notNull(),
    buyerName: varchar("buyer_name", { length: 160 }).notNull(),
    itemsCount: integer("items_count").notNull().default(1),
    cartValueMinor: integer("cart_value_minor").notNull().default(0),
    recoveryStatus: varchar("recovery_status", { length: 24 })
      .$type<AbandonedCartRecoveryStatus>()
      .notNull()
      .default("OPEN"),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("store_abandoned_carts_store_idx").on(
      table.storeId,
      table.lastActivityAt,
    ),
  ],
);

/**
 * Segment-targeted merchant communication campaigns (`#054` · Epic 010).
 */
export const storeCampaigns = pgTable(
  "store_campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    targetSegment: varchar("target_segment", { length: 32 })
      .$type<CustomerSegmentCode>()
      .notNull()
      .default("ALL_CUSTOMERS"),
    subject: varchar("subject", { length: 200 }).notNull(),
    bodyPreview: text("body_preview").notNull().default(""),
    status: varchar("status", { length: 20 })
      .$type<CampaignStatus>()
      .notNull()
      .default("DRAFT"),
    recipientsCount: integer("recipients_count").notNull().default(0),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("store_campaigns_store_idx").on(table.storeId, table.createdAt),
  ],
);

/**
 * Per-store loyalty points earning & redemption configuration (`#055` · Epic 010).
 */
export const storeLoyaltyConfigs = pgTable("store_loyalty_configs", {
  storeId: uuid("store_id")
    .primaryKey()
    .references(() => stores.id, { onDelete: "cascade" }),
  isEnabled: boolean("is_enabled").notNull().default(true),
  pointsPerUnit: integer("points_per_unit").notNull().default(1),
  unitAmountMinor: integer("unit_amount_minor").notNull().default(100),
  redemptionPointsStep: integer("redemption_points_step")
    .notNull()
    .default(100),
  redemptionDiscountMinor: integer("redemption_discount_minor")
    .notNull()
    .default(500),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Moderated buyer product reviews isolated per `store_id` (`#049` · Epic 010).
 */
export const storeProductReviews = pgTable(
  "store_product_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    customerName: varchar("customer_name", { length: 160 }).notNull(),
    customerEmail: varchar("customer_email", { length: 255 }).notNull(),
    rating: smallint("rating").notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    verifiedPurchase: boolean("verified_purchase").notNull().default(false),
    status: varchar("status", { length: 20 })
      .$type<ProductReviewStatus>()
      .notNull()
      .default("PENDING"),
    merchantReply: text("merchant_reply"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("store_product_reviews_store_status_idx").on(
      table.storeId,
      table.status,
      table.createdAt,
    ),
  ],
);

/**
 * Post-sale return & refund requests with optional Kardex restock (`#044` · Epic 010 `RF-02` / `CB-02`).
 */
export const storeReturnRequests = pgTable(
  "store_return_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => storeOrders.id, { onDelete: "cascade" }),
    returnNumber: varchar("return_number", { length: 32 }).notNull(),
    buyerEmail: varchar("buyer_email", { length: 255 }).notNull(),
    reason: varchar("reason", { length: 280 }).notNull(),
    refundAmountMinor: integer("refund_amount_minor").notNull(),
    restockItems: boolean("restock_items").notNull().default(true),
    status: varchar("status", { length: 28 })
      .$type<ReturnRequestStatus>()
      .notNull()
      .default("REQUESTED"),
    resolutionNote: text("resolution_note"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_return_requests_store_number_uq").on(
      table.storeId,
      table.returnNumber,
    ),
  ],
);

/**
 * Global SaaS Subscription Acquisition Coupons governed by Superadmin (`#124` · Epic 010 `RF-05`).
 */
export const saasPlatformCoupons = pgTable("saas_platform_coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  description: varchar("description", { length: 220 }).notNull().default(""),
  discountType: varchar("discount_type", { length: 20 })
    .$type<SaasCouponDiscountType>()
    .notNull()
    .default("PERCENTAGE"),
  discountValue: integer("discount_value").notNull(),
  applicableTiers: jsonb("applicable_tiers")
    .$type<SaasPlanTier[]>()
    .notNull()
    .default(["STARTER", "PROFESSIONAL", "ENTERPRISE"]),
  maxRedemptions: integer("max_redemptions"),
  redeemedCount: integer("redeemed_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Global Commercial CMS Entries governed by Superadmin (`#132`) feeding
 * public Case Studies (`#007` `/customers`) and Blog Articles (`#009` `/blog`).
 */
export const saasCmsEntries = pgTable(
  "saas_cms_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entryType: varchar("entry_type", { length: 24 })
      .$type<SaasCmsEntryType>()
      .notNull()
      .default("BLOG_POST"),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    title: varchar("title", { length: 200 }).notNull(),
    excerpt: varchar("excerpt", { length: 360 }).notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    authorName: varchar("author_name", { length: 120 }).notNull(),
    readingMinutes: integer("reading_minutes").notNull().default(5),
    companyName: varchar("company_name", { length: 140 }),
    countryCode: varchar("country_code", { length: 2 }),
    headlineMetric: varchar("headline_metric", { length: 120 }),
    quoteAuthorRole: varchar("quote_author_role", { length: 140 }),
    coverImageUrl: text("cover_image_url"),
    isFeatured: boolean("is_featured").notNull().default(false),
    status: varchar("status", { length: 20 })
      .$type<SaasCmsEntryStatus>()
      .notNull()
      .default("DRAFT"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("saas_cms_entries_type_status_idx").on(
      table.entryType,
      table.status,
      table.publishedAt,
    ),
  ],
);

/**
 * Per-store bulk CSV catalog import execution log (`#038` · Epic 011 `RF-02`).
 */
export const catalogImportJobs = pgTable(
  "catalog_import_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    filename: varchar("filename", { length: 180 }).notNull(),
    duplicateStrategy: varchar("duplicate_strategy", { length: 24 })
      .$type<CatalogCsvDuplicateStrategy>()
      .notNull()
      .default("REJECT_DUPLICATES"),
    totalRows: integer("total_rows").notNull().default(0),
    importedCount: integer("imported_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("catalog_import_jobs_store_created_idx").on(
      table.storeId,
      table.createdAt,
    ),
  ],
);

/**
 * Per-store custom domains & automated DNS/SSL verification (`#070` · Epic 012 `RF-01`, `CB-01`, `CB-02`).
 */
export const storeCustomDomains = pgTable(
  "store_custom_domains",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    hostname: varchar("hostname", { length: 190 }).notNull().unique(),
    verificationToken: varchar("verification_token", { length: 80 }).notNull(),
    dnsTarget: varchar("dns_target", { length: 160 })
      .notNull()
      .default("cname.obsidian.commerce"),
    sslStatus: varchar("ssl_status", { length: 24 })
      .$type<CustomDomainSslStatus>()
      .notNull()
      .default("PENDING_DNS"),
    isPrimary: boolean("is_primary").notNull().default(false),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_custom_domains_store_idx").on(table.storeId)],
);

/**
 * Secondary presentation/checkout currencies per store using integer `rate_micros` (`#068` · Epic 012 `RF-02`).
 */
export const storeCurrencyConfigs = pgTable(
  "store_currency_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    rateMicros: integer("rate_micros").notNull().default(1000000),
    roundingMode: varchar("rounding_mode", { length: 24 })
      .$type<CurrencyRoundingMode>()
      .notNull()
      .default("EXACT"),
    isEnabled: boolean("is_enabled").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_currency_configs_store_code_uq").on(
      table.storeId,
      table.currencyCode,
    ),
  ],
);

/**
 * Published storefront locales & key-value catalog translations per store (`#069` · Epic 012 `RF-02`).
 */
export const storeLanguageConfigs = pgTable(
  "store_language_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    localeCode: varchar("locale_code", { length: 16 })
      .$type<SupportedPanelLocale>()
      .notNull(),
    label: varchar("label", { length: 64 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    translationsJson: jsonb("translations_json")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_language_configs_store_locale_uq").on(
      table.storeId,
      table.localeCode,
    ),
  ],
);

/**
 * Geographic shipping zones by country/region per store (`#066` · Epic 012 `RF-03`).
 */
export const storeShippingZones = pgTable(
  "store_shipping_zones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    countryCodes: jsonb("country_codes")
      .$type<string[]>()
      .notNull()
      .default([]),
    regionPattern: varchar("region_pattern", { length: 160 })
      .notNull()
      .default("*"),
    baseRateMinor: integer("base_rate_minor").notNull().default(0),
    freeOverMinor: integer("free_over_minor"),
    estimatedMinDays: integer("estimated_min_days").notNull().default(2),
    estimatedMaxDays: integer("estimated_max_days").notNull().default(6),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_shipping_zones_store_idx").on(table.storeId)],
);

/**
 * Dedicated store catalog brands & manufacturers directory (`#035` · Epic 012 `RF-03`).
 */
export const storeCatalogBrands = pgTable(
  "store_catalog_brands",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    originCountry: varchar("origin_country", { length: 2 })
      .notNull()
      .default("CO"),
    storyExcerpt: varchar("story_excerpt", { length: 280 })
      .notNull()
      .default(""),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_catalog_brands_store_slug_uq").on(
      table.storeId,
      table.slug,
    ),
  ],
);

/**
 * Promotional sliders & media banner assets per store (`#061` · Epic 012 `RF-03`).
 */
export const storeMediaBanners = pgTable(
  "store_media_banners",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    subtitle: varchar("subtitle", { length: 240 }).notNull().default(""),
    imageUrl: text("image_url").notNull(),
    ctaLabel: varchar("cta_label", { length: 80 })
      .notNull()
      .default("Explorar colección"),
    ctaHref: varchar("cta_href", { length: 200 }).notNull().default("/catalog"),
    placement: varchar("placement", { length: 32 })
      .$type<MediaBannerPlacement>()
      .notNull()
      .default("HERO_PRIMARY"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("store_media_banners_store_sort_idx").on(
      table.storeId,
      table.sortOrder,
    ),
  ],
);

/**
 * Advanced SEO metadata templates & canonical indexing rules per store (`#077` · Epic 012 `RF-04`).
 */
export const storeSeoSettings = pgTable("store_seo_settings", {
  storeId: uuid("store_id")
    .primaryKey()
    .references(() => stores.id, { onDelete: "cascade" }),
  productTitleTemplate: varchar("product_title_template", { length: 160 })
    .notNull()
    .default("{{product_title}} — {{store_name}}"),
  categoryTitleTemplate: varchar("category_title_template", { length: 160 })
    .notNull()
    .default("{{category_name}} | Catálogo {{store_name}}"),
  canonicalDomainPreference: varchar("canonical_domain_preference", {
    length: 24,
  })
    .notNull()
    .default("CUSTOM_IF_ACTIVE"),
  robotsPolicy: varchar("robots_policy", { length: 40 })
    .notNull()
    .default("INDEX_FOLLOW"),
  structuredDataEnabled: boolean("structured_data_enabled")
    .notNull()
    .default(true),
  twitterCardStyle: varchar("twitter_card_style", { length: 32 })
    .notNull()
    .default("SUMMARY_LARGE_IMAGE"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Store-scoped HTTP 301/302 URL redirect rules (`#078` · Epic 012 `RF-04`, `CB-03`).
 */
export const storeSeoRedirects = pgTable(
  "store_seo_redirects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    sourcePath: varchar("source_path", { length: 240 }).notNull(),
    targetPath: varchar("target_path", { length: 240 }).notNull(),
    httpCode: smallint("http_code").notNull().default(301),
    hitsCount: integer("hits_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_seo_redirects_store_source_uq").on(
      table.storeId,
      table.sourcePath,
    ),
  ],
);

/**
 * Store-isolated buyer password recovery tokens (`#105` · Epic 012 `CB-04`).
 */
export const storeBuyerPasswordResets = pgTable(
  "store_buyer_password_resets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => storeCustomers.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("store_buyer_password_resets_store_idx").on(
      table.storeId,
      table.customerId,
    ),
  ],
);

/**
 * Global Storefront Theme Catalog governed by Superadmin (`#127` -> `#004` `/templates`).
 */
export const saasGlobalThemes = pgTable("saas_global_themes", {
  templateId: varchar("template_id", { length: 48 }).primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  tagline: varchar("tagline", { length: 240 }).notNull(),
  idealFor: varchar("ideal_for", { length: 180 }).notNull(),
  minPlanTier: varchar("min_plan_tier", { length: 24 })
    .$type<SaasPlanTier>()
    .notNull()
    .default("FREE"),
  previewImageUrl: text("preview_image_url").notNull(),
  accentHex: varchar("accent_hex", { length: 16 }).notNull().default("#0787A4"),
  isActive: boolean("is_active").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Global SaaS Infrastructure & Payment Providers Registry governed by Superadmin (`#134`).
 */
export const saasGlobalProviders = pgTable("saas_global_providers", {
  providerCode: varchar("provider_code", { length: 48 }).primaryKey(),
  category: varchar("category", { length: 24 })
    .$type<GlobalProviderCategory>()
    .notNull(),
  displayName: varchar("display_name", { length: 140 }).notNull(),
  regionScope: varchar("region_scope", { length: 80 }).notNull(),
  mode: varchar("mode", { length: 16 })
    .$type<PaymentConfigMode>()
    .notNull()
    .default("SANDBOX"),
  status: varchar("status", { length: 24 })
    .$type<GlobalProviderStatus>()
    .notNull()
    .default("OPERATIONAL"),
  endpointHint: varchar("endpoint_hint", { length: 200 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * User Two-Factor Authentication (TOTP RFC 6238 + hashed backup codes) (`#023`).
 */
export const userTwoFactor = pgTable("user_two_factor", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  secretBase32: varchar("secret_base32", { length: 64 }).notNull(),
  isEnabled: boolean("is_enabled").notNull().default(false),
  backupCodesHashes: jsonb("backup_codes_hashes")
    .$type<string[]>()
    .notNull()
    .default([]),
  enabledAt: timestamp("enabled_at", { withTimezone: true }),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Granular per-store RBAC permission matrix (`#083`).
 */
export const storeRolePermissions = pgTable(
  "store_role_permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 24 }).$type<StoreMemberRole>().notNull(),
    permissionsJson: jsonb("permissions_json")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_role_permissions_store_role_uq").on(
      table.storeId,
      table.role,
    ),
  ],
);

/**
 * Team member invitations with SHA-256 token digests (`#024`, `#025`, `#084`).
 */
export const storeTeamInvitations = pgTable(
  "store_team_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    role: varchar("role", { length: 24 })
      .$type<StoreMemberRole>()
      .notNull()
      .default("STAFF"),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    status: varchar("status", { length: 24 })
      .$type<TeamInvitationStatus>()
      .notNull()
      .default("PENDING"),
    invitedByUserId: uuid("invited_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_team_invitations_store_idx").on(table.storeId)],
);

/**
 * Global SaaS Marketplace Applications governed by Superadmin (`#126`, `#008`, `#079`).
 */
export const saasMarketplaceApps = pgTable("saas_marketplace_apps", {
  appSlug: varchar("app_slug", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  developer: varchar("developer", { length: 120 }).notNull(),
  summary: varchar("summary", { length: 320 }).notNull(),
  scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
  approvalStatus: varchar("approval_status", { length: 24 })
    .$type<MarketplaceAppApprovalStatus>()
    .notNull()
    .default("APPROVED"),
  isFeatured: boolean("is_featured").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Store-installed Marketplace Apps isolated per tenant (`#079`, `#080`).
 */
export const storeInstalledApps = pgTable(
  "store_installed_apps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    appSlug: varchar("app_slug", { length: 64 })
      .notNull()
      .references(() => saasMarketplaceApps.appSlug, { onDelete: "cascade" }),
    status: varchar("status", { length: 24 })
      .$type<StoreInstalledAppStatus>()
      .notNull()
      .default("ACTIVE"),
    configJson: jsonb("config_json")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    installedByUserId: uuid("installed_by_user_id").references(
      () => users.id,
      { onDelete: "set null" },
    ),
    installedAt: timestamp("installed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_installed_apps_store_slug_uq").on(
      table.storeId,
      table.appSlug,
    ),
  ],
);

/**
 * Private Store API Keys storing only SHA-256 digest and display prefix (`#081`).
 */
export const storeApiKeys = pgTable(
  "store_api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 120 }).notNull(),
    keyPrefix: varchar("key_prefix", { length: 24 }).notNull(),
    keyHash: varchar("key_hash", { length: 64 }).notNull().unique(),
    scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_api_keys_store_idx").on(table.storeId)],
);

/**
 * Outbound Store Webhooks with HMAC-SHA256 signing secret (`#081`).
 */
export const storeWebhooks = pgTable(
  "store_webhooks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 120 }).notNull(),
    targetUrl: text("target_url").notNull(),
    signingSecret: varchar("signing_secret", { length: 96 }).notNull(),
    events: jsonb("events").$type<string[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_webhooks_store_idx").on(table.storeId)],
);

/**
 * Store Webhook Delivery & Test Dispatch Log (`#081`).
 */
export const storeWebhookDeliveries = pgTable(
  "store_webhook_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    webhookId: uuid("webhook_id")
      .notNull()
      .references(() => storeWebhooks.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    eventName: varchar("event_name", { length: 80 }).notNull(),
    httpStatus: integer("http_status").notNull().default(200),
    signatureHeader: varchar("signature_header", { length: 128 }).notNull(),
    payloadPreview: jsonb("payload_preview")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    deliveredAt: timestamp("delivered_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("store_webhook_deliveries_store_idx").on(table.storeId)],
);

/**
 * Global SaaS Announcements managed by Superadmin (`#131`).
 */
export const saasGlobalAnnouncements = pgTable("saas_global_announcements", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  severity: varchar("severity", { length: 24 })
    .$type<AnnouncementSeverity>()
    .notNull()
    .default("INFO"),
  targetAudience: varchar("target_audience", { length: 32 })
    .notNull()
    .default("ALL_MERCHANTS"),
  isActive: boolean("is_active").notNull().default(true),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Platform Security IP/CIDR Blocks & Alerts managed by Superadmin (`#136`).
 */
export const saasSecurityBlocks = pgTable("saas_security_blocks", {
  id: uuid("id").defaultRandom().primaryKey(),
  ipOrCidr: varchar("ip_or_cidr", { length: 64 }).notNull().unique(),
  reason: varchar("reason", { length: 240 }).notNull(),
  severity: varchar("severity", { length: 24 })
    .$type<SecurityBlockSeverity>()
    .notNull()
    .default("HIGH"),
  isActive: boolean("is_active").notNull().default(true),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * B2B Wholesale Price Lists isolated per store (`014-b2b-wholesale`).
 */
export const b2bPriceLists = pgTable(
  "b2b_price_lists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    code: varchar("code", { length: 48 }).notNull(),
    discountBasisPoints: integer("discount_basis_points")
      .notNull()
      .default(1500),
    minOrderAmountMinor: integer("min_order_amount_minor")
      .notNull()
      .default(0),
    paymentTerms: varchar("payment_terms", { length: 24 })
      .$type<B2bPaymentTerms>()
      .notNull()
      .default("PREPAID"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("b2b_price_lists_store_code_uq").on(table.storeId, table.code),
    index("b2b_price_lists_store_idx").on(table.storeId),
  ],
);

/**
 * B2B Volume Pricing Tiers (global to a price list or scoped to a specific SKU variant).
 */
export const b2bVolumeTiers = pgTable(
  "b2b_volume_tiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    priceListId: uuid("price_list_id")
      .notNull()
      .references(() => b2bPriceLists.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => catalogProductVariants.id, {
      onDelete: "cascade",
    }),
    minQuantity: integer("min_quantity").notNull(),
    unitPriceMinor: integer("unit_price_minor"),
    discountBasisPoints: integer("discount_basis_points")
      .notNull()
      .default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("b2b_volume_tiers_store_list_idx").on(
      table.storeId,
      table.priceListId,
    ),
  ],
);

/**
 * B2B Wholesale Corporate Accounts with credit limits & approval thresholds (`014-b2b-wholesale`).
 */
export const b2bCompanyAccounts = pgTable(
  "b2b_company_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    companyName: varchar("company_name", { length: 180 }).notNull(),
    taxId: varchar("tax_id", { length: 64 }).notNull(),
    contactName: varchar("contact_name", { length: 160 }).notNull(),
    contactEmail: varchar("contact_email", { length: 255 }).notNull(),
    contactPhone: varchar("contact_phone", { length: 48 }),
    priceListId: uuid("price_list_id").references(() => b2bPriceLists.id, {
      onDelete: "set null",
    }),
    creditLimitMinor: integer("credit_limit_minor").notNull().default(0),
    creditUsedMinor: integer("credit_used_minor").notNull().default(0),
    approvalStatus: varchar("approval_status", { length: 24 })
      .$type<B2bCompanyApprovalStatus>()
      .notNull()
      .default("PENDING"),
    requiresOrderApproval: boolean("requires_order_approval")
      .notNull()
      .default(true),
    orderApprovalThresholdMinor: integer("order_approval_threshold_minor")
      .notNull()
      .default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("b2b_company_accounts_store_email_uq").on(
      table.storeId,
      table.contactEmail,
    ),
    uniqueIndex("b2b_company_accounts_store_tax_uq").on(
      table.storeId,
      table.taxId,
    ),
  ],
);

/**
 * B2B Request-for-Quote (RFQ) & Corporate Approval Workflow (`014-b2b-wholesale`).
 */
export const b2bRfqQuotes = pgTable(
  "b2b_rfq_quotes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    quoteNumber: varchar("quote_number", { length: 32 }).notNull(),
    companyAccountId: uuid("company_account_id").references(
      () => b2bCompanyAccounts.id,
      { onDelete: "set null" },
    ),
    companyName: varchar("company_name", { length: 180 }).notNull(),
    requesterName: varchar("requester_name", { length: 160 }).notNull(),
    requesterEmail: varchar("requester_email", { length: 255 }).notNull(),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    status: varchar("status", { length: 24 })
      .$type<B2bRfqStatus>()
      .notNull()
      .default("SUBMITTED"),
    paymentTerms: varchar("payment_terms", { length: 24 })
      .$type<B2bPaymentTerms>()
      .notNull()
      .default("PREPAID"),
    itemsJson: jsonb("items_json")
      .$type<B2bRfqLineItem[]>()
      .notNull()
      .default([]),
    retailSubtotalMinor: integer("retail_subtotal_minor").notNull().default(0),
    wholesaleTotalMinor: integer("wholesale_total_minor").notNull().default(0),
    notes: text("notes").notNull().default(""),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("b2b_rfq_quotes_store_num_uq").on(
      table.storeId,
      table.quoteNumber,
    ),
    index("b2b_rfq_quotes_store_idx").on(table.storeId),
  ],
);

/**
 * Physical retail branches isolated per store (`015-pos-and-branches`).
 */
export const storeBranches = pgTable(
  "store_branches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    address: text("address").notNull().default(""),
    city: varchar("city", { length: 96 }).notNull().default(""),
    countryCode: varchar("country_code", { length: 2 }).notNull().default("CO"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_branches_store_code_uq").on(table.storeId, table.code),
    index("store_branches_store_idx").on(table.storeId),
  ],
);

/**
 * Per-branch stock allocation synced with unified catalog inventory (`015-pos-and-branches`).
 */
export const branchVariantStock = pgTable(
  "branch_variant_stock",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => storeBranches.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => catalogProductVariants.id, { onDelete: "cascade" }),
    stockOnHand: integer("stock_on_hand").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("branch_variant_stock_branch_variant_uq").on(
      table.branchId,
      table.variantId,
    ),
    index("branch_variant_stock_store_idx").on(table.storeId),
  ],
);

/**
 * POS cash register shifts with integer float, expected cash, and discrepancy (`015-pos-and-branches`).
 */
export const posCashRegisters = pgTable(
  "pos_cash_registers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => storeBranches.id, { onDelete: "cascade" }),
    openedByUserId: uuid("opened_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    closedByUserId: uuid("closed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    status: varchar("status", { length: 16 })
      .$type<PosRegisterStatus>()
      .notNull()
      .default("OPEN"),
    openingFloatMinor: integer("opening_float_minor").notNull().default(0),
    expectedCashMinor: integer("expected_cash_minor").notNull().default(0),
    countedCashMinor: integer("counted_cash_minor"),
    discrepancyMinor: integer("discrepancy_minor"),
    notes: text("notes").notNull().default(""),
    openedAt: timestamp("opened_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [
    index("pos_cash_registers_store_branch_idx").on(
      table.storeId,
      table.branchId,
    ),
  ],
);

/**
 * In-person Point-of-Sale receipts (`015-pos-and-branches`).
 */
export const posSales = pgTable(
  "pos_sales",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => storeBranches.id, { onDelete: "cascade" }),
    registerId: uuid("register_id")
      .notNull()
      .references(() => posCashRegisters.id, { onDelete: "cascade" }),
    receiptNumber: varchar("receipt_number", { length: 32 }).notNull(),
    cashierUserId: uuid("cashier_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    paymentMethod: varchar("payment_method", { length: 24 })
      .$type<PosPaymentMethod>()
      .notNull()
      .default("CASH"),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    itemsJson: jsonb("items_json")
      .$type<PosSaleLineItem[]>()
      .notNull()
      .default([]),
    subtotalMinor: integer("subtotal_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull().default(0),
    tenderedMinor: integer("tendered_minor").notNull().default(0),
    changeMinor: integer("change_minor").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("pos_sales_store_receipt_uq").on(
      table.storeId,
      table.receiptNumber,
    ),
    index("pos_sales_store_idx").on(table.storeId),
  ],
);

/**
 * Carrier connectors with contract integer rates per store (`016-advanced-logistics`).
 */
export const logisticsCarrierConnections = pgTable(
  "logistics_carrier_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    carrierCode: varchar("carrier_code", { length: 32 })
      .$type<LogisticsCarrierCode>()
      .notNull(),
    accountReference: varchar("account_reference", { length: 80 })
      .notNull()
      .default(""),
    mode: varchar("mode", { length: 16 })
      .$type<PaymentConfigMode>()
      .notNull()
      .default("SANDBOX"),
    baseRateMinor: integer("base_rate_minor").notNull().default(0),
    per500gMinor: integer("per_500g_minor").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("logistics_carrier_connections_store_carrier_uq").on(
      table.storeId,
      table.carrierCode,
    ),
  ],
);

/**
 * Outbound & return shipments with volumetric billable weight and tracking state machine.
 */
export const logisticsShipments = pgTable(
  "logistics_shipments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").references(() => storeOrders.id, {
      onDelete: "set null",
    }),
    direction: varchar("direction", { length: 16 })
      .$type<ShipmentDirection>()
      .notNull()
      .default("OUTBOUND"),
    carrierCode: varchar("carrier_code", { length: 32 })
      .$type<LogisticsCarrierCode>()
      .notNull(),
    originBranchId: uuid("origin_branch_id").references(
      () => storeBranches.id,
      { onDelete: "set null" },
    ),
    trackingNumber: varchar("tracking_number", { length: 40 })
      .notNull()
      .unique(),
    status: varchar("status", { length: 24 })
      .$type<ShipmentStatus>()
      .notNull()
      .default("LABEL_CREATED"),
    weightGrams: integer("weight_grams").notNull().default(0),
    lengthCm: integer("length_cm").notNull().default(0),
    widthCm: integer("width_cm").notNull().default(0),
    heightCm: integer("height_cm").notNull().default(0),
    billableWeightGrams: integer("billable_weight_grams").notNull().default(0),
    rateMinor: integer("rate_minor").notNull().default(0),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    recipientName: varchar("recipient_name", { length: 160 })
      .notNull()
      .default(""),
    destinationJson: jsonb("destination_json").$type<ShippingAddressSnapshot | null>(),
    returnReason: varchar("return_reason", { length: 400 }),
    eventsJson: jsonb("events_json")
      .$type<ShipmentTrackingEvent[]>()
      .notNull()
      .default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("logistics_shipments_store_idx").on(table.storeId),
    index("logistics_shipments_order_idx").on(table.orderId),
  ],
);

/**
 * Inter-warehouse stock transfers preserving unified catalog stock (`016-advanced-logistics`).
 */
export const logisticsStockTransfers = pgTable(
  "logistics_stock_transfers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    fromBranchId: uuid("from_branch_id")
      .notNull()
      .references(() => storeBranches.id, { onDelete: "cascade" }),
    toBranchId: uuid("to_branch_id")
      .notNull()
      .references(() => storeBranches.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => catalogProductVariants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("logistics_stock_transfers_store_idx").on(table.storeId)],
);

/**
 * AI-generated product copy, SEO metadata & visual studio briefs (`017-commerce-ai`).
 */
export const aiContentGenerations = pgTable(
  "ai_content_generations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => catalogProducts.id, {
      onDelete: "set null",
    }),
    kind: varchar("kind", { length: 24 })
      .$type<AiGenerationKind>()
      .notNull()
      .default("PRODUCT_COPY"),
    tone: varchar("tone", { length: 24 })
      .$type<AiCopyTone>()
      .notNull()
      .default("EDITORIAL"),
    locale: varchar("locale", { length: 16 })
      .$type<SupportedPanelLocale>()
      .notNull()
      .default("es-419"),
    promptSummary: text("prompt_summary").notNull().default(""),
    generatedTitle: varchar("generated_title", { length: 200 }).notNull(),
    generatedDescription: text("generated_description").notNull(),
    generatedVisualPrompt: text("generated_visual_prompt").notNull(),
    highlightsJson: jsonb("highlights_json")
      .$type<string[]>()
      .notNull()
      .default([]),
    appliedAt: timestamp("applied_at", { withTimezone: true }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("ai_content_generations_store_created_idx").on(
      table.storeId,
      table.createdAt,
    ),
  ],
);

/**
 * Store-scoped AI/Merchandising product recommendation rules (`017-commerce-ai`).
 */
export const aiRecommendationRules = pgTable(
  "ai_recommendation_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    sourceProductId: uuid("source_product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    targetProductId: uuid("target_product_id")
      .notNull()
      .references(() => catalogProducts.id, { onDelete: "cascade" }),
    strategy: varchar("strategy", { length: 24 })
      .$type<AiRecommendationStrategy>()
      .notNull()
      .default("CROSS_SELL"),
    priority: integer("priority").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("ai_recommendation_rules_store_pair_uq").on(
      table.storeId,
      table.sourceProductId,
      table.targetProductId,
    ),
    index("ai_recommendation_rules_store_idx").on(table.storeId),
  ],
);

/**
 * External Sales Channels & Marketplace Sync Connections (`018-multichannel-and-public-api`).
 */
export const multichannelConnections = pgTable(
  "multichannel_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    channelCode: varchar("channel_code", { length: 32 })
      .$type<SalesChannelCode>()
      .notNull(),
    accountHandle: varchar("account_handle", { length: 120 })
      .notNull()
      .default(""),
    status: varchar("status", { length: 24 })
      .$type<SalesChannelStatus>()
      .notNull()
      .default("CONNECTED"),
    syncIntervalMinutes: integer("sync_interval_minutes").notNull().default(60),
    syncedProductsCount: integer("synced_products_count").notNull().default(0),
    lastSyncSummary: varchar("last_sync_summary", { length: 240 })
      .notNull()
      .default(""),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("multichannel_connections_store_channel_uq").on(
      table.storeId,
      table.channelCode,
    ),
  ],
);

/**
 * Multi-Storefront regional/headless endpoints scoped per store (`018-multichannel-and-public-api`).
 */
export const storeMultiStorefronts = pgTable(
  "store_multi_storefronts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    handle: varchar("handle", { length: 64 }).notNull(),
    localeCode: varchar("locale_code", { length: 16 })
      .$type<SupportedPanelLocale>()
      .notNull()
      .default("es-419"),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currencies.code),
    themeTemplateId: varchar("theme_template_id", { length: 48 })
      .notNull()
      .default("atelier-split"),
    customHostname: varchar("custom_hostname", { length: 190 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_multi_storefronts_store_handle_uq").on(
      table.storeId,
      table.handle,
    ),
    index("store_multi_storefronts_store_idx").on(table.storeId),
  ],
);
