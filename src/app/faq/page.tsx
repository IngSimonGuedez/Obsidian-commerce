import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialFaqView } from "@/modules/commercial/ui/commercial-faq-view";

export const metadata: Metadata = {
  title: "Preguntas Frecuentes (FAQ) — OBSIDIAN Commerce SaaS",
  description:
    "Resuelve dudas sobre 0% de comisión por venta, prueba gratuita de 14 días sin tarjeta, monedas locales LATAM, productos digitales y resguardo de datos.",
  openGraph: {
    title: "Preguntas Frecuentes — OBSIDIAN Commerce",
    description:
      "Respuestas claras sobre facturación en USD, pasarelas, inventario y seguridad.",
    type: "website",
  },
};

export default async function CommercialFaqPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialFaqView viewer={viewer} />;
}
