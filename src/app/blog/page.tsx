import type { Metadata } from "next";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialBlogIndexView } from "@/modules/commercial/ui/commercial-cms-views";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Recursos y Blog — OBSIDIAN Commerce SaaS",
  description:
    "Guías técnicas sobre comercio electrónico multi-tenant, precios ISO 4217, IVA/IGV/ITBMS y operaciones D2C en Latinoamérica.",
};

export const dynamic = "force-dynamic";

export default async function CommercialBlogPage() {
  const viewer = await resolveCommercialViewerSession();
  const db = await getRuntimeDb();
  const posts = await new PlatformCmsService(db).listPublishedBlogPosts();
  return <CommercialBlogIndexView viewer={viewer} posts={posts} />;
}
