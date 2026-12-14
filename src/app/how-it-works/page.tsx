import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialHowItWorksView } from "@/modules/commercial/ui/commercial-how-it-works-view";

export const metadata: Metadata = {
  title: "Cómo Funciona — Lanza tu Tienda en 4 Etapas | OBSIDIAN Commerce",
  description:
    "Conoce el proceso paso a paso para configurar país, moneda ISO 4217, catálogo con variantes, diseño visual y cobros sin comisión propia en OBSIDIAN.",
  openGraph: {
    title: "Cómo Crear tu Tienda Online en OBSIDIAN Commerce",
    description:
      "Del registro gratuito al primer pedido liquidado en cuatro etapas claras.",
    type: "website",
  },
};

export default async function CommercialHowItWorksPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialHowItWorksView viewer={viewer} />;
}
