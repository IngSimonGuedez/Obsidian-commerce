import { and, asc, desc, eq } from "drizzle-orm";
import { generateOpaqueToken } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  branchVariantStock,
  catalogProducts,
  catalogProductVariants,
  logisticsCarrierConnections,
  logisticsShipments,
  logisticsStockTransfers,
  storeBranches,
  storeOrders,
  stores,
  type LogisticsCarrierCode,
  type PaymentConfigMode,
  type ShipmentDirection,
  type ShipmentStatus,
  type ShipmentTrackingEvent,
  type ShippingAddressSnapshot,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export const LOGISTICS_CARRIERS_CATALOG: ReadonlyArray<{
  readonly code: LogisticsCarrierCode;
  readonly name: string;
  readonly region: string;
  readonly trackingPrefix: string;
}> = [
  { code: "SERVIENTREGA", name: "Servientrega", region: "CO / EC / PE", trackingPrefix: "SRV" },
  { code: "COORDINADORA", name: "Coordinadora", region: "Colombia", trackingPrefix: "CRD" },
  { code: "CHILEXPRESS", name: "Chilexpress", region: "Chile", trackingPrefix: "CHX" },
  { code: "ESTAFETA", name: "Estafeta", region: "México", trackingPrefix: "EST" },
  { code: "OLVA", name: "Olva Courier", region: "Perú", trackingPrefix: "OLV" },
  { code: "CORREIOS", name: "Correios", region: "Brasil", trackingPrefix: "COR" },
  { code: "DHL_EXPRESS", name: "DHL Express", region: "Global", trackingPrefix: "DHL" },
  { code: "FEDEX", name: "FedEx Priority", region: "Global", trackingPrefix: "FDX" },
];

const CARRIER_PREFIX_MAP = new Map<LogisticsCarrierCode, string>(
  LOGISTICS_CARRIERS_CATALOG.map((c) => [c.code, c.trackingPrefix]),
);

const CARRIER_NAME_MAP = new Map<LogisticsCarrierCode, string>(
  LOGISTICS_CARRIERS_CATALOG.map((c) => [c.code, c.name]),
);

/**
 * Pure integer volumetric weight calculation (divisor 5000 cm3/kg => ceil(L*W*H / 5) grams).
 */
export function computeBillableWeightGrams(params: {
  weightGrams: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}): number {
  const actual = Math.max(1, Math.trunc(params.weightGrams));
  const volumeCm3 =
    Math.max(0, Math.trunc(params.lengthCm)) *
    Math.max(0, Math.trunc(params.widthCm)) *
    Math.max(0, Math.trunc(params.heightCm));
  const volumetricGrams = volumeCm3 > 0 ? Math.ceil(volumeCm3 / 5) : 0;
  return Math.max(actual, volumetricGrams);
}

/**
 * Pure integer contract shipping rate calculation: base + ceil(billableGrams / 500) * per500g.
 */
export function computeShippingRateMinor(params: {
  baseRateMinor: number;
  per500gMinor: number;
  billableWeightGrams: number;
}): number {
  const blocks = Math.max(1, Math.ceil(params.billableWeightGrams / 500));
  return Math.max(
    0,
    Math.trunc(params.baseRateMinor) + blocks * Math.trunc(params.per500gMinor),
  );
}

const VALID_TRANSITIONS: Record<ShipmentStatus, readonly ShipmentStatus[]> = {
  LABEL_CREATED: ["IN_TRANSIT", "EXCEPTION"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "DELIVERED", "EXCEPTION"],
  OUT_FOR_DELIVERY: ["DELIVERED", "EXCEPTION"],
  EXCEPTION: ["IN_TRANSIT", "OUT_FOR_DELIVERY"],
  DELIVERED: [],
};

export function isValidShipmentTransition(
  from: ShipmentStatus,
  to: ShipmentStatus,
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export interface CarrierConnectionView {
  readonly id: string;
  readonly carrierCode: LogisticsCarrierCode;
  readonly carrierName: string;
  readonly accountReference: string;
  readonly mode: PaymentConfigMode;
  readonly baseRateMinor: number;
  readonly per500gMinor: number;
  readonly baseRateFormatted: string;
  readonly per500gFormatted: string;
  readonly isActive: boolean;
}

export interface LogisticsShipmentView {
  readonly id: string;
  readonly orderId: string | null;
  readonly direction: ShipmentDirection;
  readonly carrierCode: LogisticsCarrierCode;
  readonly carrierName: string;
  readonly trackingNumber: string;
  readonly status: ShipmentStatus;
  readonly billableWeightGrams: number;
  readonly rateMinor: number;
  readonly rateFormatted: string;
  readonly recipientName: string;
  readonly returnReason: string | null;
  readonly events: readonly ShipmentTrackingEvent[];
  readonly createdAt: string;
}

export interface StockTransferView {
  readonly id: string;
  readonly fromBranchName: string;
  readonly toBranchName: string;
  readonly sku: string;
  readonly quantity: number;
  readonly createdAt: string;
}

export interface LogisticsWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly carriers: readonly CarrierConnectionView[];
  readonly shipments: readonly LogisticsShipmentView[];
  readonly returnShipments: readonly LogisticsShipmentView[];
  readonly transfers: readonly StockTransferView[];
  readonly eligibleOrders: ReadonlyArray<{
    readonly orderId: string;
    readonly orderNumber: string;
    readonly buyerName: string;
    readonly status: string;
  }>;
  readonly warehouses: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly code: string;
  }>;
  readonly warehouseStocks: ReadonlyArray<{
    readonly branchId: string;
    readonly branchName: string;
    readonly variantId: string;
    readonly sku: string;
    readonly stockOnHand: number;
  }>;
  readonly catalogVariants: ReadonlyArray<{
    readonly variantId: string;
    readonly sku: string;
    readonly label: string;
  }>;
}

const RETURN_WINDOW_DAYS = 30;

export class AdvancedLogisticsService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getWorkspace(
    actorUserId: string,
    storeSlug: string,
  ): Promise<LogisticsWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    const currency = auth.store.defaultCurrencyCode as CurrencyCode;

    const carrierRows = await this.db
      .select()
      .from(logisticsCarrierConnections)
      .where(eq(logisticsCarrierConnections.storeId, auth.store.id))
      .orderBy(asc(logisticsCarrierConnections.carrierCode));

    const shipmentRows = await this.db
      .select()
      .from(logisticsShipments)
      .where(eq(logisticsShipments.storeId, auth.store.id))
      .orderBy(desc(logisticsShipments.createdAt))
      .limit(60);

    const branchRows = await this.db
      .select()
      .from(storeBranches)
      .where(eq(storeBranches.storeId, auth.store.id))
      .orderBy(asc(storeBranches.name));
    const branchNameMap = new Map(branchRows.map((b) => [b.id, b.name]));

    const variantRows = await this.db
      .select({
        variantId: catalogProductVariants.id,
        sku: catalogProductVariants.sku,
        variantTitle: catalogProductVariants.title,
        productTitle: catalogProducts.title,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProductVariants.productId, catalogProducts.id),
      )
      .where(eq(catalogProductVariants.storeId, auth.store.id))
      .orderBy(asc(catalogProducts.title));
    const skuMap = new Map(variantRows.map((v) => [v.variantId, v.sku]));

    const stockRows = await this.db
      .select()
      .from(branchVariantStock)
      .where(eq(branchVariantStock.storeId, auth.store.id));

    const transferRows = await this.db
      .select()
      .from(logisticsStockTransfers)
      .where(eq(logisticsStockTransfers.storeId, auth.store.id))
      .orderBy(desc(logisticsStockTransfers.createdAt))
      .limit(30);

    const orderRows = await this.db
      .select({
        id: storeOrders.id,
        orderNumber: storeOrders.orderNumber,
        buyerName: storeOrders.buyerName,
        status: storeOrders.status,
        paymentStatus: storeOrders.paymentStatus,
      })
      .from(storeOrders)
      .where(eq(storeOrders.storeId, auth.store.id))
      .orderBy(desc(storeOrders.createdAt))
      .limit(40);

    const mapShipment = (s: typeof logisticsShipments.$inferSelect): LogisticsShipmentView => {
      const curr = s.currencyCode as CurrencyCode;
      return {
        id: s.id,
        orderId: s.orderId,
        direction: s.direction,
        carrierCode: s.carrierCode,
        carrierName: CARRIER_NAME_MAP.get(s.carrierCode) ?? s.carrierCode,
        trackingNumber: s.trackingNumber,
        status: s.status,
        billableWeightGrams: s.billableWeightGrams,
        rateMinor: s.rateMinor,
        rateFormatted: Money.fromMinor(s.rateMinor, curr).format(),
        recipientName: s.recipientName,
        returnReason: s.returnReason,
        events: s.eventsJson,
        createdAt: s.createdAt.toISOString(),
      };
    };

    const allMapped = shipmentRows.map(mapShipment);

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
        currencyCode: currency,
      },
      carriers: carrierRows.map((c) => ({
        id: c.id,
        carrierCode: c.carrierCode,
        carrierName: CARRIER_NAME_MAP.get(c.carrierCode) ?? c.carrierCode,
        accountReference: c.accountReference,
        mode: c.mode,
        baseRateMinor: c.baseRateMinor,
        per500gMinor: c.per500gMinor,
        baseRateFormatted: Money.fromMinor(c.baseRateMinor, currency).format(),
        per500gFormatted: Money.fromMinor(c.per500gMinor, currency).format(),
        isActive: c.isActive,
      })),
      shipments: allMapped.filter((s) => s.direction === "OUTBOUND"),
      returnShipments: allMapped.filter((s) => s.direction === "RETURN"),
      transfers: transferRows.map((t) => ({
        id: t.id,
        fromBranchName: branchNameMap.get(t.fromBranchId) ?? t.fromBranchId,
        toBranchName: branchNameMap.get(t.toBranchId) ?? t.toBranchId,
        sku: skuMap.get(t.variantId) ?? t.variantId,
        quantity: t.quantity,
        createdAt: t.createdAt.toISOString(),
      })),
      eligibleOrders: orderRows
        .filter((o) => o.paymentStatus === "PAID")
        .map((o) => ({
          orderId: o.id,
          orderNumber: o.orderNumber,
          buyerName: o.buyerName,
          status: o.status,
        })),
      warehouses: branchRows.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
      })),
      warehouseStocks: stockRows.map((s) => ({
        branchId: s.branchId,
        branchName: branchNameMap.get(s.branchId) ?? "Almacén",
        variantId: s.variantId,
        sku: skuMap.get(s.variantId) ?? "SKU",
        stockOnHand: s.stockOnHand,
      })),
      catalogVariants: variantRows.map((v) => ({
        variantId: v.variantId,
        sku: v.sku,
        label: `${v.productTitle} — ${v.variantTitle} (${v.sku})`,
      })),
    };
  }

  async connectCarrier(
    actorUserId: string,
    storeSlug: string,
    input: {
      carrierCode: LogisticsCarrierCode;
      accountReference: string;
      mode: PaymentConfigMode;
      baseRateMinor: number;
      per500gMinor: number;
      isActive?: boolean;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.db
      .insert(logisticsCarrierConnections)
      .values({
        storeId: auth.store.id,
        carrierCode: input.carrierCode,
        accountReference: input.accountReference.trim(),
        mode: input.mode,
        baseRateMinor: Math.max(0, Math.trunc(input.baseRateMinor)),
        per500gMinor: Math.max(0, Math.trunc(input.per500gMinor)),
        isActive: input.isActive ?? true,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [
          logisticsCarrierConnections.storeId,
          logisticsCarrierConnections.carrierCode,
        ],
        set: {
          accountReference: input.accountReference.trim(),
          mode: input.mode,
          baseRateMinor: Math.max(0, Math.trunc(input.baseRateMinor)),
          per500gMinor: Math.max(0, Math.trunc(input.per500gMinor)),
          isActive: input.isActive ?? true,
          updatedAt: nowUtc(),
        },
      });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "logistics.carrier.connected",
      entityType: "logistics_carrier_connection",
      entityId: input.carrierCode,
      metadata: { mode: input.mode, isActive: input.isActive ?? true },
    });
  }

  async createShipmentLabel(
    actorUserId: string,
    storeSlug: string,
    input: {
      orderId: string;
      carrierCode: LogisticsCarrierCode;
      originBranchId?: string | null;
      weightGrams: number;
      lengthCm: number;
      widthCm: number;
      heightCm: number;
    },
  ): Promise<{
    shipmentId: string;
    trackingNumber: string;
    billableWeightGrams: number;
    rateMinor: number;
  }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [carrier] = await this.db
      .select()
      .from(logisticsCarrierConnections)
      .where(
        and(
          eq(logisticsCarrierConnections.storeId, auth.store.id),
          eq(logisticsCarrierConnections.carrierCode, input.carrierCode),
          eq(logisticsCarrierConnections.isActive, true),
        ),
      )
      .limit(1);

    if (!carrier) {
      throw new DomainError(
        "CARRIER_NOT_CONNECTED",
        "El transportista seleccionado no está conectado o está inactivo.",
        409,
      );
    }

    const [order] = await this.db
      .select()
      .from(storeOrders)
      .where(
        and(
          eq(storeOrders.id, input.orderId),
          eq(storeOrders.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!order) {
      throw new ResourceNotFoundError("Pedido");
    }

    if (order.paymentStatus !== "PAID") {
      throw new DomainError(
        "ORDER_NOT_PAID",
        "Solo se pueden generar etiquetas para pedidos pagados.",
        409,
      );
    }

    const existingOutbound = await this.db
      .select({ id: logisticsShipments.id })
      .from(logisticsShipments)
      .where(
        and(
          eq(logisticsShipments.storeId, auth.store.id),
          eq(logisticsShipments.orderId, order.id),
          eq(logisticsShipments.direction, "OUTBOUND"),
        ),
      )
      .limit(1);

    if (existingOutbound.length > 0) {
      throw new DomainError(
        "SHIPMENT_ALREADY_EXISTS",
        "Este pedido ya cuenta con una etiqueta de envío emitida.",
        409,
      );
    }

    const billableWeightGrams = computeBillableWeightGrams(input);
    const rateMinor = computeShippingRateMinor({
      baseRateMinor: carrier.baseRateMinor,
      per500gMinor: carrier.per500gMinor,
      billableWeightGrams,
    });

    const prefix = CARRIER_PREFIX_MAP.get(input.carrierCode) ?? "SHP";
    const trackingNumber = `${prefix}-${generateOpaqueToken(4).rawToken.toUpperCase()}`;
    const nowIso = nowUtc().toISOString();

    const [created] = await this.db
      .insert(logisticsShipments)
      .values({
        storeId: auth.store.id,
        orderId: order.id,
        direction: "OUTBOUND",
        carrierCode: input.carrierCode,
        originBranchId: input.originBranchId ?? null,
        trackingNumber,
        status: "LABEL_CREATED",
        weightGrams: Math.max(1, Math.trunc(input.weightGrams)),
        lengthCm: Math.max(0, Math.trunc(input.lengthCm)),
        widthCm: Math.max(0, Math.trunc(input.widthCm)),
        heightCm: Math.max(0, Math.trunc(input.heightCm)),
        billableWeightGrams,
        rateMinor,
        currencyCode: auth.store.defaultCurrencyCode,
        recipientName: order.buyerName,
        destinationJson: order.shippingAddress,
        eventsJson: [
          {
            status: "LABEL_CREATED",
            note: `Etiqueta generada con ${CARRIER_NAME_MAP.get(input.carrierCode) ?? input.carrierCode}`,
            at: nowIso,
          },
        ],
      })
      .returning();

    await this.db
      .update(storeOrders)
      .set({
        trackingCompany: CARRIER_NAME_MAP.get(input.carrierCode) ?? input.carrierCode,
        trackingNumber,
        updatedAt: nowUtc(),
      })
      .where(eq(storeOrders.id, order.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "logistics.label.created",
      entityType: "logistics_shipment",
      entityId: created.id,
      metadata: { trackingNumber, billableWeightGrams, rateMinor },
    });

    return {
      shipmentId: created.id,
      trackingNumber,
      billableWeightGrams,
      rateMinor,
    };
  }

  async advanceTracking(
    actorUserId: string,
    storeSlug: string,
    input: { shipmentId: string; nextStatus: ShipmentStatus; note?: string },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [shipment] = await this.db
      .select()
      .from(logisticsShipments)
      .where(
        and(
          eq(logisticsShipments.id, input.shipmentId),
          eq(logisticsShipments.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!shipment) {
      throw new ResourceNotFoundError("Envío");
    }

    if (!isValidShipmentTransition(shipment.status, input.nextStatus)) {
      throw new DomainError(
        "INVALID_SHIPMENT_TRANSITION",
        `No se permite pasar el envío de ${shipment.status} a ${input.nextStatus}.`,
        409,
      );
    }

    const now = nowUtc();
    const events: ShipmentTrackingEvent[] = [
      ...shipment.eventsJson,
      {
        status: input.nextStatus,
        note: input.note?.trim() || `Estado actualizado a ${input.nextStatus}`,
        at: now.toISOString(),
      },
    ];

    await this.db
      .update(logisticsShipments)
      .set({
        status: input.nextStatus,
        eventsJson: events,
        updatedAt: now,
      })
      .where(eq(logisticsShipments.id, shipment.id));

    if (shipment.direction === "OUTBOUND" && shipment.orderId) {
      if (input.nextStatus === "IN_TRANSIT") {
        await this.db
          .update(storeOrders)
          .set({
            status: "SHIPPED",
            fulfillmentStatus: "SHIPPED",
            shippedAt: now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, shipment.orderId));
      } else if (input.nextStatus === "DELIVERED") {
        await this.db
          .update(storeOrders)
          .set({
            status: "DELIVERED",
            fulfillmentStatus: "DELIVERED",
            deliveredAt: now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, shipment.orderId));
      }
    }

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "logistics.tracking.advanced",
      entityType: "logistics_shipment",
      entityId: shipment.id,
      metadata: { from: shipment.status, to: input.nextStatus },
    });
  }

  async transferWarehouseStock(
    actorUserId: string,
    storeSlug: string,
    input: {
      fromBranchId: string;
      toBranchId: string;
      variantId: string;
      quantity: number;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const qty = Math.trunc(input.quantity);
    if (input.fromBranchId === input.toBranchId || qty <= 0) {
      throw new DomainError(
        "INVALID_TRANSFER_ROUTE",
        "El almacén de origen y destino deben ser distintos y la cantidad mayor a 0.",
        400,
      );
    }

    await this.db.transaction(async (tx) => {
      const [fromStock] = await tx
        .select()
        .from(branchVariantStock)
        .where(
          and(
            eq(branchVariantStock.storeId, auth.store.id),
            eq(branchVariantStock.branchId, input.fromBranchId),
            eq(branchVariantStock.variantId, input.variantId),
          ),
        )
        .limit(1);

      if (!fromStock || fromStock.stockOnHand < qty) {
        throw new DomainError(
          "INSUFFICIENT_WAREHOUSE_STOCK",
          "El almacén de origen no tiene suficientes unidades para transferir.",
          422,
        );
      }

      await tx
        .update(branchVariantStock)
        .set({
          stockOnHand: fromStock.stockOnHand - qty,
          updatedAt: nowUtc(),
        })
        .where(eq(branchVariantStock.id, fromStock.id));

      const [toStock] = await tx
        .select()
        .from(branchVariantStock)
        .where(
          and(
            eq(branchVariantStock.storeId, auth.store.id),
            eq(branchVariantStock.branchId, input.toBranchId),
            eq(branchVariantStock.variantId, input.variantId),
          ),
        )
        .limit(1);

      if (toStock) {
        await tx
          .update(branchVariantStock)
          .set({
            stockOnHand: toStock.stockOnHand + qty,
            updatedAt: nowUtc(),
          })
          .where(eq(branchVariantStock.id, toStock.id));
      } else {
        await tx.insert(branchVariantStock).values({
          storeId: auth.store.id,
          branchId: input.toBranchId,
          variantId: input.variantId,
          stockOnHand: qty,
          updatedAt: nowUtc(),
        });
      }

      await tx.insert(logisticsStockTransfers).values({
        storeId: auth.store.id,
        fromBranchId: input.fromBranchId,
        toBranchId: input.toBranchId,
        variantId: input.variantId,
        quantity: qty,
        createdByUserId: actorUserId,
      });
    });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "logistics.stock_transfer.completed",
      entityType: "logistics_stock_transfer",
      entityId: `${input.fromBranchId}->${input.toBranchId}`,
      metadata: { variantId: input.variantId, quantity: qty },
    });
  }

  async getPublicReturnsPortal(storeSlug: string): Promise<{
    storeName: string;
    storeSlug: string;
    returnWindowDays: number;
    hasActiveCarrier: boolean;
  }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);

    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    const activeCarriers = await this.db
      .select({ id: logisticsCarrierConnections.id })
      .from(logisticsCarrierConnections)
      .where(
        and(
          eq(logisticsCarrierConnections.storeId, store.id),
          eq(logisticsCarrierConnections.isActive, true),
        ),
      )
      .limit(1);

    return {
      storeName: store.name,
      storeSlug: store.slug,
      returnWindowDays: RETURN_WINDOW_DAYS,
      hasActiveCarrier: activeCarriers.length > 0,
    };
  }

  async requestPublicReturn(
    storeSlug: string,
    input: { orderNumber: string; buyerEmail: string; reason: string },
  ): Promise<{ trackingNumber: string; carrierName: string }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);
    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    const cleanOrderNumber = input.orderNumber.trim().toUpperCase();
    const cleanEmail = input.buyerEmail.trim().toLowerCase();

    const [order] = await this.db
      .select()
      .from(storeOrders)
      .where(
        and(
          eq(storeOrders.storeId, store.id),
          eq(storeOrders.orderNumber, cleanOrderNumber),
        ),
      )
      .limit(1);

    if (!order || order.buyerEmail.toLowerCase() !== cleanEmail) {
      throw new DomainError(
        "RETURN_ORDER_NOT_FOUND",
        "No encontramos un pedido que coincida con ese número y correo.",
        404,
      );
    }

    if (order.status !== "DELIVERED" || !order.deliveredAt) {
      throw new DomainError(
        "RETURN_NOT_ELIGIBLE",
        "Solo los pedidos entregados son elegibles para logística inversa.",
        409,
      );
    }

    const elapsedMs = nowUtc().getTime() - order.deliveredAt.getTime();
    if (elapsedMs > RETURN_WINDOW_DAYS * 86_400_000) {
      throw new DomainError(
        "RETURN_WINDOW_EXPIRED",
        `La ventana de devolución de ${RETURN_WINDOW_DAYS} días ha expirado.`,
        422,
      );
    }

    const existingReturn = await this.db
      .select({ id: logisticsShipments.id })
      .from(logisticsShipments)
      .where(
        and(
          eq(logisticsShipments.storeId, store.id),
          eq(logisticsShipments.orderId, order.id),
          eq(logisticsShipments.direction, "RETURN"),
        ),
      )
      .limit(1);

    if (existingReturn.length > 0) {
      throw new DomainError(
        "RETURN_ALREADY_REQUESTED",
        "Ya existe una guía de devolución emitida para este pedido.",
        409,
      );
    }

    const [carrier] = await this.db
      .select()
      .from(logisticsCarrierConnections)
      .where(
        and(
          eq(logisticsCarrierConnections.storeId, store.id),
          eq(logisticsCarrierConnections.isActive, true),
        ),
      )
      .orderBy(asc(logisticsCarrierConnections.createdAt))
      .limit(1);

    if (!carrier) {
      throw new DomainError(
        "CARRIER_NOT_CONNECTED",
        "La tienda aún no tiene un transportista habilitado para devoluciones.",
        409,
      );
    }

    const prefix = CARRIER_PREFIX_MAP.get(carrier.carrierCode) ?? "RET";
    const trackingNumber = `RET-${prefix}-${generateOpaqueToken(3).rawToken.toUpperCase()}`;
    const carrierName =
      CARRIER_NAME_MAP.get(carrier.carrierCode) ?? carrier.carrierCode;

    await this.db.insert(logisticsShipments).values({
      storeId: store.id,
      orderId: order.id,
      direction: "RETURN",
      carrierCode: carrier.carrierCode,
      trackingNumber,
      status: "LABEL_CREATED",
      weightGrams: 500,
      billableWeightGrams: 500,
      rateMinor: carrier.baseRateMinor,
      currencyCode: store.defaultCurrencyCode,
      recipientName: store.name,
      destinationJson: order.shippingAddress as ShippingAddressSnapshot | null,
      returnReason: input.reason.trim(),
      eventsJson: [
        {
          status: "LABEL_CREATED",
          note: "Guía de devolución generada desde el portal del comprador",
          at: nowUtc().toISOString(),
        },
      ],
    });

    return { trackingNumber, carrierName };
  }
}
