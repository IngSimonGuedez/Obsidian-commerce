import { and, desc, eq, isNull } from "drizzle-orm";
import { requireAuthorizedStoreMembership } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  merchantNotifications,
  type MerchantNotificationCategory,
} from "@/shared/db/schema";
import { ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export type NotificationFilter =
  | "ALL"
  | "UNREAD"
  | MerchantNotificationCategory;

export interface MerchantNotificationItem {
  readonly id: string;
  readonly storeId: string;
  readonly category: MerchantNotificationCategory;
  readonly title: string;
  readonly body: string;
  readonly actionHref: string | null;
  readonly isRead: boolean;
  readonly readAt: Date | null;
  readonly createdAt: Date;
}

/**
 * Operational Notification Feed Service (`#029`) strictly isolated by `store_id`.
 */
export class MerchantNotificationService {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Emits a new operational notification scoped to `storeId`.
   */
  public async emitForStore(params: {
    storeId: string;
    category: MerchantNotificationCategory;
    title: string;
    body: string;
    actionHref?: string | null;
  }): Promise<MerchantNotificationItem> {
    const [inserted] = await this.db
      .insert(merchantNotifications)
      .values({
        storeId: params.storeId,
        category: params.category,
        title: params.title.trim(),
        body: params.body.trim(),
        actionHref: params.actionHref ?? null,
      })
      .returning();

    return this.toItem(inserted);
  }

  /**
   * Counts unread notifications for a given `storeId`.
   */
  public async countUnreadForStoreId(storeId: string): Promise<number> {
    const rows = await this.db
      .select({ id: merchantNotifications.id })
      .from(merchantNotifications)
      .where(
        and(
          eq(merchantNotifications.storeId, storeId),
          isNull(merchantNotifications.readAt),
        ),
      );
    return rows.length;
  }

  /**
   * Lists notifications for an authorized store member filtered by status or category.
   */
  public async listForStore(params: {
    actorUserId: string;
    storeSlug: string;
    filter?: NotificationFilter;
  }): Promise<{
    items: MerchantNotificationItem[];
    unreadCount: number;
  }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const allRows = await this.db
      .select()
      .from(merchantNotifications)
      .where(eq(merchantNotifications.storeId, store.id))
      .orderBy(desc(merchantNotifications.createdAt));

    const unreadCount = allRows.filter((r) => r.readAt === null).length;
    const filter = params.filter ?? "ALL";

    const filtered = allRows.filter((row) => {
      if (filter === "ALL") return true;
      if (filter === "UNREAD") return row.readAt === null;
      return row.category === filter;
    });

    return {
      items: filtered.map((row) => this.toItem(row)),
      unreadCount,
    };
  }

  /**
   * Marks a single notification as read strictly within the caller's authorized `store_id`.
   */
  public async markRead(params: {
    actorUserId: string;
    storeSlug: string;
    notificationId: string;
  }): Promise<MerchantNotificationItem> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [updated] = await this.db
      .update(merchantNotifications)
      .set({ readAt: nowUtc() })
      .where(
        and(
          eq(merchantNotifications.id, params.notificationId),
          eq(merchantNotifications.storeId, store.id),
        ),
      )
      .returning();

    if (!updated) {
      throw new ResourceNotFoundError("La notificación indicada");
    }

    return this.toItem(updated);
  }

  /**
   * Marks every unread notification in the store as read.
   */
  public async markAllRead(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<{ updatedCount: number }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, params);

    const updated = await this.db
      .update(merchantNotifications)
      .set({ readAt: nowUtc() })
      .where(
        and(
          eq(merchantNotifications.storeId, store.id),
          isNull(merchantNotifications.readAt),
        ),
      )
      .returning({ id: merchantNotifications.id });

    return { updatedCount: updated.length };
  }

  private toItem(
    row: typeof merchantNotifications.$inferSelect,
  ): MerchantNotificationItem {
    return {
      id: row.id,
      storeId: row.storeId,
      category: row.category,
      title: row.title,
      body: row.body,
      actionHref: row.actionHref,
      isRead: row.readAt !== null,
      readAt: row.readAt,
      createdAt: row.createdAt,
    };
  }
}
