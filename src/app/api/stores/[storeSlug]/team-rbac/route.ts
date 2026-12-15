import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { TeamRbacService } from "@/modules/tenants/team-rbac.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("INVITE_MEMBER"),
    email: z.string().trim().email(),
    role: z.enum(["OWNER", "ADMIN", "STAFF"]),
  }),
  z.object({
    action: z.literal("REVOKE_INVITATION"),
    invitationId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("UPDATE_MEMBER_ROLE"),
    targetUserId: z.string().uuid(),
    role: z.enum(["OWNER", "ADMIN", "STAFF"]),
  }),
  z.object({
    action: z.literal("REMOVE_MEMBER"),
    targetUserId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("UPDATE_ROLE_PERMISSIONS"),
    role: z.enum(["OWNER", "ADMIN", "STAFF"]),
    permissions: z.record(z.string(), z.boolean()),
  }),
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const workspace = await new TeamRbacService(db).getWorkspace(
      session.user.id,
      storeSlug,
    );
    return NextResponse.json({ workspace });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = actionSchema.parse(await request.json());
    const svc = new TeamRbacService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "INVITE_MEMBER": {
        const res = await svc.inviteMember(session.user.id, storeSlug, {
          email: body.email,
          role: body.role,
        });
        extra = { inviteToken: res.inviteToken, invitation: res.invitation };
        break;
      }
      case "REVOKE_INVITATION":
        await svc.revokeInvitation(session.user.id, storeSlug, body.invitationId);
        break;
      case "UPDATE_MEMBER_ROLE":
        await svc.updateMemberRole(
          session.user.id,
          storeSlug,
          body.targetUserId,
          body.role,
        );
        break;
      case "REMOVE_MEMBER":
        await svc.removeMember(session.user.id, storeSlug, body.targetUserId);
        break;
      case "UPDATE_ROLE_PERMISSIONS":
        await svc.updateRolePermissions(
          session.user.id,
          storeSlug,
          body.role,
          body.permissions,
        );
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
