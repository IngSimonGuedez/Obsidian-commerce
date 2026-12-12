import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import { getRuntimeDb } from "@/shared/db/runtime";

/**
 * Per-request deduplicated Server Component guard for `/stores/[storeSlug]/*`.
 * Redirects unauthenticated visitors to `/auth/login` and returns `404` when
 * the authenticated user does not belong to `storeSlug`.
 */
export const resolveMerchantPageContext = cache(async (storeSlug: string) => {
  const rawSessionToken = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const auth = new AuthService(db);
  const session = await auth.resolveSession(rawSessionToken);

  if (!session || !rawSessionToken) {
    redirect("/auth/login");
  }

  const onboarding = new OnboardingService(db);
  const bundle = await onboarding.getAuthorizedStoreBundle({
    actorUserId: session.user.id,
    storeSlug,
  });

  if (!bundle) {
    notFound();
  }

  return {
    db,
    session,
    rawSessionToken,
    store: bundle.store,
    role: bundle.role,
    onboardingProfile: bundle.onboardingProfile,
  };
});
