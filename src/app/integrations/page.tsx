import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialIntegrationsView } from "@/modules/commercial/ui/commercial-integrations-view";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Integraciones y Apps — OBSIDIAN Commerce SaaS",
  description:
    "Conecta analítica server-side, mensajería LATAM, facturación electrónica y webhooks firmados HMAC-SHA256.",
};

export const dynamic = "force-dynamic";

export default async function CommercialIntegrationsPage() {
  const viewer = await resolveCommercialViewerSession();
  const db = await getRuntimeDb();
  const apps = await new AppsAndWebhooksService(db).listPublicIntegrations();
  return <CommercialIntegrationsView viewer={viewer} apps={apps} />;
}
