import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontShell } from "@/modules/storefront/ui/storefront-shell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}): Promise<Metadata> {
  const { storeSlug } = await params;
  const { bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) {
    return {
      title: "Tienda no encontrada",
      robots: { index: false, follow: false },
    };
  }

  const allowIndex =
    bootstrap.store.status === "ACTIVE" && bootstrap.theme.seo.allowIndexing;

  return {
    title: bootstrap.theme.seo.metaTitle || `${bootstrap.store.name} | Tienda Online`,
    description: bootstrap.theme.seo.metaDescription,
    openGraph: {
      title: bootstrap.theme.seo.metaTitle || bootstrap.store.name,
      description: bootstrap.theme.seo.metaDescription,
      images: bootstrap.theme.seo.ogImageUrl
        ? [{ url: bootstrap.theme.seo.ogImageUrl }]
        : undefined,
    },
    robots: allowIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function PublicStorefrontLayout({
  params,
  children,
}: {
  params: Promise<{ storeSlug: string }>;
  children: React.ReactNode;
}) {
  const { storeSlug } = await params;
  const { bootstrap, viewerIsStoreMember } = await loadPublicStorefrontContext({
    storeSlug,
  });

  if (!bootstrap) {
    notFound();
  }

  // `RF-01` (Epic 009): A SUSPENDED store disables its public storefront immediately for everyone
  if (bootstrap.store.status === "SUSPENDED") {
    return (
      <div
        style={{
          backgroundColor: bootstrap.theme.palette.headerBg,
          color: bootstrap.theme.palette.headerText,
        }}
        className="min-h-screen flex items-center justify-center px-6 text-center"
      >
        <div className="max-w-md flex flex-col items-center gap-4">
          <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">
            Operación pausada
          </span>
          <h1 className="text-[32px] font-bold tracking-[-0.03em]">
            {bootstrap.store.name}
          </h1>
          <p className="text-[14px] opacity-75 leading-relaxed">
            Este comercio no se encuentra disponible públicamente en este momento.
          </p>
        </div>
      </div>
    );
  }

  // `CB-03`: Unauthenticated visitors see a clean preparation screen for DRAFT stores
  if (bootstrap.store.status !== "ACTIVE" && !viewerIsStoreMember) {
    return (
      <div
        style={{
          backgroundColor: bootstrap.theme.palette.headerBg,
          color: bootstrap.theme.palette.headerText,
        }}
        className="min-h-screen flex items-center justify-center px-6 text-center"
      >
        <div className="max-w-md flex flex-col items-center gap-4">
          <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">
            Próximamente
          </span>
          <h1 className="text-[32px] font-bold tracking-[-0.03em]">
            {bootstrap.store.name}
          </h1>
          <p className="text-[14px] opacity-75 leading-relaxed">
            Esta tienda se encuentra en preparación. Vuelve pronto para descubrir nuestro catálogo oficial.
          </p>
        </div>
      </div>
    );
  }

  return <StorefrontShell bootstrap={bootstrap}>{children}</StorefrontShell>;
}
