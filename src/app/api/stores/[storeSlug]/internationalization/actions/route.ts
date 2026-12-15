import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { StoreInternationalizationService } from "@/modules/tenants/internationalization.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

const SUPPORTED_CURRENCY_CODES = Object.keys(CURRENCY_CATALOG) as [
  CurrencyCode,
  ...CurrencyCode[],
];

const actionEnvelopeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ADD_CUSTOM_DOMAIN"),
    hostname: z.string().trim().min(4).max(190),
  }),
  z.object({
    action: z.literal("VERIFY_DOMAIN_SSL"),
    domainId: z.string().uuid(),
    makePrimary: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("UPSERT_CURRENCY"),
    currencyCode: z.enum(SUPPORTED_CURRENCY_CODES),
    rateMicros: z.coerce.number().int().positive(),
    roundingMode: z.enum(["EXACT", "NEAREST_UNIT"]).optional(),
    isEnabled: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("UPSERT_LANGUAGE"),
    localeCode: z.enum(["es-419", "es-ES", "pt-BR", "en-US"]),
    isDefault: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    translationsJson: z.record(z.string(), z.string()),
  }),
  z.object({
    action: z.literal("CREATE_SHIPPING_ZONE"),
    name: z.string().trim().min(2).max(120),
    countryCodes: z.array(z.string().trim().min(2).max(2)).min(1),
    regionPattern: z.string().trim().max(160).optional(),
    baseRateMinor: z.coerce.number().int().min(0),
    freeOverMinor: z.coerce.number().int().min(0).nullable().optional(),
    estimatedMinDays: z.coerce.number().int().min(1).max(90).optional(),
    estimatedMaxDays: z.coerce.number().int().min(1).max(120).optional(),
  }),
  z.object({
    action: z.literal("CREATE_BRAND"),
    name: z.string().trim().min(2).max(120),
    originCountry: z.string().trim().max(2).optional(),
    storyExcerpt: z.string().trim().max(280).optional(),
    isFeatured: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("CREATE_MEDIA_BANNER"),
    title: z.string().trim().min(2).max(160),
    subtitle: z.string().trim().max(240).optional(),
    imageUrl: z.string().trim().min(2).max(500),
    ctaLabel: z.string().trim().max(80).optional(),
    ctaHref: z.string().trim().max(200).optional(),
    placement: z
      .enum(["HERO_PRIMARY", "COLLECTION_STRIP", "ANNOUNCEMENT_PROMO"])
      .optional(),
  }),
  z.object({
    action: z.literal("UPDATE_SEO_SETTINGS"),
    productTitleTemplate: z.string().trim().min(4).max(160),
    categoryTitleTemplate: z.string().trim().min(4).max(160),
    canonicalDomainPreference: z.string().trim().min(2).max(24),
    robotsPolicy: z.string().trim().min(2).max(40),
    structuredDataEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal("CREATE_SEO_REDIRECT"),
    sourcePath: z.string().trim().min(2).max(240),
    targetPath: z.string().trim().min(1).max(240),
    httpCode: z.union([z.literal(301), z.literal(302)]).optional(),
  }),
]);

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

    const svc = new StoreInternationalizationService(db);
    const actorUserId = session.user.id;
    const envelope = actionEnvelopeSchema.parse(await request.json());

    switch (envelope.action) {
      case "ADD_CUSTOM_DOMAIN":
        return NextResponse.json(
          await svc.addCustomDomain({
            actorUserId,
            storeSlug,
            hostname: envelope.hostname,
          }),
        );
      case "VERIFY_DOMAIN_SSL":
        return NextResponse.json(
          await svc.verifyCustomDomainSsl({
            actorUserId,
            storeSlug,
            domainId: envelope.domainId,
            makePrimary: envelope.makePrimary,
          }),
        );
      case "UPSERT_CURRENCY":
        return NextResponse.json(
          await svc.upsertCurrencyConfig({
            actorUserId,
            storeSlug,
            currencyCode: envelope.currencyCode,
            rateMicros: envelope.rateMicros,
            roundingMode: envelope.roundingMode,
            isEnabled: envelope.isEnabled,
          }),
        );
      case "UPSERT_LANGUAGE":
        return NextResponse.json(
          await svc.upsertLanguageConfig({
            actorUserId,
            storeSlug,
            localeCode: envelope.localeCode,
            isDefault: envelope.isDefault,
            isPublished: envelope.isPublished,
            translationsJson: envelope.translationsJson,
          }),
        );
      case "CREATE_SHIPPING_ZONE":
        return NextResponse.json(
          await svc.createShippingZone({
            actorUserId,
            storeSlug,
            name: envelope.name,
            countryCodes: envelope.countryCodes,
            regionPattern: envelope.regionPattern,
            baseRateMinor: envelope.baseRateMinor,
            freeOverMinor: envelope.freeOverMinor,
            estimatedMinDays: envelope.estimatedMinDays,
            estimatedMaxDays: envelope.estimatedMaxDays,
          }),
        );
      case "CREATE_BRAND":
        return NextResponse.json(
          await svc.createCatalogBrand({
            actorUserId,
            storeSlug,
            name: envelope.name,
            originCountry: envelope.originCountry,
            storyExcerpt: envelope.storyExcerpt,
            isFeatured: envelope.isFeatured,
          }),
        );
      case "CREATE_MEDIA_BANNER":
        return NextResponse.json(
          await svc.createMediaBanner({
            actorUserId,
            storeSlug,
            title: envelope.title,
            subtitle: envelope.subtitle,
            imageUrl: envelope.imageUrl,
            ctaLabel: envelope.ctaLabel,
            ctaHref: envelope.ctaHref,
            placement: envelope.placement,
          }),
        );
      case "UPDATE_SEO_SETTINGS":
        return NextResponse.json(
          await svc.updateSeoSettings({
            actorUserId,
            storeSlug,
            productTitleTemplate: envelope.productTitleTemplate,
            categoryTitleTemplate: envelope.categoryTitleTemplate,
            canonicalDomainPreference: envelope.canonicalDomainPreference,
            robotsPolicy: envelope.robotsPolicy,
            structuredDataEnabled: envelope.structuredDataEnabled,
          }),
        );
      case "CREATE_SEO_REDIRECT":
        return NextResponse.json(
          await svc.createSeoRedirect({
            actorUserId,
            storeSlug,
            sourcePath: envelope.sourcePath,
            targetPath: envelope.targetPath,
            httpCode: envelope.httpCode,
          }),
        );
    }
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
