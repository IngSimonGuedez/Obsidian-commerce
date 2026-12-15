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
  posCashRegisters,
  posSales,
  storeBranches,
  type PosPaymentMethod,
  type PosRegisterStatus,
  type PosSaleLineItem,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export interface StoreBranchView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly address: string;
  readonly city: string;
  readonly countryCode: string;
  readonly isDefault: boolean;
  readonly isActive: boolean;
  readonly createdAt: string;
}

export interface BranchStockRowView {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly variantId: string;
  readonly sku: string;
  readonly variantLabel: string;
  readonly branchStockOnHand: number;
  readonly unifiedCatalogStock: number;
}

export interface PosCashRegisterView {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly status: PosRegisterStatus;
  readonly openingFloatMinor: number;
  readonly expectedCashMinor: number;
  readonly countedCashMinor: number | null;
  readonly discrepancyMinor: number | null;
  readonly openingFloatFormatted: string;
  readonly expectedCashFormatted: string;
  readonly countedCashFormatted: string | null;
  readonly discrepancyFormatted: string | null;
  readonly notes: string;
  readonly openedAt: string;
  readonly closedAt: string | null;
}

export interface PosSaleView {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly registerId: string;
  readonly receiptNumber: string;
  readonly paymentMethod: PosPaymentMethod;
  readonly items: readonly PosSaleLineItem[];
  readonly totalMinor: number;
  readonly totalFormatted: string;
  readonly tenderedFormatted: string;
  readonly changeFormatted: string;
  readonly createdAt: string;
}

export interface PosCatalogVariantView {
  readonly variantId: string;
  readonly sku: string;
  readonly label: string;
  readonly priceMinor: number;
  readonly priceFormatted: string;
  readonly stockOnHand: number;
}

export interface PosWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly branches: readonly StoreBranchView[];
  readonly branchStocks: readonly BranchStockRowView[];
  readonly registers: readonly PosCashRegisterView[];
  readonly sales: readonly PosSaleView[];
  readonly catalogVariants: readonly PosCatalogVariantView[];
}

export class PosBranchesService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getWorkspace(
    actorUserId: string,
    storeSlug: string,
  ): Promise<PosWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    const currency = auth.store.defaultCurrencyCode as CurrencyCode;

    const branchRows = await this.db
      .select()
      .from(storeBranches)
      .where(eq(storeBranches.storeId, auth.store.id))
      .orderBy(desc(storeBranches.isDefault), asc(storeBranches.name));

    const branchNameById = new Map(branchRows.map((b) => [b.id, b.name]));

    const variantRows = await this.db
      .select({
        variantId: catalogProductVariants.id,
        sku: catalogProductVariants.sku,
        variantTitle: catalogProductVariants.title,
        productTitle: catalogProducts.title,
        priceMinor: catalogProductVariants.priceMinor,
        stockOnHand: catalogProductVariants.stockOnHand,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProductVariants.productId, catalogProducts.id),
      )
      .where(
        and(
          eq(catalogProductVariants.storeId, auth.store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .orderBy(asc(catalogProducts.title));

    const variantMap = new Map(variantRows.map((v) => [v.variantId, v]));

    const stockRows = await this.db
      .select()
      .from(branchVariantStock)
      .where(eq(branchVariantStock.storeId, auth.store.id));

    const registerRows = await this.db
      .select()
      .from(posCashRegisters)
      .where(eq(posCashRegisters.storeId, auth.store.id))
      .orderBy(desc(posCashRegisters.openedAt))
      .limit(30);

    const saleRows = await this.db
      .select()
      .from(posSales)
      .where(eq(posSales.storeId, auth.store.id))
      .orderBy(desc(posSales.createdAt))
      .limit(40);

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
        currencyCode: currency,
      },
      branches: branchRows.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        address: b.address,
        city: b.city,
        countryCode: b.countryCode,
        isDefault: b.isDefault,
        isActive: b.isActive,
        createdAt: b.createdAt.toISOString(),
      })),
      branchStocks: stockRows.map((s) => {
        const v = variantMap.get(s.variantId);
        return {
          id: s.id,
          branchId: s.branchId,
          branchName: branchNameById.get(s.branchId) ?? "Sucursal",
          variantId: s.variantId,
          sku: v?.sku ?? "SKU",
          variantLabel: v
            ? `${v.productTitle} — ${v.variantTitle}`
            : s.variantId,
          branchStockOnHand: s.stockOnHand,
          unifiedCatalogStock: v?.stockOnHand ?? 0,
        };
      }),
      registers: registerRows.map((r) => ({
        id: r.id,
        branchId: r.branchId,
        branchName: branchNameById.get(r.branchId) ?? "Sucursal",
        status: r.status,
        openingFloatMinor: r.openingFloatMinor,
        expectedCashMinor: r.expectedCashMinor,
        countedCashMinor: r.countedCashMinor,
        discrepancyMinor: r.discrepancyMinor,
        openingFloatFormatted: Money.fromMinor(
          r.openingFloatMinor,
          currency,
        ).format(),
        expectedCashFormatted: Money.fromMinor(
          r.expectedCashMinor,
          currency,
        ).format(),
        countedCashFormatted:
          r.countedCashMinor !== null
            ? Money.fromMinor(r.countedCashMinor, currency).format()
            : null,
        discrepancyFormatted:
          r.discrepancyMinor !== null
            ? Money.fromMinor(r.discrepancyMinor, currency).format()
            : null,
        notes: r.notes,
        openedAt: r.openedAt.toISOString(),
        closedAt: r.closedAt ? r.closedAt.toISOString() : null,
      })),
      sales: saleRows.map((s) => {
        const c = s.currencyCode as CurrencyCode;
        return {
          id: s.id,
          branchId: s.branchId,
          branchName: branchNameById.get(s.branchId) ?? "Sucursal",
          registerId: s.registerId,
          receiptNumber: s.receiptNumber,
          paymentMethod: s.paymentMethod,
          items: s.itemsJson,
          totalMinor: s.totalMinor,
          totalFormatted: Money.fromMinor(s.totalMinor, c).format(),
          tenderedFormatted: Money.fromMinor(s.tenderedMinor, c).format(),
          changeFormatted: Money.fromMinor(s.changeMinor, c).format(),
          createdAt: s.createdAt.toISOString(),
        };
      }),
      catalogVariants: variantRows.map((v) => ({
        variantId: v.variantId,
        sku: v.sku,
        label: `${v.productTitle} — ${v.variantTitle} (${v.sku})`,
        priceMinor: v.priceMinor,
        priceFormatted: Money.fromMinor(v.priceMinor, currency).format(),
        stockOnHand: v.stockOnHand,
      })),
    };
  }

  async createBranch(
    actorUserId: string,
    storeSlug: string,
    input: {
      name: string;
      code: string;
      address?: string;
      city?: string;
      countryCode?: string;
      isDefault?: boolean;
    },
  ): Promise<{ branchId: string }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const code = input.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "-");

    const existing = await this.db
      .select({ id: storeBranches.id })
      .from(storeBranches)
      .where(
        and(eq(storeBranches.storeId, auth.store.id), eq(storeBranches.code, code)),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new DomainError(
        "BRANCH_CODE_EXISTS",
        "Ya existe una sucursal con ese código en la tienda.",
        409,
      );
    }

    const [created] = await this.db
      .insert(storeBranches)
      .values({
        storeId: auth.store.id,
        name: input.name.trim(),
        code,
        address: input.address?.trim() ?? "",
        city: input.city?.trim() ?? "",
        countryCode: (input.countryCode ?? auth.store.countryCode).toUpperCase(),
        isDefault: Boolean(input.isDefault),
        isActive: true,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "pos.branch.created",
      entityType: "store_branch",
      entityId: created.id,
      metadata: { code },
    });

    return { branchId: created.id };
  }

  async setBranchVariantStock(
    actorUserId: string,
    storeSlug: string,
    input: { branchId: string; variantId: string; stockOnHand: number },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const qty = Math.max(0, Math.trunc(input.stockOnHand));

    await this.db.transaction(async (tx) => {
      await tx
        .insert(branchVariantStock)
        .values({
          storeId: auth.store.id,
          branchId: input.branchId,
          variantId: input.variantId,
          stockOnHand: qty,
          updatedAt: nowUtc(),
        })
        .onConflictDoUpdate({
          target: [branchVariantStock.branchId, branchVariantStock.variantId],
          set: { stockOnHand: qty, updatedAt: nowUtc() },
        });

      const allBranchRows = await tx
        .select({ stockOnHand: branchVariantStock.stockOnHand })
        .from(branchVariantStock)
        .where(
          and(
            eq(branchVariantStock.storeId, auth.store.id),
            eq(branchVariantStock.variantId, input.variantId),
          ),
        );

      const unifiedTotal = allBranchRows.reduce(
        (sum, row) => sum + row.stockOnHand,
        0,
      );

      await tx
        .update(catalogProductVariants)
        .set({ stockOnHand: unifiedTotal })
        .where(
          and(
            eq(catalogProductVariants.id, input.variantId),
            eq(catalogProductVariants.storeId, auth.store.id),
          ),
        );
    });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "pos.branch_stock.synced",
      entityType: "branch_variant_stock",
      entityId: `${input.branchId}:${input.variantId}`,
      metadata: { stockOnHand: qty },
    });
  }

  async openCashRegister(
    actorUserId: string,
    storeSlug: string,
    input: { branchId: string; openingFloatMinor: number; notes?: string },
  ): Promise<{ registerId: string }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });

    const [branch] = await this.db
      .select({ id: storeBranches.id })
      .from(storeBranches)
      .where(
        and(
          eq(storeBranches.id, input.branchId),
          eq(storeBranches.storeId, auth.store.id),
        ),
      )
      .limit(1);
    if (!branch) {
      throw new ResourceNotFoundError("Sucursal");
    }

    const openExisting = await this.db
      .select({ id: posCashRegisters.id })
      .from(posCashRegisters)
      .where(
        and(
          eq(posCashRegisters.storeId, auth.store.id),
          eq(posCashRegisters.branchId, input.branchId),
          eq(posCashRegisters.status, "OPEN"),
        ),
      )
      .limit(1);

    if (openExisting.length > 0) {
      throw new DomainError(
        "REGISTER_ALREADY_OPEN",
        "Esta sucursal ya tiene un turno de caja abierto.",
        409,
      );
    }

    const floatMinor = Math.max(0, Math.trunc(input.openingFloatMinor));
    const [created] = await this.db
      .insert(posCashRegisters)
      .values({
        storeId: auth.store.id,
        branchId: input.branchId,
        openedByUserId: actorUserId,
        status: "OPEN",
        openingFloatMinor: floatMinor,
        expectedCashMinor: floatMinor,
        notes: input.notes?.trim() ?? "",
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "pos.register.opened",
      entityType: "pos_cash_register",
      entityId: created.id,
      metadata: { openingFloatMinor: floatMinor },
    });

    return { registerId: created.id };
  }

  async recordPosSale(
    actorUserId: string,
    storeSlug: string,
    input: {
      branchId: string;
      paymentMethod: PosPaymentMethod;
      tenderedMinor: number;
      lines: ReadonlyArray<{ variantId: string; quantity: number }>;
    },
  ): Promise<{ receiptNumber: string; totalMinor: number; changeMinor: number }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });

    if (input.lines.length === 0) {
      throw new DomainError(
        "EMPTY_POS_CART",
        "Agrega al menos un producto para registrar la venta POS.",
        400,
      );
    }

    const result = await this.db.transaction(async (tx) => {
      const [register] = await tx
        .select()
        .from(posCashRegisters)
        .where(
          and(
            eq(posCashRegisters.storeId, auth.store.id),
            eq(posCashRegisters.branchId, input.branchId),
            eq(posCashRegisters.status, "OPEN"),
          ),
        )
        .limit(1);

      if (!register) {
        throw new DomainError(
          "REGISTER_NOT_OPEN",
          "Debes abrir un turno de caja en esta sucursal antes de cobrar.",
          409,
        );
      }

      const items: PosSaleLineItem[] = [];
      let totalMinor = 0;

      for (const line of input.lines) {
        const qty = Math.max(1, Math.trunc(line.quantity));
        const [variant] = await tx
          .select({
            id: catalogProductVariants.id,
            sku: catalogProductVariants.sku,
            title: catalogProductVariants.title,
            priceMinor: catalogProductVariants.priceMinor,
            stockOnHand: catalogProductVariants.stockOnHand,
            productTitle: catalogProducts.title,
          })
          .from(catalogProductVariants)
          .innerJoin(
            catalogProducts,
            eq(catalogProductVariants.productId, catalogProducts.id),
          )
          .where(
            and(
              eq(catalogProductVariants.id, line.variantId),
              eq(catalogProductVariants.storeId, auth.store.id),
            ),
          )
          .limit(1);

        if (!variant) {
          throw new ResourceNotFoundError("Variante de catálogo");
        }

        const [branchStock] = await tx
          .select()
          .from(branchVariantStock)
          .where(
            and(
              eq(branchVariantStock.branchId, input.branchId),
              eq(branchVariantStock.variantId, variant.id),
            ),
          )
          .limit(1);

        const availableStock = branchStock
          ? Math.min(branchStock.stockOnHand, variant.stockOnHand)
          : variant.stockOnHand;

        if (availableStock < qty) {
          throw new DomainError(
            "INSUFFICIENT_BRANCH_STOCK",
            `Stock insuficiente para ${variant.sku} (disponible: ${availableStock}).`,
            422,
          );
        }

        await tx
          .update(catalogProductVariants)
          .set({ stockOnHand: variant.stockOnHand - qty })
          .where(eq(catalogProductVariants.id, variant.id));

        if (branchStock) {
          await tx
            .update(branchVariantStock)
            .set({
              stockOnHand: branchStock.stockOnHand - qty,
              updatedAt: nowUtc(),
            })
            .where(eq(branchVariantStock.id, branchStock.id));
        }

        const lineTotal = variant.priceMinor * qty;
        totalMinor += lineTotal;
        items.push({
          variantId: variant.id,
          sku: variant.sku,
          title: `${variant.productTitle} — ${variant.title}`,
          quantity: qty,
          unitPriceMinor: variant.priceMinor,
          lineTotalMinor: lineTotal,
        });
      }

      const tenderedMinor =
        input.paymentMethod === "CASH"
          ? Math.max(0, Math.trunc(input.tenderedMinor))
          : totalMinor;

      if (input.paymentMethod === "CASH" && tenderedMinor < totalMinor) {
        throw new DomainError(
          "INSUFFICIENT_TENDERED_CASH",
          "El efectivo recibido es menor al total de la venta.",
          400,
        );
      }

      const changeMinor =
        input.paymentMethod === "CASH" ? tenderedMinor - totalMinor : 0;

      if (input.paymentMethod === "CASH") {
        await tx
          .update(posCashRegisters)
          .set({
            expectedCashMinor: register.expectedCashMinor + totalMinor,
          })
          .where(eq(posCashRegisters.id, register.id));
      }

      const receiptNumber = `POS-${nowUtc().getUTCFullYear()}-${generateOpaqueToken(3).rawToken.toUpperCase()}`;

      await tx.insert(posSales).values({
        storeId: auth.store.id,
        branchId: input.branchId,
        registerId: register.id,
        receiptNumber,
        cashierUserId: actorUserId,
        paymentMethod: input.paymentMethod,
        currencyCode: auth.store.defaultCurrencyCode,
        itemsJson: items,
        subtotalMinor: totalMinor,
        totalMinor,
        tenderedMinor,
        changeMinor,
      });

      return { receiptNumber, totalMinor, changeMinor };
    });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "pos.sale.completed",
      entityType: "pos_sale",
      entityId: result.receiptNumber,
      metadata: {
        paymentMethod: input.paymentMethod,
        totalMinor: result.totalMinor,
      },
    });

    return result;
  }

  async closeCashRegister(
    actorUserId: string,
    storeSlug: string,
    input: { registerId: string; countedCashMinor: number; notes?: string },
  ): Promise<{ discrepancyMinor: number }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });

    const [register] = await this.db
      .select()
      .from(posCashRegisters)
      .where(
        and(
          eq(posCashRegisters.id, input.registerId),
          eq(posCashRegisters.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!register || register.status !== "OPEN") {
      throw new DomainError(
        "REGISTER_NOT_OPEN",
        "El turno de caja ya fue cerrado o no existe.",
        409,
      );
    }

    const counted = Math.max(0, Math.trunc(input.countedCashMinor));
    const discrepancyMinor = counted - register.expectedCashMinor;

    await this.db
      .update(posCashRegisters)
      .set({
        status: "CLOSED",
        closedByUserId: actorUserId,
        countedCashMinor: counted,
        discrepancyMinor,
        notes: input.notes?.trim() || register.notes,
        closedAt: nowUtc(),
      })
      .where(eq(posCashRegisters.id, register.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "pos.register.closed",
      entityType: "pos_cash_register",
      entityId: register.id,
      metadata: { countedCashMinor: counted, discrepancyMinor },
    });

    return { discrepancyMinor };
  }
}
