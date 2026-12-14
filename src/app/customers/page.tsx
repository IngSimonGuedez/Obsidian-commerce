import type { Metadata } from "next";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialCaseStudiesView } from "@/modules/commercial/ui/commercial-cms-views";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Casos de Éxito — OBSIDIAN Commerce SaaS",
  description:
    "Marcas reales en Latinoamérica que escalan ventas directas con 0% de comisión propia, monedas locales ISO 4217 e inventario transaccional.",
};

export const dynamic = "force-dynamic";

export default async function CommercialCustomersCaseStudiesPage() {
  const viewer = await resolveCommercialViewerSession();
  const db = await getRuntimeDb();
  const caseStudies = await new PlatformCmsService(
    db,
  ).listPublishedCaseStudies();
  return (
    <CommercialCaseStudiesView viewer={viewer} caseStudies={caseStudies} />
  );
}
