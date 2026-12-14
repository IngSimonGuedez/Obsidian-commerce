import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialFeaturesView } from "@/modules/commercial/ui/commercial-features-view";

export const metadata: Metadata = {
  title: "Funcionalidades y Módulos — OBSIDIAN Commerce SaaS",
  description:
    "Explora los 10 módulos operativos de OBSIDIAN: catálogo físico/digital, variantes cartesianas, Kardex, checkout ACID anti-sobreventa, editor WCAG y pagos LATAM/Global.",
  openGraph: {
    title: "Funcionalidades Operativas — OBSIDIAN Commerce",
    description:
      "Arquitectura multi-tenant completa con 0% de comisión propia por transacción.",
    type: "website",
  },
};

export default async function CommercialFeaturesPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialFeaturesView viewer={viewer} />;
}
