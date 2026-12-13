"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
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
 * Split Enterprise 7/5 Auth Stage for `/auth/login` (`#018`) and `/auth/register` (`#019`):
 * - Left 7 cols: `#161A1C` Dark Carbon brand showcase panel with architecture manifesto
 * - Right 5 cols: `#FFFFFF` clean workspace form panel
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
    <div className="relative min-h-screen grid grid-cols-1 lg:grid-cols-12 overflow-hidden bg-[var(--bg-main)]">
      {/* Left 7-Column Dark Carbon Brand Panel (#161A1C) */}
      <section className="relative z-10 lg:col-span-7 flex flex-col justify-between bg-[var(--bg-header)] text-white px-7 py-8 sm:px-14 sm:py-12">
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-8 right-8 text-[170px] font-bold leading-none tracking-[-0.06em] text-white/[0.03]"
        >
          {numeralWatermark}
        </span>

        {/* Top Brand Link */}
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#161A1C] shadow-xs">
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <div>
              <p
                className="text-[16px] font-bold tracking-[-0.03em] text-white"
                translate="no"
              >
                OBSIDIAN
              </p>
              <p className="text-[11px] text-[#858E91]">Ecommerce SaaS Platform</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono-tech text-[11px] text-[#858E91]">
              {coordinate}
            </span>
            <AtmosphericModeSwitcher variant="compact" tone="dark-header" />
          </div>
        </div>

        {/* Central Editorial Statement */}
        <div className="my-12 lg:my-0 max-w-xl flex flex-col gap-5">
          <span
            className="inline-block h-[2.5px] w-10 rounded-full bg-[#0787A4]"
            aria-hidden="true"
          />
          <h1 className="text-[36px] sm:text-[48px] font-bold leading-[1.08] tracking-[-0.035em] text-white">
            {headlineTop}
            <span className="block text-[#5BD2EC] mt-1">
              {headlineEditorial}
            </span>
          </h1>
          <p className="max-w-[46ch] text-[14px] sm:text-[15px] leading-relaxed text-[#98A2A6]">
            {manifesto}
          </p>
        </div>

        {/* Bottom Architectural Capabilities Strip */}
        <div className="hidden sm:flex flex-wrap items-center gap-8 border-t border-[var(--border-dark)] pt-6 text-xs">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Aislamiento
            </p>
            <p className="mt-1 font-medium text-white">Multi-tenant por store_id</p>
          </div>
          <div className="h-8 w-px bg-[var(--border-dark)]" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Monedas Nativas
            </p>
            <p className="mt-1 font-medium text-white">9 Divisas LATAM &amp; Global</p>
          </div>
          <div className="h-8 w-px bg-[var(--border-dark)]" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Seguridad
            </p>
            <p className="mt-1 font-medium text-white">scrypt + Sesiones SHA-256</p>
          </div>
        </div>
      </section>

      {/* Right 5-Column Clean White Form Panel */}
      <main className="relative z-10 lg:col-span-5 flex flex-col justify-between bg-[var(--bg-main)] text-[var(--text-primary)] border-t lg:border-t-0 lg:border-l border-[var(--border-color)] px-7 py-10 sm:px-12 sm:py-14">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--accent-teal-text)]">
            Acceso de Comerciante
          </span>
          <h2 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            {formTitle}
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)]">{formSubtitle}</p>
        </div>

        <div className="my-10 flex-1 flex flex-col justify-center">{children}</div>

        {footerLinks && (
          <div className="border-t border-[var(--border-color)] pt-6 text-[13px] text-[var(--text-secondary)]">
            {footerLinks}
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Split Enterprise Dispatch Layout for `#020` Verify Email, `#021` Forgot Password,
 * and `#022` Reset Password.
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
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Dark Carbon Top Navbar */}
      <header className="h-[76px] bg-[var(--bg-header)] text-white border-b border-[var(--border-dark)]">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between px-6 sm:px-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#161A1C]">
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <span
              className="text-[16px] font-bold tracking-[-0.03em] text-white"
              translate="no"
            >
              OBSIDIAN
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono-tech text-[11px] text-[#858E91]">
              {coordinate} · #{watermark}
            </span>
            <AtmosphericModeSwitcher variant="compact" tone="dark-header" />
          </div>
        </div>
      </header>

      {/* Dark Hero Band */}
      <section className="bg-[var(--bg-header)] text-white px-6 sm:px-10 pt-8 pb-20">
        <div className="mx-auto w-full max-w-[900px] flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
            Seguridad de Cuenta
          </span>
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="text-[14px] text-[#98A2A6]">{editorialSubtitle}</p>
        </div>
      </section>

      {/* Overlapping White Card */}
      <main className="flex-1 px-6 sm:px-10 pb-14">
        <div className="mx-auto -mt-12 w-full max-w-[900px]">
          <div className="split-card p-7 sm:p-9">{children}</div>
        </div>
      </main>

      <footer className="border-t border-[var(--border-color)] px-6 sm:px-10 py-5 text-[12px] text-[var(--text-secondary)]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4">
          <span>Protocolo de seguridad de un solo uso · SHA-256</span>
          <Link
            href="/auth/login"
            className="font-semibold text-[var(--accent-teal-text)] hover:underline"
          >
            Volver a iniciar sesión →
          </Link>
        </div>
      </footer>
    </div>
  );
}
