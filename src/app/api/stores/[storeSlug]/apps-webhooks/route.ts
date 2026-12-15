import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("INSTALL_APP"),
    appSlug: z.string().trim().min(2).max(64),
    configJson: z.record(z.string(), z.string()).optional(),
  }),
  z.object({
    action: z.literal("TOGGLE_APP"),
    appSlug: z.string().trim().min(2).max(64),
    status: z.enum(["ACTIVE", "PAUSED"]),
  }),
  z.object({
    action: z.literal("UNINSTALL_APP"),
    appSlug: z.string().trim().min(2).max(64),
  }),
  z.object({
    action: z.literal("CREATE_API_KEY"),
    label: z.string().trim().min(2).max(120),
    scopes: z.array(z.string().trim()).optional(),
  }),
  z.object({
    action: z.literal("REVOKE_API_KEY"),
    keyId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("CREATE_WEBHOOK"),
    label: z.string().trim().min(2).max(120),
    targetUrl: z.string().trim().min(8).max(500),
    events: z.array(z.string().trim()).optional(),
  }),
  z.object({
    action: z.literal("DISPATCH_TEST_WEBHOOK"),
    webhookId: z.string().uuid(),
    eventName: z.string().trim().min(2).max(80).optional(),
  }),
  z.object({
    action: z.literal("TOGGLE_WEBHOOK"),
    webhookId: z.string().uuid(),
    isActive: z.boolean(),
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

    const workspace = await new AppsAndWebhooksService(db).getWorkspace(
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
    const svc = new AppsAndWebhooksService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "INSTALL_APP":
        await svc.installApp(
          session.user.id,
          storeSlug,
          body.appSlug,
          body.configJson ?? {},
        );
        break;
      case "TOGGLE_APP":
        await svc.toggleInstalledApp(
          session.user.id,
          storeSlug,
          body.appSlug,
          body.status,
        );
        break;
      case "UNINSTALL_APP":
        await svc.uninstallApp(session.user.id, storeSlug, body.appSlug);
        break;
      case "CREATE_API_KEY": {
        const res = await svc.createApiKey(
          session.user.id,
          storeSlug,
          body.label,
          body.scopes ?? [],
        );
        extra = { rawSecretKey: res.rawSecretKey };
        break;
      }
      case "REVOKE_API_KEY":
        await svc.revokeApiKey(session.user.id, storeSlug, body.keyId);
        break;
      case "CREATE_WEBHOOK": {
        const res = await svc.createWebhook(session.user.id, storeSlug, {
          label: body.label,
          targetUrl: body.targetUrl,
          events: body.events ?? [],
        });
        extra = { signingSecret: res.signingSecret };
        break;
      }
      case "DISPATCH_TEST_WEBHOOK": {
        const delivery = await svc.dispatchTestWebhook(
          session.user.id,
          storeSlug,
          body.webhookId,
          body.eventName,
        );
        extra = { delivery };
        break;
      }
      case "TOGGLE_WEBHOOK":
        await svc.toggleWebhook(
          session.user.id,
          storeSlug,
          body.webhookId,
          body.isActive,
        );
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
