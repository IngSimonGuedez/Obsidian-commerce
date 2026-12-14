import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { resolveCommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialBlogArticleView } from "@/modules/commercial/ui/commercial-cms-views";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Artículo Técnico — Blog OBSIDIAN Commerce",
};

export const dynamic = "force-dynamic";

export default async function CommercialBlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const viewer = await resolveCommercialViewerSession();
  const db = await getRuntimeDb();
  const post = await new PlatformCmsService(db).getPublishedBlogPostBySlug(
    slug,
  );
  if (!post) {
    notFound();
  }
  return <CommercialBlogArticleView viewer={viewer} post={post} />;
}
