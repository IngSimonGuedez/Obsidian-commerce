import React from "react";
import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";

/**
 * `CB-01` Store-themed 404 screen when a buyer opens a deleted, archived, or draft product URL.
 */
export function StorefrontNotFoundCard({
  storeSlug,
  theme,
  title = "Esta pieza no está disponible",
  description = "Es posible que el producto haya sido retirado, archivado o su enlace haya cambiado.",
}: {
  storeSlug: string;
  theme: StorefrontThemeConfig;
  title?: string;
  description?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-20 text-center flex flex-col items-center gap-5">
      <div
        style={{ backgroundColor: theme.palette.cardBg, color: theme.palette.accent }}
        className="flex size-16 items-center justify-center rounded-full border border-black/10"
      >
        <SearchX className="size-7" aria-hidden="true" />
      </div>
      <h1 className="text-[28px] font-bold tracking-[-0.025em]">{title}</h1>
      <p style={{ color: theme.palette.textSecondary }} className="text-[14px] max-w-md">
        {description}
      </p>
      <Link
        href={`/s/${storeSlug}/catalog`}
        style={{
          backgroundColor: theme.palette.accent,
          color: theme.palette.accentText,
        }}
        className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-bold"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>Volver al catálogo completo</span>
      </Link>
    </div>
  );
}
