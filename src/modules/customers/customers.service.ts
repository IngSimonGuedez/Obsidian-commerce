import { and, desc, eq } from "drizzle-orm";
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/modules/identity/password";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeCustomers,
  storeCustomerSessions,
  storeMemberships,
  storeOrders,
  stores,
  type ShippingAddressSnapshot,
  type StoreMemberRole,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface AuthenticatedBuyerProfile {
  readonly id: string;
  readonly storeId: string;
  readonly storeSlug: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string | null;
  readonly defaultShippingAddress: ShippingAddressSnapshot | null;
  readonly ordersCount: number;
  readonly totalSpentMinor: number;
}

export interface MerchantCustomerDirectoryItem {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string | null;
  readonly hasAccount: boolean;
  readonly ordersCount: number;
  readonly totalSpentMinor: number;
  readonly totalSpentFormatted: string;
  readonly averageOrderFormatted: string;
  readonly city: string | null;
  readonly countryCode: string | null;
  readonly lastOrderAt: string | null;
  readonly createdAt: string;
}

export interface MerchantCustomerDirectoryPayload {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly role: StoreMemberRole;
  readonly summary: {
    readonly totalCustomers: number;
    readonly registeredCount: number;
    readonly guestCount: number;
    readonly repeatCustomersCount: number;
    readonly repeatRatePercent: number;
    readonly totalLtvMinor: number;
    readonly totalLtvFormatted: string;
    readonly averageLtvFormatted: string;
  };
  readonly customers: readonly MerchantCustomerDirectoryItem[];
}

export interface MerchantCustomerDetailPayload {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly role: StoreMemberRole;
  readonly customer: MerchantCustomerDirectoryItem & {
    readonly defaultShippingAddress: ShippingAddressSnapshot | null;
  };
  readonly orders: ReadonlyArray<{
    readonly id: string;
    readonly orderNumber: string;
    readonly status: string;
    readonly paymentStatus: string;
    readonly fulfillmentStatus: string;
    readonly totalMinor: number;
    readonly totalFormatted: string;
    readonly paymentProvider: string;
    readonly createdAt: string;
  }>;
}

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Multi-tenant Customer & Buyer Portal Service (`#046`, `#047`, `#103`, `#104`, `#107`).
 * Enforces strict row-level isolation by `store_id` (`RF-03`, `CB-04`).
 */
export class CustomersService {
  constructor(private readonly db: DatabaseClient) {}

  private async resolveActiveStoreBySlug(storeSlug: string) {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeSlug))
      .limit(1);

    if (!store || store.status === "SUSPENDED") {
      throw new DomainError(
        "STORE_NOT_AVAILABLE",
        "La tienda solicitada no está disponible.",
        404,
      );
    }
    return store;
  }

  private async assertMerchantAccess(actorUserId: string, storeSlug: string) {
    const [row] = await this.db
      .select({
        store: stores,
        role: storeMemberships.role,
      })
      .from(storeMemberships)
      .innerJoin(stores, eq(stores.id, storeMemberships.storeId))
      .where(
        and(
          eq(storeMemberships.userId, actorUserId),
          eq(stores.slug, storeSlug),
        ),
      )
      .limit(1);

    if (!row) {
      throw new DomainError(
        "FORBIDDEN_STORE_ACCESS",
        "No tienes permisos para consultar clientes de este comercio.",
        403,
      );
    }
    return row;
  }

  /**
   * `#103` Registers a buyer account scoped strictly to `storeSlug`.
   * If a guest customer record with the same email already exists in this store (`CB-04`),
   * attaches the new credentials while preserving prior order history and LTV.
   */
  async registerBuyer(input: {
    storeSlug: string;
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<{ buyer: AuthenticatedBuyerProfile; rawSessionToken: string }> {
    const store = await this.resolveActiveStoreBySlug(input.storeSlug);
    const normalizedEmail = input.email.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password);

    const [existing] = await this.db
      .select()
      .from(storeCustomers)
      .where(
        and(
          eq(storeCustomers.storeId, store.id),
          eq(storeCustomers.email, normalizedEmail),
        ),
      )
      .limit(1);

    if (existing && existing.passwordHash) {
      throw new DomainError(
        "BUYER_EMAIL_ALREADY_REGISTERED",
        "Ya existe una cuenta registrada con este correo en esta tienda. Inicia sesión.",
        409,
      );
    }

    let customerRecord;
    if (existing) {
      const [upgraded] = await this.db
        .update(storeCustomers)
        .set({
          fullName: input.fullName.trim(),
          phone: input.phone?.trim() || existing.phone,
          passwordHash,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(storeCustomers.id, existing.id),
            eq(storeCustomers.storeId, store.id),
          ),
        )
        .returning();
      customerRecord = upgraded;
    } else {
      const [created] = await this.db
        .insert(storeCustomers)
        .values({
          storeId: store.id,
          email: normalizedEmail,
          fullName: input.fullName.trim(),
          phone: input.phone?.trim() || null,
          passwordHash,
        })
        .returning();
      customerRecord = created;
    }

    const { rawToken, tokenHash } = generateOpaqueToken(32);
    await this.db.insert(storeCustomerSessions).values({
      storeId: store.id,
      customerId: customerRecord.id,
      tokenHash,
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
    });

    return {
      buyer: {
        id: customerRecord.id,
        storeId: store.id,
        storeSlug: store.slug,
        email: customerRecord.email,
        fullName: customerRecord.fullName,
        phone: customerRecord.phone,
        defaultShippingAddress: customerRecord.defaultShippingAddress ?? null,
        ordersCount: customerRecord.ordersCount,
        totalSpentMinor: customerRecord.totalSpentMinor,
      },
      rawSessionToken: rawToken,
    };
  }

  /**
   * `#104` Authenticates a buyer strictly inside `storeSlug` (`RF-03`).
   */
  async loginBuyer(input: {
    storeSlug: string;
    email: string;
    password: string;
  }): Promise<{ buyer: AuthenticatedBuyerProfile; rawSessionToken: string }> {
    const store = await this.resolveActiveStoreBySlug(input.storeSlug);
    const normalizedEmail = input.email.trim().toLowerCase();

    const [customer] = await this.db
      .select()
      .from(storeCustomers)
      .where(
        and(
          eq(storeCustomers.storeId, store.id),
          eq(storeCustomers.email, normalizedEmail),
        ),
      )
      .limit(1);

    if (!customer || !customer.passwordHash) {
      throw new DomainError(
        "INVALID_BUYER_CREDENTIALS",
        "Correo o contraseña incorrectos en esta tienda.",
        401,
      );
    }

    const valid = await verifyPassword(input.password, customer.passwordHash);
    if (!valid) {
      throw new DomainError(
        "INVALID_BUYER_CREDENTIALS",
        "Correo o contraseña incorrectos en esta tienda.",
        401,
      );
    }

    const { rawToken, tokenHash } = generateOpaqueToken(32);
    await this.db.insert(storeCustomerSessions).values({
      storeId: store.id,
      customerId: customer.id,
      tokenHash,
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
    });

    return {
      buyer: {
        id: customer.id,
        storeId: store.id,
        storeSlug: store.slug,
        email: customer.email,
        fullName: customer.fullName,
        phone: customer.phone,
        defaultShippingAddress: customer.defaultShippingAddress ?? null,
        ordersCount: customer.ordersCount,
        totalSpentMinor: customer.totalSpentMinor,
      },
      rawSessionToken: rawToken,
    };
  }

  /**
   * Resolves an active buyer session strictly bound to `storeSlug`.
   */
  async resolveBuyerSession(input: {
    storeSlug: string;
    rawSessionToken: string | null;
  }): Promise<AuthenticatedBuyerProfile | null> {
    if (!input.rawSessionToken) return null;
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, input.storeSlug))
      .limit(1);
    if (!store) return null;

    const tokenHash = sha256Hex(input.rawSessionToken);
    const [row] = await this.db
      .select({
        session: storeCustomerSessions,
        customer: storeCustomers,
      })
      .from(storeCustomerSessions)
      .innerJoin(
        storeCustomers,
        eq(storeCustomers.id, storeCustomerSessions.customerId),
      )
      .where(
        and(
          eq(storeCustomerSessions.tokenHash, tokenHash),
          eq(storeCustomerSessions.storeId, store.id),
        ),
      )
      .limit(1);

    if (!row) return null;
    if (row.session.revokedAt || row.session.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return {
      id: row.customer.id,
      storeId: store.id,
      storeSlug: store.slug,
      email: row.customer.email,
      fullName: row.customer.fullName,
      phone: row.customer.phone,
      defaultShippingAddress: row.customer.defaultShippingAddress ?? null,
      ordersCount: row.customer.ordersCount,
      totalSpentMinor: row.customer.totalSpentMinor,
    };
  }

  async logoutBuyer(input: {
    storeSlug: string;
    rawSessionToken: string | null;
  }): Promise<void> {
    if (!input.rawSessionToken) return;
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, input.storeSlug))
      .limit(1);
    if (!store) return;

    const tokenHash = sha256Hex(input.rawSessionToken);
    await this.db
      .update(storeCustomerSessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(storeCustomerSessions.tokenHash, tokenHash),
          eq(storeCustomerSessions.storeId, store.id),
        ),
      );
  }

  /**
   * `#107` Lists the authenticated buyer's orders inside `storeSlug`.
   */
  async listOrdersForAuthenticatedBuyer(input: {
    storeSlug: string;
    rawSessionToken: string | null;
  }) {
    const buyer = await this.resolveBuyerSession(input);
    if (!buyer) {
      throw new DomainError(
        "BUYER_AUTH_REQUIRED",
        "Inicia sesión en tu cuenta de comprador para consultar tus pedidos.",
        401,
      );
    }

    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.id, buyer.storeId))
      .limit(1);
    const currencyCode = (store?.defaultCurrencyCode ?? "USD") as CurrencyCode;

    const orders = await this.db
      .select()
      .from(storeOrders)
      .where(
        and(
          eq(storeOrders.storeId, buyer.storeId),
          eq(storeOrders.customerId, buyer.id),
        ),
      )
      .orderBy(desc(storeOrders.createdAt));

    return {
      buyer,
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        lookupToken: o.lookupToken,
        status: o.status,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        totalMinor: o.totalMinor,
        totalFormatted: Money.fromMinor(
          o.totalMinor,
          (o.currencyCode as CurrencyCode) || currencyCode,
        ).format("es-419"),
        paymentProvider: o.paymentProvider,
        trackingNumber: o.trackingNumber,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  /**
   * `#046` Lists the store's isolated customer directory with LTV & cohort telemetry.
   */
  async listCustomersForMerchant(input: {
    actorUserId: string;
    storeSlug: string;
    search?: string;
    segment?: "all" | "registered" | "guest" | "repeat";
  }): Promise<MerchantCustomerDirectoryPayload> {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    const allRows = await this.db
      .select()
      .from(storeCustomers)
      .where(eq(storeCustomers.storeId, store.id))
      .orderBy(desc(storeCustomers.totalSpentMinor), desc(storeCustomers.createdAt));

    let registeredCount = 0;
    let repeatCustomersCount = 0;
    let totalLtvMinor = 0;

    for (const r of allRows) {
      if (r.passwordHash) registeredCount += 1;
      if (r.ordersCount >= 2) repeatCustomersCount += 1;
      totalLtvMinor += r.totalSpentMinor;
    }

    const totalCustomers = allRows.length;
    const guestCount = totalCustomers - registeredCount;
    const repeatRatePercent =
      totalCustomers > 0
        ? Math.round((repeatCustomersCount / totalCustomers) * 100)
        : 0;
    const avgLtvMinor =
      totalCustomers > 0 ? Math.round(totalLtvMinor / totalCustomers) : 0;

    const q = input.search?.trim().toLowerCase() ?? "";
    const seg = input.segment ?? "all";

    const filtered = allRows.filter((c) => {
      if (seg === "registered" && !c.passwordHash) return false;
      if (seg === "guest" && c.passwordHash) return false;
      if (seg === "repeat" && c.ordersCount < 2) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q)
      );
    });

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode,
      },
      role,
      summary: {
        totalCustomers,
        registeredCount,
        guestCount,
        repeatCustomersCount,
        repeatRatePercent,
        totalLtvMinor,
        totalLtvFormatted: fmt(totalLtvMinor),
        averageLtvFormatted: fmt(avgLtvMinor),
      },
      customers: filtered.map((c) => {
        const avgOrder =
          c.ordersCount > 0 ? Math.round(c.totalSpentMinor / c.ordersCount) : 0;
        return {
          id: c.id,
          email: c.email,
          fullName: c.fullName,
          phone: c.phone,
          hasAccount: Boolean(c.passwordHash),
          ordersCount: c.ordersCount,
          totalSpentMinor: c.totalSpentMinor,
          totalSpentFormatted: fmt(c.totalSpentMinor),
          averageOrderFormatted: fmt(avgOrder),
          city: c.defaultShippingAddress?.city ?? null,
          countryCode: c.defaultShippingAddress?.countryCode ?? null,
          lastOrderAt: c.lastOrderAt ? c.lastOrderAt.toISOString() : null,
          createdAt: c.createdAt.toISOString(),
        };
      }),
    };
  }

  /**
   * `#047` Retrieves a single customer's complete store-isolated profile and order dossier.
   */
  async getCustomerDetailForMerchant(input: {
    actorUserId: string;
    storeSlug: string;
    customerId: string;
  }): Promise<MerchantCustomerDetailPayload> {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    const [customer] = await this.db
      .select()
      .from(storeCustomers)
      .where(
        and(
          eq(storeCustomers.id, input.customerId),
          eq(storeCustomers.storeId, store.id),
        ),
      )
      .limit(1);

    if (!customer) {
      throw new DomainError(
        "CUSTOMER_NOT_FOUND",
        "El cliente solicitado no existe en esta tienda.",
        404,
      );
    }

    const orders = await this.db
      .select()
      .from(storeOrders)
      .where(
        and(
          eq(storeOrders.storeId, store.id),
          eq(storeOrders.customerId, customer.id),
        ),
      )
      .orderBy(desc(storeOrders.createdAt));

    const avgOrder =
      customer.ordersCount > 0
        ? Math.round(customer.totalSpentMinor / customer.ordersCount)
        : 0;

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode,
      },
      role,
      customer: {
        id: customer.id,
        email: customer.email,
        fullName: customer.fullName,
        phone: customer.phone,
        hasAccount: Boolean(customer.passwordHash),
        ordersCount: customer.ordersCount,
        totalSpentMinor: customer.totalSpentMinor,
        totalSpentFormatted: fmt(customer.totalSpentMinor),
        averageOrderFormatted: fmt(avgOrder),
        city: customer.defaultShippingAddress?.city ?? null,
        countryCode: customer.defaultShippingAddress?.countryCode ?? null,
        lastOrderAt: customer.lastOrderAt
          ? customer.lastOrderAt.toISOString()
          : null,
        createdAt: customer.createdAt.toISOString(),
        defaultShippingAddress: customer.defaultShippingAddress ?? null,
      },
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        totalMinor: o.totalMinor,
        totalFormatted: Money.fromMinor(
          o.totalMinor,
          (o.currencyCode as CurrencyCode) || currencyCode,
        ).format("es-419"),
        paymentProvider: o.paymentProvider,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }
}
