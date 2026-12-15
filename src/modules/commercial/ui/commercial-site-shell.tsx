"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, Menu, X } from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { cn } from "@/shared/lib/cn";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";

export type CommercialNavKey =
  | "home"
  | "features"
  | "integrations"
  | "how-it-works"
  | "templates"
  | "pricing"
  | "customers"
  | "blog"
  | "faq"
  | "demo"
  | "contact"
  | "legal";

interface CommercialSiteShellProps {
  activeNav: CommercialNavKey;
  viewer: CommercialViewerSession;
  children: React.ReactNode;
}

const NAV_LINKS: ReadonlyArray<{
  key: CommercialNavKey;
  label: string;
  href: string;
}> = [
  { key: "home", label: "Inicio", href: "/" },
  { key: "features", label: "Funcionalidades", href: "/features" },
  { key: "integrations", label: "Integraciones", href: "/integrations" },
  { key: "how-it-works", label: "Cómo funciona", href: "/how-it-works" },
  { key: "templates", label: "Plantillas", href: "/templates" },
  { key: "pricing", label: "Precios", href: "/pricing" },
  { key: "customers", label: "Casos de éxito", href: "/customers" },
  { key: "blog", label: "Blog", href: "/blog" },
  { key: "demo", label: "Demo", href: "/demo" },
  { key: "contact", label: "Contacto", href: "/contact" },
];

export function CommercialSiteShell({
  activeNav,
  viewer,
  children,
}: CommercialSiteShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const authenticatedHref = viewer.primaryStoreSlug
    ? `/stores/${viewer.primaryStoreSlug}/dashboard`
    : "/stores";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Unified `#161A1C` Command Header */}
      <header className="sticky top-0 z-40 h-[72px] border-b border-[var(--border-dark)] bg-[var(--bg-header)] text-[var(--text-inverse)]">
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          {/* Brand Anchor */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-white focus-visible:outline-none"
          >
            <span className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#7FE0F5]">
              <Layers className="size-4 stroke-[2]" />
            </span>
            <span className="text-[16.5px] font-bold tracking-[-0.03em]">
              OBSIDIAN
            </span>
          </Link>

          {/* Primary Navigation */}
          <nav
            aria-label="Navegación comercial principal"
            className="hidden lg:flex items-center gap-1"
          >
            {NAV_LINKS.map((item) => {
              const isCurrent = item.key === activeNav;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[13px] tracking-[-0.01em] transition-colors",
                    isCurrent
                      ? "bg-[var(--bg-header-secondary)] text-white font-semibold"
                      : "text-[var(--text-header-muted)] hover:text-white font-medium",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Atmosphere Switcher + Session-Aware CTAs (`CB-02`) */}
          <div className="flex items-center gap-2.5">
            <AtmosphericModeSwitcher variant="compact" />

            {viewer.isAuthenticated ? (
              <Link
                href={authenticatedHref}
                className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-semibold text-[#171B1D] hover:bg-[#F1F4F5]"
              >
                <span>Ir a mi panel</span>
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="hidden sm:inline-flex min-h-9 items-center rounded-full px-3.5 text-[12.5px] font-medium text-[var(--text-header-muted)] hover:text-white transition-colors"
                >
                  Iniciar sesión
                </Link>
                <Link
                  href="/auth/register?plan=free&interval=monthly"
                  className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-semibold text-[#171B1D] hover:bg-[#F1F4F5]"
                >
                  <span>Crear tienda gratis</span>
                  <ArrowRight className="size-3.5 text-[#0787A4]" />
                </Link>
              </>
            )}

            <button
              type="button"
              aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex lg:hidden size-9 items-center justify-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-white cursor-pointer"
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen ? (
          <div className="lg:hidden border-b border-[var(--border-dark)] bg-[var(--bg-header)] px-5 py-4">
            <nav
              aria-label="Navegación móvil"
              className="flex flex-col gap-1"
            >
              {NAV_LINKS.map((item) => {
                const isCurrent = item.key === activeNav;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "rounded-xl px-3.5 py-2.5 text-[13.5px]",
                      isCurrent
                        ? "bg-[var(--bg-header-secondary)] text-white font-semibold"
                        : "text-[var(--text-header-muted)] hover:text-white",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {!viewer.isAuthenticated ? (
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 rounded-xl border border-[var(--border-dark)] px-3.5 py-2.5 text-center text-[13px] font-semibold text-white"
                >
                  Iniciar sesión
                </Link>
              ) : null}
            </nav>
          </div>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Architectural Commercial Footer */}
      <footer className="border-t border-[var(--border-dark)] bg-[var(--bg-header)] text-[var(--text-inverse)]">
        <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="inline-flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#7FE0F5]">
                  <Layers className="size-3.5" />
                </span>
                <span className="text-[15.5px] font-bold tracking-[-0.02em] text-white">
                  OBSIDIAN Commerce
                </span>
              </div>
              <p className="max-w-md text-[13px] leading-relaxed text-[var(--text-header-muted)]">
                Plataforma SaaS multi-tenant para crear, administrar y escalar marcas digitales en Latinoamérica y el mercado global con 0.00% de comisión propia por venta.
              </p>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2.5 text-[13px]">
              <p className="font-semibold text-white">Plataforma</p>
              <Link
                href="/features"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Funcionalidades
              </Link>
              <Link
                href="/how-it-works"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Cómo funciona
              </Link>
              <Link
                href="/pricing"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Planes y precios USD
              </Link>
              <Link
                href="/pricing/compare"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Comparativa de planes
              </Link>
              <Link
                href="/templates"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Plantillas oficiales
              </Link>
              <Link
                href="/customers"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Casos de éxito
              </Link>
              <Link
                href="/blog"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Recursos y blog
              </Link>
              <Link
                href="/design-system"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Sistema de diseño
              </Link>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2.5 text-[13px]">
              <p className="font-semibold text-white">Atención</p>
              <Link
                href="/faq"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Preguntas frecuentes
              </Link>
              <Link
                href="/contact"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Contacto comercial
              </Link>
              <Link
                href="/demo"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Solicitar demostración
              </Link>
              <Link
                href="/auth/login"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Acceso comerciantes
              </Link>
              <Link
                href="/stores"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Selector de tiendas
              </Link>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2.5 text-[13px]">
              <p className="font-semibold text-white">Marco legal</p>
              <Link
                href="/legal/terms"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Términos y condiciones
              </Link>
              <Link
                href="/legal/privacy"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Política de privacidad
              </Link>
              <Link
                href="/legal/cookies"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Política de cookies
              </Link>
              <Link
                href="/legal/dpa"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Acuerdo de datos (DPA)
              </Link>
              <Link
                href="/legal/acceptable-use"
                className="text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                Política de uso aceptable
              </Link>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border-dark)] pt-6 text-[12px] text-[var(--text-header-muted)] sm:flex-row sm:items-center sm:justify-between">
            <span>
              © 2026 OBSIDIAN Commerce SaaS. Arquitectura multi-tenant aislada por comercio.
            </span>
            <span className="font-mono-tech tabular-nums">
              USD · COP · CLP · MXN · PEN · ARS · BRL
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
