import type { Metadata } from "next";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { SuperadminSaasCouponsView } from "@/modules/marketing/ui/superadmin-saas-coupons-view";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";

export const metadata: Metadata = {
  title: "Cupones SaaS — OBSIDIAN Superadmin",
};

export default async function AdminSaasCouponsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const coupons = await new MarketingService(ctx.db).listSaasPlatformCoupons(
    ctx.user.id,
  );
  return <SuperadminSaasCouponsView initialCoupons={coupons} />;
}
