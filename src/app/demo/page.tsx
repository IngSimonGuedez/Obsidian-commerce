import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialDemoRequestView } from "@/modules/commercial/ui/commercial-expansion-views";

export const metadata: Metadata = {
  title: "Solicitar Demostración — OBSIDIAN Commerce SaaS",
  description:
    "Agenda una sesión técnica de arquitectura multi-tenant, migración CSV y configuración fiscal LATAM.",
};

export default async function CommercialDemoPage() {
  const viewer = await resolveCommercialViewerSession();
  return <CommercialDemoRequestView viewer={viewer} />;
}
