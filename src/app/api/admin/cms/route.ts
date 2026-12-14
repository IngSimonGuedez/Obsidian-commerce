import { NextResponse } from "next/server";
import { z } from "zod";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const saveCmsEntrySchema = z.object({
  id: z.string().uuid().optional(),
  entryType: z.enum(["BLOG_POST", "CASE_STUDY"]),
  slug: z.string().trim().max(160).optional(),
  title: z.string().trim().min(4).max(200),
  excerpt: z.string().trim().min(10).max(360),
  bodyMarkdown: z.string().trim().min(15).max(16000),
  category: z.string().trim().min(2).max(80),
  authorName: z.string().trim().min(2).max(120),
  readingMinutes: z.coerce.number().int().min(1).max(60).optional(),
  companyName: z.string().trim().max(140).nullable().optional(),
  countryCode: z.string().trim().max(2).nullable().optional(),
  headlineMetric: z.string().trim().max(120).nullable().optional(),
  quoteAuthorRole: z.string().trim().max(140).nullable().optional(),
  coverImageUrl: z.string().trim().max(500).nullable().optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

const toggleCmsStatusSchema = z.object({
  entryId: z.string().uuid(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export async function POST(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = saveCmsEntrySchema.parse(await request.json());
    const svc = new PlatformCmsService(db);
    await svc.saveCmsEntry(session.user.id, body);
    const entries = await svc.listAllCmsEntries(session.user.id);
    return NextResponse.json({ entries }, { status: body.id ? 200 : 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = toggleCmsStatusSchema.parse(await request.json());
    const svc = new PlatformCmsService(db);
    await svc.setCmsEntryStatus({
      actorUserId: session.user.id,
      entryId: body.entryId,
      status: body.status,
    });
    const entries = await svc.listAllCmsEntries(session.user.id);
    return NextResponse.json({ entries });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
