import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { PlatformSecurityOpsService } from "@/modules/superadmin/platform-security-ops.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPDATE_APP_STATUS"),
    appSlug: z.string().trim().min(2).max(64),
    approvalStatus: z.enum(["APPROVED", "PENDING", "SUSPENDED"]),
    isFeatured: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("UPDATE_STAFF_ROLE"),
    targetUserId: z.string().uuid(),
    platformRole: z.enum(["USER", "PLATFORM_SUPERADMIN"]),
  }),
  z.object({
    action: z.literal("CREATE_ANNOUNCEMENT"),
    title: z.string().trim().min(3).max(160),
    body: z.string().trim().min(5).max(2000),
    severity: z.enum(["INFO", "WARNING", "CRITICAL"]),
    targetAudience: z.string().trim().max(32).optional(),
  }),
  z.object({
    action: z.literal("TOGGLE_ANNOUNCEMENT"),
    announcementId: z.string().uuid(),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("CREATE_SECURITY_BLOCK"),
    ipOrCidr: z.string().trim().min(4).max(64),
    reason: z.string().trim().min(3).max(240),
    severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  }),
  z.object({
    action: z.literal("TOGGLE_SECURITY_BLOCK"),
    blockId: z.string().uuid(),
    isActive: z.boolean(),
  }),
]);

export async function GET() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const workspace = await new PlatformSecurityOpsService(db).getWorkspace(
      session.user.id,
    );
    return NextResponse.json({ workspace });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = actionSchema.parse(await request.json());
    const svc = new PlatformSecurityOpsService(db);

    switch (body.action) {
      case "UPDATE_APP_STATUS":
        await svc.updateMarketplaceAppStatus(
          session.user.id,
          body.appSlug,
          body.approvalStatus,
          body.isFeatured,
        );
        break;
      case "UPDATE_STAFF_ROLE":
        await svc.updateStaffRole(
          session.user.id,
          body.targetUserId,
          body.platformRole,
        );
        break;
      case "CREATE_ANNOUNCEMENT":
        await svc.createAnnouncement(session.user.id, {
          title: body.title,
          body: body.body,
          severity: body.severity,
          targetAudience: body.targetAudience,
        });
        break;
      case "TOGGLE_ANNOUNCEMENT":
        await svc.toggleAnnouncement(
          session.user.id,
          body.announcementId,
          body.isActive,
        );
        break;
      case "CREATE_SECURITY_BLOCK":
        await svc.createSecurityBlock(session.user.id, {
          ipOrCidr: body.ipOrCidr,
          reason: body.reason,
          severity: body.severity,
        });
        break;
      case "TOGGLE_SECURITY_BLOCK":
        await svc.toggleSecurityBlock(
          session.user.id,
          body.blockId,
          body.isActive,
        );
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id);
    return NextResponse.json({ workspace });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
