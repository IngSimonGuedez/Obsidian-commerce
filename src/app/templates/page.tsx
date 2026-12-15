import type { Metadata } from "next";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialTemplatesGalleryView } from "@/modules/commercial/ui/commercial-expansion-views";
import { GlobalThemesAndProvidersService } from "@/modules/superadmin/global-themes-providers.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Plantillas Oficiales — OBSIDIAN Commerce SaaS",
  description:
    "Explora arquitecturas visuales editoriales con contraste WCAG AA, personalización sin código y soporte multimoneda.",
};

export const dynamic = "force-dynamic";

export default async function CommercialTemplatesPage() {
  const viewer = await resolveCommercialViewerSession();
  const db = await getRuntimeDb();
  const themes = await new GlobalThemesAndProvidersService(
    db,
  ).listActiveThemesForPublicGallery();
  return <CommercialTemplatesGalleryView viewer={viewer} themes={themes} />;
}
