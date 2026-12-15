import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialPlanCompareView } from "@/modules/commercial/ui/commercial-expansion-views";

export const metadata: Metadata = {
  title: "Comparativa de Planes — OBSIDIAN Commerce SaaS",
  description:
    "Matriz completa de límites, cupos, dominios SSL, multimoneda y analítica entre los planes Free, Starter, Professional y Enterprise.",
};

export default async function CommercialPricingComparePage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialPlanCompareView viewer={viewer} />;
}
