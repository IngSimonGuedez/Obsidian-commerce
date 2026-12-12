import { redirect } from "next/navigation";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { MAX_FREE_STORES_PER_OWNER } from "@/modules/tenants/onboarding.service";
import { OnboardingStudio } from "@/modules/tenants/ui/onboarding-studio";
import { getRuntimeDb } from "@/shared/db/runtime";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const auth = new AuthService(db);
  const session = await auth.resolveSession(token);

  if (!session) {
    redirect("/auth/login");
  }

  return (
    <OnboardingStudio
      userEmail={session.user.email}
      emailVerified={session.user.emailVerified}
      freeStoresOwnedCount={session.freeStoresOwnedCount}
      maxFreeStores={MAX_FREE_STORES_PER_OWNER}
    />
  );
}
