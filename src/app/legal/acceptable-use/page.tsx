import type { Metadata } from "next";
import { COMMERCIAL_LEGAL_DOCUMENTS } from "@/modules/commercial/legal-documents";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { LegalDocumentView } from "@/modules/commercial/ui/legal-document-view";

const doc = COMMERCIAL_LEGAL_DOCUMENTS["acceptable-use"];

export const metadata: Metadata = {
  title: `${doc.title} — OBSIDIAN Commerce`,
  description: doc.summary,
};

export default async function LegalAcceptableUsePage() {
  const viewer = await resolveCommercialViewerSession();
  return <LegalDocumentView document={doc} viewer={viewer} />;
}
