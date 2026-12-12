"use client";

import React from "react";
import Link from "next/link";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";

export interface AuthMonolithStageProps {
  coordinate: string;
  numeralWatermark: string;
  headlineTop: string;
  headlineEditorial: string;
  manifesto: string;
  formTitle: string;
  formSubtitle: string;
  children: React.ReactNode;
  footerLinks?: React.ReactNode;
}

/**
 * Asymmetrical 7/5 Split Monolith Stage for `/auth/login` (`#018`) and `/auth/register` (`#019`).
 * Rejects generic centered login boxes: left 7 columns carry naked architectural typography
 * directly over the `#181B20` ground; right 5 columns anchor a full-height `#20242B` graphite slab
 * bounded by a 1px warm amber meridian.
 */
export function AuthMonolithStage({
  coordinate,
  numeralWatermark,
  headlineTop,
  headlineEditorial,
  manifesto,
  formTitle,
  formSubtitle,
  children,
  footerLinks,
}: AuthMonolithStageProps) {
  return (
    <div className="relative min-h-screen grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
      {/* Sculptural Tonal Arcs in Background */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          d="M -60 900 C 120 520, 480 390, 920 430 L 920 900 Z"
          fill="var(--arc-sculpt-primary)"
        />
        <path
          d="M 520 -40 C 460 210, 650 380, 1020 420 L 1020 -40 Z"
          fill="var(--arc-sculpt-secondary)"
        />
      </svg>

      {/* Left 7-Column Naked Editorial Architecture */}
      <section className="relative z-10 lg:col-span-7 flex flex-col justify-between px-7 py-8 sm:px-14 sm:py-12">
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-10 right-8 text-[180px] font-light leading-none tracking-[-0.06em] text-obsidian-smoke/[0.026]"
        >
          {numeralWatermark}
        </span>

        {/* Top Brand Link */}
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <svg viewBox="0 0 36 36" className="size-8 shrink-0" aria-hidden="true">
              <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
              <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
              <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
            </svg>
            <div>
              <p className="text-sm font-medium tracking-[-0.02em] text-obsidian-smoke group-hover:text-obsidian-turquoise transition-colors">
                OBSIDIAN
              </p>
              <p className="text-xs text-obsidian-muted">Commerce Architecture</p>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline font-mono-tech text-xs text-obsidian-muted">
              {coordinate}
            </span>
            <AtmosphericModeSwitcher variant="compact" />
          </div>
        </div>

        {/* Central Editorial Statement */}
        <div className="my-12 lg:my-0 max-w-xl flex flex-col gap-5">
          <span className="inline-block h-[1.5px] w-8 bg-obsidian-turquoise" aria-hidden="true" />
          <h1 className="text-4xl sm:text-[50px] font-light leading-[1.08] tracking-[-0.035em] text-obsidian-smoke">
            {headlineTop}
            <span className="block font-editorial italic font-normal text-obsidian-amber mt-1">
              {headlineEditorial}
            </span>
          </h1>
          <p className="max-w-[44ch] text-sm sm:text-base leading-relaxed text-obsidian-secondary">
            {manifesto}
          </p>
        </div>

        {/* Bottom Architectural Capabilities Ledger (No Cards) */}
        <div className="hidden sm:flex flex-wrap items-center gap-8 border-t border-[var(--hairline-subtle)] pt-6 text-xs">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
              Aislamiento
            </p>
            <p className="mt-1 text-obsidian-smoke">Multi-tenant por store_id</p>
          </div>
          <div className="h-8 w-[1px] bg-obsidian-slate" aria-hidden="true" />
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
              Monedas Nativas
            </p>
            <p className="mt-1 text-obsidian-smoke">9 Divisas LATAM &amp; Global</p>
          </div>
          <div className="h-8 w-[1px] bg-obsidian-slate" aria-hidden="true" />
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
              Seguridad
            </p>
            <p className="mt-1 text-obsidian-smoke">scrypt + Sesiones SHA-256</p>
          </div>
        </div>
      </section>

      {/* Right 5-Column Full-Height Elevated Graphite Slab */}
      <main className="obsidian-elevated-slab relative z-10 lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[var(--frame-amber)] px-7 py-10 sm:px-12 sm:py-14">
        <div className="flex flex-col gap-2">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-amber">
            Acceso de Comerciante
          </span>
          <h2 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-obsidian-smoke">
            {formTitle}
          </h2>
          <p className="text-xs sm:text-sm text-obsidian-secondary">{formSubtitle}</p>
        </div>

        <div className="my-10 flex-1 flex flex-col justify-center">{children}</div>

        {footerLinks && (
          <div className="border-t border-[var(--hairline-subtle)] pt-6 text-xs text-obsidian-secondary">
            {footerLinks}
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Distinct Editorial Dispatch Folio layout (`1px` warm amber frame over deep obsidian)
 * used for `#020` Verify Email, `#021` Forgot Password, and `#022` Reset Password
 * so auxiliary identity flows have their own calm composition rather than duplicating Login.
 */
export function AuthDispatchFolio({
  coordinate,
  watermark,
  title,
  editorialSubtitle,
  children,
}: {
  coordinate: string;
  watermark: string;
  title: string;
  editorialSubtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col justify-between px-6 py-8 sm:px-14 sm:py-12 overflow-hidden">
      <span
        aria-hidden="true"
        className="pointer-events-none select-none fixed right-8 top-16 text-[200px] font-light leading-none tracking-[-0.06em] text-obsidian-smoke/[0.025]"
      >
        {watermark}
      </span>

      <header className="relative z-10 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-3">
          <svg viewBox="0 0 36 36" className="size-7 shrink-0" aria-hidden="true">
            <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
            <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
            <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
          </svg>
          <span className="text-sm font-medium tracking-[-0.02em] text-obsidian-smoke">
            OBSIDIAN
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline font-mono-tech text-xs text-obsidian-muted">
            {coordinate}
          </span>
          <AtmosphericModeSwitcher variant="compact" />
        </div>
      </header>

      <main className="relative z-10 mx-auto my-12 w-full max-w-3xl grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5 flex flex-col gap-3 pt-2">
          <span className="inline-block h-[1.5px] w-6 bg-obsidian-amber" aria-hidden="true" />
          <h1 className="text-3xl sm:text-4xl font-light leading-tight tracking-[-0.03em] text-obsidian-smoke">
            {title}
          </h1>
          <p className="font-editorial italic text-xl text-obsidian-amber">
            {editorialSubtitle}
          </p>
        </div>

        <div className="obsidian-elevated-slab md:col-span-7 border border-[var(--frame-amber)] p-7 sm:p-9">
          {children}
        </div>
      </main>

      <footer className="relative z-10 flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-5 text-xs text-obsidian-muted">
        <span>Protocolo de seguridad de un solo uso · SHA-256</span>
        <Link href="/auth/login" className="text-obsidian-turquoise hover:underline">
          Volver a iniciar sesión →
        </Link>
      </footer>
    </div>
  );
}
