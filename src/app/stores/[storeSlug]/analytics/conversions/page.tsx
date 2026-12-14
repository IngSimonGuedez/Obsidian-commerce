import type { Metadata } from "next";
import {
  MerchantAnalyticsService,
  type AnalyticsWindowRange,
} from "@/modules/analytics/merchant-analytics.service";
import { ConversionsAnalyticsView } from "@/modules/analytics/ui/merchant-analytics-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Análisis de Conversiones — OBSIDIAN Analítica",
};

const VALID_RANGES = new Set<AnalyticsWindowRange>([
  "7d",
  "30d",
  "90d",
  "month",
]);

export default async function StoreConversionsAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const [{ storeSlug }, sp] = await Promise.all([params, searchParams]);
  const ctx = await resolveMerchantPageContext(storeSlug);
  const range: AnalyticsWindowRange = VALID_RANGES.has(
    sp.range as AnalyticsWindowRange,
  )
    ? (sp.range as AnalyticsWindowRange)
    : "30d";

  const data = await new MerchantAnalyticsService(
    ctx.db,
  ).getAnalyticsWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
    range,
  });
  return <ConversionsAnalyticsView data={data} />;
}
