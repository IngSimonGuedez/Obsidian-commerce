import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialContactView } from "@/modules/commercial/ui/commercial-contact-view";

export const metadata: Metadata = {
  title: "Contacto Comercial y Migraciones Enterprise — OBSIDIAN Commerce",
  description:
    "Comunícate con el equipo comercial y de arquitectura de OBSIDIAN para consultas de planes, migraciones multi-tienda y soporte regional en Latinoamérica y el mundo.",
  openGraph: {
    title: "Contacto Comercial — OBSIDIAN Commerce",
    description:
      "Atención directa para marcas, estudios y empresas en crecimiento.",
    type: "website",
  },
};

export default async function CommercialContactPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialContactView viewer={viewer} />;
}
