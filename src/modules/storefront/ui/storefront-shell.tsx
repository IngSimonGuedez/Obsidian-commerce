import React from "react";
import Link from "next/link";
import { Search, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { StorefrontHeaderActions } from "@/modules/orders-checkout/ui/storefront-header-actions";
import type { PublicStorefrontBootstrap } from "@/modules/storefront/storefront.service";
import type { StorefrontFontChoice } from "@/modules/storefront/theme-config";
import { cn } from "@/shared/lib/cn";

export const HEADING_FONT_CLASSES: Record<StorefrontFontChoice, string> = {
  inter: "font-sans",
  manrope: "font-display",
  "instrument-serif": "font-editorial",
};

export function resolveStorefrontHref(storeSlug: string, rawHref: string): string {
  const clean = rawHref.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  const normalized = clean.startsWith("/") ? clean : `/${clean}`;
  if (normalized === "/") return `/s/${storeSlug}`;
  if (normalized.startsWith(`/s/${storeSlug}`)) return normalized;
  return `/s/${storeSlug}${normalized}`;
}

export interface StorefrontShellProps {
  bootstrap: PublicStorefrontBootstrap;
  children: React.ReactNode;
}

/**
 * Multi-tenant Public Buyer Storefront Frame (`/s/[storeSlug]/*`):
 * Applies the store's published (or draft-preview) palette, typography, announcement bar,
 * editable navigation menu (`#060`), search bar, and legal footer (`#110`, `#113`–`#115`).
 */
export function StorefrontShell({ bootstrap, children }: StorefrontShellProps) {
  const { store, theme, isPreviewDraft, pages } = bootstrap;
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];
  const bodyFont =
    theme.typography.bodyFont === "manrope" ? "font-display" : "font-sans";

  return (
    <div
      style={{
        backgroundColor: theme.palette.surfaceBg,
        color: theme.palette.textPrimary,
      }}
      className={cn("min-h-screen flex flex-col", bodyFont)}
    >
      {/* Draft Preview Indicator (Only visible to authenticated store members via ?preview=draft) */}
      {isPreviewDraft ? (
        <div className="bg-[#161A1C] text-white px-4 py-2 text-center text-[12px] flex flex-wrap items-center justify-center gap-3 border-b border-white/15">
          <span className="font-semibold text-[#5BD2EC]">
            Vista Previa de Borrador
          </span>
          <span className="text-[#98A2A6]">
            Los compradores siguen viendo la versión publicada hasta que publiques tus cambios.
          </span>
          <Link
            href={`/stores/${store.slug}/storefront/editor`}
            className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-[#161A1C]"
          >
            Volver al editor
          </Link>
        </div>
      ) : null}

      {/* Optional Announcement Bar */}
      {theme.sections.showAnnouncementBar && theme.sections.announcementText ? (
        <div
          style={{
            backgroundColor: theme.palette.accent,
            color: theme.palette.accentText,
          }}
          className="px-4 py-2 text-center text-[12px] font-medium"
        >
          {theme.sections.announcementText}
        </div>
      ) : null}

      {/* Storefront Header */}
      <header
        style={{
          backgroundColor: theme.palette.headerBg,
          color: theme.palette.headerText,
        }}
        className="sticky top-0 z-30 border-b border-black/10"
      >
        <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href={`/s/${store.slug}`}
            className="inline-flex items-center gap-2.5 min-w-0"
          >
            <span
              style={{
                backgroundColor: theme.palette.accent,
                color: theme.palette.accentText,
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg"
            >
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <span
              className={cn(
                "text-[19px] font-bold tracking-[-0.025em] truncate",
                headingFont,
              )}
            >
              {store.name}
            </span>
          </Link>

          <nav
            aria-label="Navegación principal de la tienda"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium"
          >
            {theme.navigation.map((item, idx) => (
              <Link
                key={`${item.label}-${idx}`}
                href={resolveStorefrontHref(store.slug, item.href)}
                className="opacity-80 hover:opacity-100 transition-opacity"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <form
              action={`/s/${store.slug}/catalog`}
              method="GET"
              className="hidden sm:flex items-center gap-2"
            >
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 opacity-60"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="q"
                  aria-label="Buscar productos en la tienda"
                  placeholder="Buscar…"
                  className="h-9 w-36 lg:w-48 rounded-full border border-white/20 bg-white/10 pl-8 pr-3 text-[12px] placeholder:opacity-70 focus:outline-none focus:ring-1 focus:ring-white/40"
                />
              </div>
            </form>

            <StorefrontHeaderActions
              storeSlug={store.slug}
              accentColor={theme.palette.accent}
              accentTextColor={theme.palette.accentText}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Optional Trust Strip */}
      {theme.sections.showTrustStrip ? (
        <section
          style={{ backgroundColor: theme.palette.cardBg }}
          className="border-t border-black/10 px-5 sm:px-8 py-8"
        >
          <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 sm:grid-cols-3 gap-6 text-[13px]">
            <div className="flex items-start gap-3">
              <Truck
                style={{ color: theme.palette.accent }}
                className="size-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">Despacho verificado</p>
                <p style={{ color: theme.palette.textSecondary }} className="text-[12px] mt-0.5">
                  Inventario actualizado en tiempo real por SKU.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck
                style={{ color: theme.palette.accent }}
                className="size-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">Compra protegida</p>
                <p style={{ color: theme.palette.textSecondary }} className="text-[12px] mt-0.5">
                  Precios claros en {store.currencyCode} y políticas transparentes.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShoppingBag
                style={{ color: theme.palette.accent }}
                className="size-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">Atención directa</p>
                <p style={{ color: theme.palette.textSecondary }} className="text-[12px] mt-0.5">
                  {store.contactEmail || "Soporte directo desde la página de contacto."}
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Storefront Footer */}
      <footer
        style={{
          backgroundColor: theme.palette.headerBg,
          color: theme.palette.headerText,
        }}
        className="border-t border-black/10 px-5 sm:px-8 py-12"
      >
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="flex flex-col gap-2">
            <p className={cn("text-[18px] font-bold", headingFont)}>
              {store.name}
            </p>
            <p className="text-[12px] opacity-75 max-w-xs leading-relaxed">
              {theme.seo.metaDescription}
            </p>
            <p className="text-[11px] font-mono-tech opacity-60 mt-1">
              {store.countryCode} · {store.currencyCode}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-[13px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] opacity-60">
              Tienda
            </p>
            <Link href={`/s/${store.slug}`} className="opacity-80 hover:opacity-100">
              Inicio
            </Link>
            <Link href={`/s/${store.slug}/catalog`} className="opacity-80 hover:opacity-100">
              Catálogo completo
            </Link>
            <Link href={`/s/${store.slug}/cart`} className="opacity-80 hover:opacity-100">
              Carrito de compras
            </Link>
            <Link href={`/s/${store.slug}/account/orders`} className="opacity-80 hover:opacity-100">
              Mis pedidos
            </Link>
            <Link href={`/s/${store.slug}/contact`} className="opacity-80 hover:opacity-100">
              Contacto
            </Link>
            <Link href={`/s/${store.slug}/wholesale`} className="opacity-80 hover:opacity-100">
              Mayoristas B2B
            </Link>
            <Link href={`/s/${store.slug}/returns-portal`} className="opacity-80 hover:opacity-100">
              Devoluciones
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-[13px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] opacity-60">
              Información y Políticas
            </p>
            {pages.map((p) => (
              <Link
                key={p.id}
                href={`/s/${store.slug}/pages/${p.slug}`}
                className="opacity-80 hover:opacity-100"
              >
                {p.title}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
