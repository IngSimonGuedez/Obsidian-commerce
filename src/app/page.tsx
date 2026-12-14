import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialHomeView } from "@/modules/commercial/ui/commercial-home-view";

export const metadata: Metadata = {
  title: "OBSIDIAN Commerce — Plataforma Ecommerce SaaS Multi-Tenant (0% Comisión)",
  description:
    "Crea, administra y escala tu propia tienda online física o digital en Latinoamérica y el mundo con 0% de comisión propia, monedas locales ISO 4217 y Kardex auditable.",
  openGraph: {
    title: "OBSIDIAN Commerce — Ecommerce SaaS sin comisión por venta",
    description:
      "Escaparate editorial independiente, pagos LATAM/Global y planes desde US$ 0 con 14 días de prueba sin tarjeta.",
    type: "website",
  },
};

export default async function HomePage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialHomeView viewer={viewer} />;
}
