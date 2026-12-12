import { asc, eq } from "drizzle-orm";
import type { DatabaseClient } from "@/shared/db/client";
import { auditLogs } from "@/shared/db/schema";
import {
  assertTenantContext,
  type TenantContext,
} from "@/modules/tenants/tenant-context";

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|apikey|api_key|authorization|cookie|private_key|card_number|cvv/i;

/**
 * Recursively strips sensitive credentials from audit metadata before persistence.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!input || typeof input !== "object") {
    return {};
  }

  const sanitizeValue = (val: unknown): unknown => {
    if (Array.isArray(val)) {
      return val.map(sanitizeValue);
    }
    if (val !== null && typeof val === "object") {
      return sanitizeObject(val as Record<string, unknown>);
    }
    return val;
  };

  const sanitizeObject = (obj: Record<string, unknown>): Record<string, unknown> => {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        clean[key] = "[REDACTED]";
      } else {
        clean[key] = sanitizeValue(value);
      }
    }
    return clean;
  };

  return sanitizeObject(input);
}

export interface RecordAuditEventInput {
  storeId?: string | null;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

/**
 * Immutable platform and store audit trail service (`audit_logs`).
 */
export class AuditService {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Writes an immutable UTC audit event after redacting any accidental credential fields.
   */
  public async record(input: RecordAuditEventInput) {
    const safeMetadata = sanitizeAuditMetadata(input.metadata);

    const [entry] = await this.db
      .insert(auditLogs)
      .values({
        storeId: input.storeId ?? null,
        actorUserId: input.actorUserId ?? null,
        action: input.action.trim(),
        entityType: input.entityType.trim(),
        entityId: input.entityId.trim(),
        metadata: safeMetadata,
      })
      .returning();

    return entry;
  }

  /**
   * Lists audit events strictly belonging to the given `TenantContext`.
   */
  public async listForTenant(tenant: TenantContext) {
    assertTenantContext(tenant);

    return this.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.storeId, tenant.storeId))
      .orderBy(asc(auditLogs.createdAt));
  }
}
