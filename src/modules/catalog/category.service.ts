import { and, asc, eq, ne } from "drizzle-orm";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { catalogCategories, catalogProducts } from "@/shared/db/schema";
import {
  CategoryHierarchyCycleError,
  DomainError,
  ResourceNotFoundError,
} from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export interface CatalogCategoryItem {
  readonly id: string;
  readonly storeId: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly sortOrder: number;
  readonly productCount: number;
  readonly updatedAt: Date;
}

/**
 * Multi-tenant Hierarchical Category Service (`#034`) with cycle protection.
 */
export class CategoryService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  public async listForStore(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<CatalogCategoryItem[]> {
    const { store } = await requireAuthorizedStoreMembership(this.db, params);

    const [categories, productLinks] = await Promise.all([
      this.db
        .select()
        .from(catalogCategories)
        .where(eq(catalogCategories.storeId, store.id))
        .orderBy(asc(catalogCategories.sortOrder), asc(catalogCategories.name)),
      this.db
        .select({
          id: catalogProducts.id,
          categoryId: catalogProducts.categoryId,
        })
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id)),
    ]);

    const countByCategory = new Map<string, number>();
    for (const p of productLinks) {
      if (!p.categoryId) continue;
      countByCategory.set(
        p.categoryId,
        (countByCategory.get(p.categoryId) ?? 0) + 1,
      );
    }

    return categories.map((cat) => ({
      id: cat.id,
      storeId: cat.storeId,
      parentId: cat.parentId,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      productCount: countByCategory.get(cat.id) ?? 0,
      updatedAt: cat.updatedAt,
    }));
  }

  public async createCategory(params: {
    actorUserId: string;
    storeSlug: string;
    name: string;
    slug?: string | null;
    parentId?: string | null;
    description?: string | null;
    sortOrder?: number;
  }): Promise<CatalogCategoryItem> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const cleanName = params.name.trim();
    if (cleanName.length < 2) {
      throw new DomainError(
        "INVALID_CATEGORY_NAME",
        "El nombre de la categoría debe tener al menos 2 caracteres.",
        400,
      );
    }

    const parentId = params.parentId?.trim() || null;
    if (parentId) {
      await this.assertCategoryBelongsToStore(store.id, parentId);
    }

    const slug = await this.allocateUniqueSlug(
      store.id,
      params.slug?.trim() || cleanName,
    );

    const [created] = await this.db
      .insert(catalogCategories)
      .values({
        storeId: store.id,
        parentId,
        name: cleanName,
        slug,
        description: params.description?.trim() || null,
        sortOrder: Number.isInteger(params.sortOrder) ? Number(params.sortOrder) : 0,
      })
      .returning();

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.category_created",
      entityType: "catalog_category",
      entityId: created.id,
      metadata: { slug: created.slug, parentId: created.parentId },
    });

    return {
      id: created.id,
      storeId: created.storeId,
      parentId: created.parentId,
      name: created.name,
      slug: created.slug,
      description: created.description,
      sortOrder: created.sortOrder,
      productCount: 0,
      updatedAt: created.updatedAt,
    };
  }

  public async updateCategory(params: {
    actorUserId: string;
    storeSlug: string;
    categoryId: string;
    name: string;
    slug?: string | null;
    parentId?: string | null;
    description?: string | null;
    sortOrder?: number;
  }): Promise<CatalogCategoryItem> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const allStoreCategories = await this.db
      .select()
      .from(catalogCategories)
      .where(eq(catalogCategories.storeId, store.id));

    const target = allStoreCategories.find((c) => c.id === params.categoryId);
    if (!target) {
      throw new ResourceNotFoundError("La categoría");
    }

    const cleanName = params.name.trim();
    if (cleanName.length < 2) {
      throw new DomainError(
        "INVALID_CATEGORY_NAME",
        "El nombre de la categoría debe tener al menos 2 caracteres.",
        400,
      );
    }

    const nextParentId = params.parentId?.trim() || null;
    if (nextParentId) {
      if (nextParentId === target.id) {
        throw new CategoryHierarchyCycleError();
      }
      const byId = new Map(allStoreCategories.map((c) => [c.id, c]));
      if (!byId.has(nextParentId)) {
        throw new ResourceNotFoundError("La categoría padre indicada");
      }

      // Walk ancestors upward to prevent A -> B -> A cycles
      let cursor: string | null = nextParentId;
      const visited = new Set<string>([target.id]);
      while (cursor) {
        if (visited.has(cursor)) {
          throw new CategoryHierarchyCycleError();
        }
        visited.add(cursor);
        cursor = byId.get(cursor)?.parentId ?? null;
      }
    }

    const slug = await this.allocateUniqueSlug(
      store.id,
      params.slug?.trim() || cleanName,
      target.id,
    );

    const [updated] = await this.db
      .update(catalogCategories)
      .set({
        name: cleanName,
        slug,
        parentId: nextParentId,
        description: params.description?.trim() || null,
        sortOrder:
          params.sortOrder !== undefined ? params.sortOrder : target.sortOrder,
        updatedAt: nowUtc(),
      })
      .where(
        and(
          eq(catalogCategories.id, target.id),
          eq(catalogCategories.storeId, store.id),
        ),
      )
      .returning();

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.category_updated",
      entityType: "catalog_category",
      entityId: updated.id,
      metadata: { slug: updated.slug, parentId: updated.parentId },
    });

    const list = await this.listForStore({
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    return list.find((c) => c.id === updated.id)!;
  }

  public async deleteCategory(params: {
    actorUserId: string;
    storeSlug: string;
    categoryId: string;
  }): Promise<{ deletedId: string }> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const deleted = await this.db.transaction(async (tx) => {
      const [target] = await tx
        .select()
        .from(catalogCategories)
        .where(
          and(
            eq(catalogCategories.id, params.categoryId),
            eq(catalogCategories.storeId, store.id),
          ),
        );

      if (!target) {
        throw new ResourceNotFoundError("La categoría");
      }

      await tx
        .update(catalogCategories)
        .set({ parentId: target.parentId, updatedAt: nowUtc() })
        .where(
          and(
            eq(catalogCategories.storeId, store.id),
            eq(catalogCategories.parentId, target.id),
          ),
        );

      await tx
        .update(catalogProducts)
        .set({ categoryId: null, updatedAt: nowUtc() })
        .where(
          and(
            eq(catalogProducts.storeId, store.id),
            eq(catalogProducts.categoryId, target.id),
          ),
        );

      await tx
        .delete(catalogCategories)
        .where(
          and(
            eq(catalogCategories.id, target.id),
            eq(catalogCategories.storeId, store.id),
          ),
        );

      return target.id;
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.category_deleted",
      entityType: "catalog_category",
      entityId: deleted,
      metadata: {},
    });

    return { deletedId: deleted };
  }

  private async assertCategoryBelongsToStore(
    storeId: string,
    categoryId: string,
  ): Promise<void> {
    const [found] = await this.db
      .select({ id: catalogCategories.id })
      .from(catalogCategories)
      .where(
        and(
          eq(catalogCategories.id, categoryId),
          eq(catalogCategories.storeId, storeId),
        ),
      );
    if (!found) {
      throw new ResourceNotFoundError("La categoría padre indicada");
    }
  }

  private async allocateUniqueSlug(
    storeId: string,
    rawInput: string,
    excludeCategoryId?: string,
  ): Promise<string> {
    const base = slugifyCatalogText(rawInput);
    let candidate = base;
    let suffix = 2;

    while (suffix < 100) {
      const existing = await this.db
        .select({ id: catalogCategories.id })
        .from(catalogCategories)
        .where(
          excludeCategoryId
            ? and(
                eq(catalogCategories.storeId, storeId),
                eq(catalogCategories.slug, candidate),
                ne(catalogCategories.id, excludeCategoryId),
              )
            : and(
                eq(catalogCategories.storeId, storeId),
                eq(catalogCategories.slug, candidate),
              ),
        );

      if (existing.length === 0) {
        return candidate;
      }
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return `${base}-${Date.now()}`;
  }
}
