import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { StorefrontNotFoundCard } from "@/modules/storefront/ui/storefront-not-found-card";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#113` Shipping & Returns, `#114` Privacy, `#115` Terms, and custom informational pages.
 */
export default async function StorefrontCustomPage({
  params,
}: {
  params: Promise<{ storeSlug: string; pageSlug: string }>;
}) {
  const { storeSlug, pageSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const page = await new StorefrontService(db).getPublicPage({
    storeSlug: bootstrap.store.slug,
    pageSlug,
  });

  if (!page) {
    return (
      <StorefrontNotFoundCard
        storeSlug={bootstrap.store.slug}
        theme={bootstrap.theme}
        title="Página no encontrada"
        description="El documento o política que buscas no está publicado en esta tienda."
      />
    );
  }

  const headingFont = HEADING_FONT_CLASSES[bootstrap.theme.typography.headingFont];

  return (
    <article className="mx-auto w-full max-w-[820px] px-5 sm:px-8 py-14 flex flex-col gap-6">
      <Link
        href={`/s/${bootstrap.store.slug}`}
        style={{ color: bootstrap.theme.palette.textSecondary }}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold hover:underline"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        <span>Volver a {bootstrap.store.name}</span>
      </Link>

      <header className="border-b border-black/10 pb-5">
        <h1 className={cn("text-[30px] sm:text-[36px] font-bold tracking-[-0.03em]", headingFont)}>
          {page.title}
        </h1>
      </header>

      <div
        style={{ color: bootstrap.theme.palette.textSecondary }}
        className="text-[15px] leading-relaxed whitespace-pre-line"
      >
        {page.bodyMarkdown}
      </div>
    </article>
  );
}
