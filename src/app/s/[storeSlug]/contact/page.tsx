import React from "react";
import { notFound } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#110` Storefront Contact Page (`/s/[storeSlug]/contact`).
 */
export default async function StorefrontContactPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const { store, theme } = bootstrap;
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];
  const addressLine = [store.fiscalAddress, store.city, store.region]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto w-full max-w-[960px] px-5 sm:px-8 py-14 flex flex-col gap-8">
      <div className="border-b border-black/10 pb-6">
        <span
          style={{ color: theme.palette.accent }}
          className="text-[11px] font-bold uppercase tracking-[0.12em]"
        >
          Atención al Comprador
        </span>
        <h1 className={cn("mt-1 text-[32px] font-bold tracking-[-0.03em]", headingFont)}>
          Contacto — {store.name}
        </h1>
        <p style={{ color: theme.palette.textSecondary }} className="mt-2 text-[14px]">
          Comunícate directamente con el equipo de {store.name} para consultas sobre productos, envíos o devoluciones.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-6 flex flex-col gap-2"
        >
          <Mail style={{ color: theme.palette.accent }} className="size-5" aria-hidden="true" />
          <h2 className="text-[14px] font-bold">Correo electrónico</h2>
          <p style={{ color: theme.palette.textSecondary }} className="text-[13px] break-all">
            {store.contactEmail || "Disponible próximamente"}
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-6 flex flex-col gap-2"
        >
          <Phone style={{ color: theme.palette.accent }} className="size-5" aria-hidden="true" />
          <h2 className="text-[14px] font-bold">Teléfono comercial</h2>
          <p style={{ color: theme.palette.textSecondary }} className="text-[13px]">
            {store.contactPhone || "No especificado"}
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-6 flex flex-col gap-2"
        >
          <MapPin style={{ color: theme.palette.accent }} className="size-5" aria-hidden="true" />
          <h2 className="text-[14px] font-bold">Ubicación</h2>
          <p style={{ color: theme.palette.textSecondary }} className="text-[13px]">
            {addressLine || store.countryCode}
          </p>
        </div>
      </div>
    </div>
  );
}
