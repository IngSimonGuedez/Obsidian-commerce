import { randomBytes } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { requireAuthorizedStoreMembership } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  supportTicketMessages,
  supportTickets,
  users,
  type SupportMessageAuthorRole,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export interface SupportTicketSummary {
  readonly id: string;
  readonly ticketNumber: string;
  readonly storeId: string;
  readonly category: SupportTicketCategory;
  readonly priority: SupportTicketPriority;
  readonly subject: string;
  readonly status: SupportTicketStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface SupportTicketMessageView {
  readonly id: string;
  readonly authorRole: SupportMessageAuthorRole;
  readonly authorName: string;
  readonly body: string;
  readonly createdAt: Date;
}

export interface SupportTicketThread {
  readonly ticket: SupportTicketSummary;
  readonly messages: readonly SupportTicketMessageView[];
}

function generateTicketNumber(now: Date): string {
  const year = now.getUTCFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `TKT-${year}-${suffix}`;
}

/**
 * Merchant-to-SaaS Support Ticket Service (`#090` -> `#130`).
 * Enforces row-level `store_id` isolation across both tickets and thread messages.
 */
export class SupportTicketService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  /**
   * Lists support tickets belonging exclusively to `storeSlug`.
   */
  public async listTickets(params: {
    actorUserId: string;
    storeSlug: string;
    status?: SupportTicketStatus | "ALL";
  }): Promise<SupportTicketSummary[]> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const conditions = [eq(supportTickets.storeId, store.id)];
    if (params.status && params.status !== "ALL") {
      conditions.push(eq(supportTickets.status, params.status));
    }

    const rows = await this.db
      .select()
      .from(supportTickets)
      .where(and(...conditions))
      .orderBy(desc(supportTickets.updatedAt));

    return rows.map((row) => this.toSummary(row));
  }

  /**
   * Opens a new `OPEN` support ticket with its initial message linked to `store_id` and `user_id` (`RF-04`).
   */
  public async createTicket(params: {
    actorUserId: string;
    storeSlug: string;
    category: SupportTicketCategory;
    priority?: SupportTicketPriority;
    subject: string;
    message: string;
  }): Promise<SupportTicketThread> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const trimmedSubject = params.subject.trim();
    const trimmedMessage = params.message.trim();

    if (trimmedSubject.length < 4) {
      throw new DomainError(
        "INVALID_TICKET_SUBJECT",
        "El asunto del ticket debe describir tu consulta (mínimo 4 caracteres).",
        400,
      );
    }

    if (trimmedMessage.length < 10) {
      throw new DomainError(
        "INVALID_TICKET_MESSAGE",
        "Describe el detalle de tu solicitud en al menos 10 caracteres.",
        400,
      );
    }

    const now = nowUtc();
    const ticketNumber = generateTicketNumber(now);
    const priority = params.priority ?? "NORMAL";

    const createdTicket = await this.db.transaction(async (tx) => {
      const [ticketRow] = await tx
        .insert(supportTickets)
        .values({
          ticketNumber,
          storeId: store.id,
          createdByUserId: params.actorUserId,
          category: params.category,
          priority,
          subject: trimmedSubject,
          status: "OPEN",
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      await tx.insert(supportTicketMessages).values({
        ticketId: ticketRow.id,
        storeId: store.id,
        authorUserId: params.actorUserId,
        authorRole: "MERCHANT",
        body: trimmedMessage,
        createdAt: now,
      });

      return ticketRow;
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "support.ticket_created",
      entityType: "support_ticket",
      entityId: createdTicket.id,
      metadata: {
        ticketNumber: createdTicket.ticketNumber,
        category: createdTicket.category,
        priority: createdTicket.priority,
      },
    });

    return this.getTicketThread({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
      ticketId: createdTicket.id,
    });
  }

  /**
   * Fetches a single ticket and its full chronological message thread strictly isolated by `store_id`.
   */
  public async getTicketThread(params: {
    actorUserId: string;
    storeSlug: string;
    ticketId: string;
  }): Promise<SupportTicketThread> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [ticketRow] = await this.db
      .select()
      .from(supportTickets)
      .where(
        and(
          eq(supportTickets.id, params.ticketId),
          eq(supportTickets.storeId, store.id),
        ),
      )
      .limit(1);

    if (!ticketRow) {
      throw new ResourceNotFoundError("El ticket de soporte");
    }

    const messageRows = await this.db
      .select({
        message: supportTicketMessages,
        authorName: users.fullName,
      })
      .from(supportTicketMessages)
      .leftJoin(users, eq(supportTicketMessages.authorUserId, users.id))
      .where(
        and(
          eq(supportTicketMessages.ticketId, ticketRow.id),
          eq(supportTicketMessages.storeId, store.id),
        ),
      )
      .orderBy(asc(supportTicketMessages.createdAt));

    return {
      ticket: this.toSummary(ticketRow),
      messages: messageRows.map(({ message, authorName }) => ({
        id: message.id,
        authorRole: message.authorRole,
        authorName:
          authorName ??
          (message.authorRole === "PLATFORM_SUPPORT"
            ? "Soporte OBSIDIAN"
            : "Comerciante"),
        body: message.body,
        createdAt: message.createdAt,
      })),
    };
  }

  /**
   * Appends a merchant reply onto an existing ticket owned by `store_id`.
   */
  public async replyToTicket(params: {
    actorUserId: string;
    storeSlug: string;
    ticketId: string;
    message: string;
  }): Promise<SupportTicketThread> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const trimmedBody = params.message.trim();
    if (trimmedBody.length < 2) {
      throw new DomainError(
        "INVALID_TICKET_REPLY",
        "Escribe un mensaje válido antes de enviar la respuesta.",
        400,
      );
    }

    const [ticketRow] = await this.db
      .select()
      .from(supportTickets)
      .where(
        and(
          eq(supportTickets.id, params.ticketId),
          eq(supportTickets.storeId, store.id),
        ),
      )
      .limit(1);

    if (!ticketRow) {
      throw new ResourceNotFoundError("El ticket de soporte");
    }

    if (ticketRow.status === "CLOSED") {
      throw new DomainError(
        "TICKET_CLOSED",
        "Este ticket se encuentra cerrado. Abre una nueva solicitud si necesitas seguimiento adicional.",
        409,
      );
    }

    const now = nowUtc();
    const nextStatus: SupportTicketStatus =
      ticketRow.status === "RESOLVED" ? "OPEN" : ticketRow.status;

    await this.db.transaction(async (tx) => {
      await tx.insert(supportTicketMessages).values({
        ticketId: ticketRow.id,
        storeId: store.id,
        authorUserId: params.actorUserId,
        authorRole: "MERCHANT",
        body: trimmedBody,
        createdAt: now,
      });

      await tx
        .update(supportTickets)
        .set({ status: nextStatus, updatedAt: now })
        .where(eq(supportTickets.id, ticketRow.id));
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "support.ticket_replied",
      entityType: "support_ticket",
      entityId: ticketRow.id,
      metadata: { ticketNumber: ticketRow.ticketNumber },
    });

    return this.getTicketThread({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
      ticketId: ticketRow.id,
    });
  }

  private toSummary(row: typeof supportTickets.$inferSelect): SupportTicketSummary {
    return {
      id: row.id,
      ticketNumber: row.ticketNumber,
      storeId: row.storeId,
      category: row.category,
      priority: row.priority,
      subject: row.subject,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
