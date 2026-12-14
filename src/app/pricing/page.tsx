import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialPricingView } from "@/modules/commercial/ui/commercial-pricing-view";

export const metadata: Metadata = {
  title: "Planes y Precios en USD (0% Comisión) — OBSIDIAN Commerce",
  description:
    "Compara los planes Free (US$ 0), Starter (US$ 19), Professional (US$ 49) y Enterprise (US$ 149) con 20% de descuento anual y 14 días de prueba gratis sin tarjeta.",
  openGraph: {
    title: "Planes Comerciales y Comparativa — OBSIDIAN Commerce",
    description:
      "Precios transparentes en USD, 20% de ahorro anual y 0.00% de comisión propia por venta.",
    type: "website",
  },
};

export default async function CommercialPricingPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialPricingView viewer={viewer} />;
}
