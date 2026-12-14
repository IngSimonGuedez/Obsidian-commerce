import { and, gte, or, eq, sql } from "drizzle-orm";
import type { CommercialContactInput } from "@/modules/commercial/api-contracts";
import type { DatabaseClient } from "@/shared/db/client";
import { auditLogs, commercialLeads } from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";

export const CONTACT_RATE_LIMIT_WINDOW_MINUTES = 15;
export const CONTACT_RATE_LIMIT_MAX_SUBMISSIONS = 3;

export interface SubmittedCommercialLead {
  readonly id: string;
  readonly referenceCode: string;
  readonly fullName: string;
  readonly workEmail: string;
  readonly companyName: string;
  readonly topic: string;
  readonly createdAt: string;
}

/**
 * Public Commercial SaaS Lead Capture & Anti-Spam Rate-Limit Service (Epic 002 · `#010`).
 */
export class CommercialService {
  constructor(private readonly db: DatabaseClient) {}

  async submitContactLead(
    input: CommercialContactInput & { requesterFingerprint: string },
  ): Promise<SubmittedCommercialLead> {
    const now = new Date();
    const windowStart = new Date(
      now.getTime() - CONTACT_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    );
    const normalizedEmail = input.workEmail.trim().toLowerCase();
    const fingerprint = input.requesterFingerprint.trim() || "anon-local";

    const [{ recentCount }] = await this.db
      .select({ recentCount: sql<number>`count(*)::int` })
      .from(commercialLeads)
      .where(
        and(
          gte(commercialLeads.createdAt, windowStart),
          or(
            eq(commercialLeads.requesterFingerprint, fingerprint),
            eq(commercialLeads.workEmail, normalizedEmail),
          ),
        ),
      );

    if ((recentCount ?? 0) >= CONTACT_RATE_LIMIT_MAX_SUBMISSIONS) {
      throw new DomainError(
        "TOO_MANY_CONTACT_REQUESTS",
        `Hemos recibido múltiples solicitudes recientes. Por favor aguarda ${CONTACT_RATE_LIMIT_WINDOW_MINUTES} minutos antes de enviar otra consulta.`,
        429,
      );
    }

    const [{ totalCount }] = await this.db
      .select({ totalCount: sql<number>`count(*)::int` })
      .from(commercialLeads);

    const year = now.getUTCFullYear();
    const seq = String((totalCount ?? 0) + 1).padStart(4, "0");
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    const referenceCode = `LEAD-${year}-${seq}-${rand}`;

    const created = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(commercialLeads)
        .values({
          referenceCode,
          fullName: input.fullName.trim(),
          workEmail: normalizedEmail,
          companyName: input.companyName.trim(),
          countryCode: input.countryCode,
          monthlyVolumeBand: input.monthlyVolumeBand,
          topic: input.topic,
          message: input.message.trim(),
          requesterFingerprint: fingerprint,
          status: "NEW",
        })
        .returning();

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: null,
        action: "COMMERCIAL_CONTACT_LEAD_SUBMITTED",
        entityType: "commercial_leads",
        entityId: row!.id,
        metadata: {
          referenceCode: row!.referenceCode,
          topic: row!.topic,
          countryCode: row!.countryCode,
          monthlyVolumeBand: row!.monthlyVolumeBand,
        },
      });

      return row!;
    });

    return {
      id: created.id,
      referenceCode: created.referenceCode,
      fullName: created.fullName,
      workEmail: created.workEmail,
      companyName: created.companyName,
      topic: created.topic,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
