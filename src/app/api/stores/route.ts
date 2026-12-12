import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import {
  MAX_FREE_STORES_PER_OWNER,
  OnboardingService,
} from "@/modules/tenants/onboarding.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { UnauthorizedSessionError } from "@/shared/domain/errors";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

const supportedCurrencyCodes = Object.keys(CURRENCY_CATALOG) as [
  CurrencyCode,
  ...CurrencyCode[],
];

const onboardingSchema = z.object({
  companyName: z.string().trim().min(2, "Ingresa el nombre de tu empresa o proyecto."),
  storeName: z.string().trim().min(2, "Ingresa el nombre público de la tienda."),
  desiredSlug: z.string().trim().optional(),
  countryCode: z.string().trim().length(2, "Selecciona un país válido."),
  defaultCurrencyCode: z.enum(supportedCurrencyCodes),
  timezone: z.string().trim().min(3, "Selecciona una zona horaria válida."),
  businessType: z.string().trim().min(2, "Indica el tipo de negocio."),
  commercialCategory: z.string().trim().min(2, "Selecciona la categoría comercial."),
  productFocus: z.enum(["PHYSICAL", "DIGITAL", "HYBRID"]),
  themeTemplateId: z.string().trim().min(2, "Elige una dirección visual inicial."),
  paymentMethods: z.array(z.string().trim()).min(1, "Selecciona al menos un método de cobro."),
  shippingMethods: z.array(z.string().trim()).min(1, "Selecciona al menos una modalidad de entrega."),
});

export async function GET() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const session = await auth.resolveSession(token);

    if (!session) {
      throw new UnauthorizedSessionError();
    }

    return NextResponse.json({
      user: session.user,
      stores: session.stores,
      freeStoresOwnedCount: session.freeStoresOwnedCount,
      maxFreeStores: MAX_FREE_STORES_PER_OWNER,
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const session = await auth.resolveSession(token);

    if (!session) {
      throw new UnauthorizedSessionError();
    }

    const body = onboardingSchema.parse(await request.json());
    const onboarding = new OnboardingService(db);

    const created = await onboarding.completeOnboarding(session.user.id, body);

    return NextResponse.json(
      {
        store: created.store,
        wasSlugAdjusted: created.wasSlugAdjusted,
        nextPath: `/stores/${created.store.slug}`,
      },
      { status: 201 },
    );
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
