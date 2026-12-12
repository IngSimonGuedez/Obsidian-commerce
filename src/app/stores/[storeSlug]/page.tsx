import { notFound, redirect } from "next/navigation";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import { LiveStoreWorkspace } from "@/modules/tenants/ui/live-store-workspace";
import { getRuntimeDb } from "@/shared/db/runtime";

export const dynamic = "force-dynamic";

export default async function StoreScopedDashboardPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const auth = new AuthService(db);
  const session = await auth.resolveSession(token);

  if (!session) {
    redirect("/auth/login");
  }

  const { storeSlug } = await params;
  const onboarding = new OnboardingService(db);
  const bundle = await onboarding.getAuthorizedStoreBundle({
    actorUserId: session.user.id,
    storeSlug,
  });

  if (!bundle) {
    notFound();
  }

  return (
    <LiveStoreWorkspace
      userFullName={session.user.fullName}
      userEmail={session.user.email}
      emailVerified={session.user.emailVerified}
      store={bundle.store}
      role={bundle.role}
      profile={bundle.onboardingProfile}
    />
  );
}
