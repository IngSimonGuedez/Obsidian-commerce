"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Globe2,
  Layers,
  Lock,
  ShieldCheck,
  Store,
} from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import { Money } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";

interface CommercialHomeViewProps {
  viewer: CommercialViewerSession;
}

type SampleCurrency = "USD" | "COP" | "CLP" | "MXN" | "PEN";

const CURRENCY_SPECIMENS: Record<
  SampleCurrency,
  {
    country: string;
    lampMinor: number;
    chairMinor: number;
    gateway: string;
  }
> = {
  USD: {
    country: "Global / Internacional",
    lampMinor: 34000,
    chairMinor: 69000,
    gateway: "Stripe Directo",
  },
  COP: {
    country: "Colombia",
    lampMinor: 138000000,
    chairMinor: 279000000,
    gateway: "Mercado Pago / PSE",
  },
  CLP: {
    country: "Chile (0 decimales ISO)",
    lampMinor: 318000,
    chairMinor: 645000,
    gateway: "Mercado Pago Chile",
  },
  MXN: {
    country: "México",
    lampMinor: 685000,
    chairMinor: 1390000,
    gateway: "Stripe / Mercado Pago MX",
  },
  PEN: {
    country: "Perú",
    lampMinor: 128000,
    chairMinor: 259000,
    gateway: "Mercado Pago Perú",
  },
};

const CONNECTED_ENVIRONMENTS = [
  {
    id: "merchant",
    label: "Panel del Comerciante",
    route: "/stores/{tienda}/dashboard",
    headline: "10 módulos operativos en una interfaz Split Enterprise sin ruido",
    description:
      "Administra catálogo físico y digital, matriz cartesiana de hasta 60 variantes por pieza, Kardex auditable, pedidos, comprobantes imprimibles, impuestos y suscripción desde un solo centro operativo.",
    specs: [
      "Aislamiento estricto por store_id en cada consulta SQL",
      "Atajo contextual Ctrl + K en 0ms y 3 atmósferas visuales (Split, Oscuro, Protector de Vista)",
      "Control de inventario con bloqueo transaccional anti-sobreventa",
    ],
    image: "/demo-catalog/piece-01.png",
    imageCaption: "Lámpara Arquitectónica Akari — Catálogo real con Kardex activo",
  },
  {
    id: "storefront",
    label: "Tienda Pública del Comprador",
    route: "{tienda}.obsidian.app · /s/{tienda}",
    headline: "Cada comercio recibe un escaparate independiente de grado editorial",
    description:
      "Tus clientes navegan, filtran categorías, arman su bolsa aislada por tienda, compran como invitados o crean su propia cuenta de comprador con seguimiento de pedido en vivo.",
    specs: [
      "3 plantillas curadas con auditor automático de contraste WCAG AA",
      "Flujo Borrador -> Publicar sin afectar a compradores mientras editas",
      "Sitemap XML y robots.txt dinámicos por comercio",
    ],
    image: "/demo-catalog/piece-09.png",
    imageCaption: "Silla Cantilever Mineral — Ficha pública multi-variante",
  },
  {
    id: "payments",
    label: "Checkout y Liquidez LATAM / Global",
    route: "/s/{tienda}/checkout",
    headline: "Cobra en moneda local o USD con 0.00% de comisión propia del SaaS",
    description:
      "Integra Stripe, Mercado Pago o transferencia bancaria verificada. El 100% de tu margen comercial permanece en tu negocio; solo pagas la tarifa directa de tu procesador.",
    specs: [
      "Aritmética monetaria exacta en unidades menores enteras ISO 4217",
      "Soporte nativo para entregas digitales sin exigir dirección física",
      "Webhooks idempotentes protegidos contra duplicidad de cobros",
    ],
    image: "/demo-catalog/piece-14.png",
    imageCaption: "Vaciabolsillos Ónix Pulido — Liquidación exacta sin recargo SaaS",
  },
  {
    id: "governance",
    label: "Suscripciones y Escala Multi-Tienda",
    route: "/stores · /stores/{tienda}/billing",
    headline: "Empieza gratis hasta con 2 tiendas y escala sin perder datos",
    description:
      "Pasa de Free (US$ 0) a Starter, Professional o Enterprise cuando tu operación lo pida, con 14 días de prueba sin tarjeta y ventana de gracia de 7 días ante fallos bancarios.",
    specs: [
      "Política de downgrade no destructiva: jamás borramos tus productos",
      "Bóveda de pagos tokenizada PCI-segura sin almacenar PAN ni CVV",
      "Recibos fiscales SaaS numerados listos para impresión o PDF",
    ],
    image: "/demo-catalog/piece-12.png",
    imageCaption: "Reloj de Escritorio Crono — Operación multi-tienda unificada",
  },
] as const;

export function CommercialHomeView({ viewer }: CommercialHomeViewProps) {
  const [currency, setCurrency] = useState<SampleCurrency>("USD");
  const [activeEnvId, setActiveEnvId] = useState<string>("merchant");

  const specimen = CURRENCY_SPECIMENS[currency];
  const lampFormatted = Money.fromMinor(specimen.lampMinor, currency).format(
    "es-419",
  );
  const chairFormatted = Money.fromMinor(specimen.chairMinor, currency).format(
    "es-419",
  );
  const totalFormatted = Money.fromMinor(
    specimen.lampMinor + specimen.chairMinor,
    currency,
  ).format("es-419");

  const activeEnv =
    CONNECTED_ENVIRONMENTS.find((e) => e.id === activeEnvId) ??
    CONNECTED_ENVIRONMENTS[0];

  const primaryCtaHref = viewer.isAuthenticated
    ? viewer.primaryStoreSlug
      ? `/stores/${viewer.primaryStoreSlug}/dashboard`
      : "/stores"
    : "/auth/register?plan=free&interval=monthly";

  return (
    <CommercialSiteShell activeNav="home" viewer={viewer}>
      {/* SECTION 1: Asymmetric Dark Command Hero Band */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-20 lg:pt-14 lg:pb-24">
        <div className="motion-hero-lead mx-auto grid w-full max-w-[1320px] grid-cols-1 items-start gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Left 7 Cols: Architectural Proposition */}
          <div className="lg:col-span-7 flex flex-col gap-6 pt-2">
            <h1 className="text-[34px] sm:text-[46px] lg:text-[52px] font-bold leading-[1.08] tracking-[-0.035em] text-white">
              Construye y opera tu propio negocio digital sin entregar comisión por cada venta.
            </h1>

            <p className="max-w-2xl text-[15px] sm:text-[16.5px] leading-relaxed text-[var(--text-header-muted)]">
              OBSIDIAN reúne escaparate editorial independiente, catálogo físico y digital con Kardex, cobros para Latinoamérica y el mundo, y aislamiento multi-tenant real en una sola arquitectura empresarial.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={primaryCtaHref}
                className="obsidian-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-[13.5px] font-semibold text-[#171B1D] hover:bg-[#F1F4F5]"
              >
                <span>
                  {viewer.isAuthenticated
                    ? "Entrar a mi panel comercial"
                    : "Crear mi tienda gratis"}
                </span>
                <ArrowRight className="size-4 text-[#0787A4]" />
              </Link>

              <Link
                href="/pricing"
                className="obsidian-pressable inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-5 text-[13.5px] font-semibold text-white hover:border-white/30"
              >
                <span>
                  {viewer.isAuthenticated
                    ? "Revisar planes SaaS"
                    : "Ver planes desde US$ 0"}
                </span>
              </Link>
            </div>

            {/* Factual Commitments Ledger (No decorative icons clutter) */}
            <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--border-dark)] pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-[12px] text-[var(--text-header-muted)]">
                  Comisión propia SaaS
                </dt>
                <dd className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-white tabular-nums">
                  0.00%
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--text-header-muted)]">
                  Prueba en planes pagos
                </dt>
                <dd className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-white tabular-nums">
                  14 días sin tarjeta
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--text-header-muted)]">
                  Divisas ISO 4217 nativas
                </dt>
                <dd className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-white tabular-nums">
                  7 monedas
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 5 Cols: Interactive Multi-Currency Storefront & Margin Specimen */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-dark)] pb-4">
                <div className="flex items-center gap-2">
                  <Globe2 className="size-4 text-[#7FE0F5]" />
                  <span className="text-[12.5px] font-semibold text-white">
                    Simulador multimoneda en vivo
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Moneda de demostración"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header)] p-1"
                >
                  {(["USD", "COP", "CLP", "MXN", "PEN"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      role="radio"
                      aria-checked={currency === code}
                      onClick={() => setCurrency(code)}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold cursor-pointer transition-colors",
                        currency === code
                          ? "bg-white text-[#171B1D]"
                          : "text-[var(--text-header-muted)] hover:text-white",
                      )}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-dark)] bg-[var(--bg-header)] p-3">
                  <img
                    src="/demo-catalog/piece-01.png"
                    alt="Lámpara Arquitectónica Akari"
                    className="size-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-white">
                      Lámpara Arquitectónica Akari 04
                    </p>
                    <p className="text-[11.5px] text-[var(--text-header-muted)]">
                      Stock reservado con bloqueo ACID · 1 unidad
                    </p>
                  </div>
                  <span className="font-mono-tech text-[13px] font-bold text-white tabular-nums shrink-0">
                    {lampFormatted}
                  </span>
                </div>

                <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-dark)] bg-[var(--bg-header)] p-3">
                  <img
                    src="/demo-catalog/piece-04.png"
                    alt="Mesa Auxiliar Basalto"
                    className="size-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-white">
                      Mesa Auxiliar Basalto Monolítica
                    </p>
                    <p className="text-[11.5px] text-[var(--text-header-muted)]">
                      {specimen.country} · {specimen.gateway}
                    </p>
                  </div>
                  <span className="font-mono-tech text-[13px] font-bold text-white tabular-nums shrink-0">
                    {chairFormatted}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-dark)] pt-4 flex flex-col gap-2 text-[12.5px]">
                <div className="flex items-center justify-between text-[var(--text-header-muted)]">
                  <span>Recargo propio OBSIDIAN SaaS</span>
                  <span className="font-mono-tech font-semibold text-[#5CE0A8] tabular-nums">
                    0.00%
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-white">
                    Liquidación bruta del pedido
                  </span>
                  <span
                    data-testid="home-specimen-total"
                    className="text-[20px] font-bold tracking-[-0.02em] text-white tabular-nums"
                  >
                    {totalFormatted}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Overlapping Architectural Seam Slab + 4 Connected Environments */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-16">
        <div className="motion-overlap-slab -mt-10 split-card-floating overflow-hidden">
          {/* Top Environment Selector Bar */}
          <div
            role="tablist"
            aria-label="Entornos conectados de la plataforma"
            className="grid grid-cols-1 divide-y divide-[var(--border-color)] border-b border-[var(--border-color)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0"
          >
            {CONNECTED_ENVIRONMENTS.map((env) => {
              const isSelected = env.id === activeEnv.id;
              return (
                <button
                  key={env.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveEnvId(env.id)}
                  className={cn(
                    "flex flex-col items-start gap-1 px-5 py-4 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "bg-[var(--accent-teal-soft)]/55 text-[var(--text-primary)]"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <span className="text-[13.5px] font-bold text-[var(--text-primary)]">
                    {env.label}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {env.route}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Environment Cross-Section */}
          <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <h2 className="text-[22px] sm:text-[26px] font-bold leading-snug tracking-[-0.025em] text-[var(--text-primary)]">
                {activeEnv.headline}
              </h2>
              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                {activeEnv.description}
              </p>

              <ul className="mt-1 flex flex-col gap-2.5 text-[13px] text-[var(--text-primary)]">
                {activeEnv.specs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--accent-teal)]" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Link
                  href="/features"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent-teal-text)] hover:underline"
                >
                  <span>Inspeccionar los 10 módulos del sistema</span>
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
                <img
                  src={activeEnv.image}
                  alt={activeEnv.imageCaption}
                  className="aspect-[16/11] w-full object-cover"
                />
                <figcaption className="border-t border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-[12px] text-[var(--text-secondary)]">
                  {activeEnv.imageCaption}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Editorial Storefront Gallery (Real Studio Photography, Asymmetric Layout) */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              Tiendas con identidad propia, nunca clones de plantilla
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
              Cada comerciante personaliza tipografía, paleta verificada por contraste WCAG AA, páginas informativas y bloques editoriales con vista previa antes de publicar.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent-teal-text)] hover:underline shrink-0"
          >
            <span>Ver proceso de creación</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Featured Large Atelier Card (7 Cols) */}
          <article className="split-card lg:col-span-7 overflow-hidden flex flex-col justify-between">
            <div className="grid grid-cols-2 gap-px bg-[var(--border-color)]">
              <img
                src="/demo-catalog/piece-02.png"
                alt="Altavoz Monolito K09"
                className="aspect-square w-full object-cover bg-[var(--bg-subtle)]"
              />
              <img
                src="/demo-catalog/piece-07.png"
                alt="Lámpara Colgante Meridiano"
                className="aspect-square w-full object-cover bg-[var(--bg-subtle)]"
              />
            </div>
            <div className="p-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[17px] font-bold text-[var(--text-primary)]">
                  Dirección Obsidian Monolith & Atelier Editorial
                </h3>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Diseñadas para objetos de autor, moda, electrónica de precisión, libros y descargas digitales.
                </p>
              </div>
              <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11.5px] font-semibold text-[var(--accent-teal-text)] shrink-0 w-fit">
                Incluidas desde Free
              </span>
            </div>
          </article>

          {/* Architectural Specs Ledger (5 Cols — Zero nested cards) */}
          <div className="split-card lg:col-span-5 divide-y divide-[var(--border-color)] flex flex-col justify-between">
            <div className="p-6 flex items-start gap-3.5">
              <Store className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Subdominio instantáneo y carrito aislado
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Tu tienda se publica de inmediato en su propio espacio lógico sin compartir sesiones ni mezclar carritos con otros comercios.
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-3.5">
              <Lock className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Seguridad criptográfica de grado bancario
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Derivación scrypt, sesiones HttpOnly revocables a distancia y bóveda tokenizada sin exposición de tarjetas.
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-3.5">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Escalamiento comercial transparente en USD
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Comienza con hasta 25 piezas sin costo fijo y crece hasta catálogo ilimitado con 20% de ahorro anual.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Transparent Economics & Final Conversion Band */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pt-8 pb-20">
        <div className="split-card overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-[var(--border-color)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="p-7 sm:p-9 lg:col-span-7 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                  La diferencia matemática de operar con 0% de comisión SaaS
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  En una tienda que factura US$ 10,000 mensuales, las plataformas que retienen un 2% adicional por usar pasarelas externas drenan US$ 2,400 al año de tu flujo de caja. En OBSIDIAN ese recargo es exactamente cero en todos los planes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={primaryCtaHref}
                  className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] hover:brightness-110"
                >
                  <span>
                    {viewer.isAuthenticated
                      ? "Abrir mi panel ahora"
                      : "Abrir mi primera tienda gratis"}
                  </span>
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/contact"
                  className="obsidian-pressable inline-flex min-h-10 items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-5 text-[13px] font-semibold text-[var(--text-primary)]"
                >
                  Hablar con ventas
                </Link>
              </div>
            </div>

            <div className="p-7 sm:p-9 lg:col-span-5 bg-[var(--bg-subtle)]/60 flex flex-col justify-center gap-4">
              <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-3">
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Ventas anuales de referencia
                </span>
                <span className="font-mono-tech text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
                  US$ 120,000.00
                </span>
              </div>
              <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-3">
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Recargo adicional en otros SaaS (2%)
                </span>
                <span className="font-mono-tech text-[15px] font-semibold text-[var(--accent-coral-text)] tabular-nums">
                  - US$ 2,400.00
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[13.5px] font-bold text-[var(--text-primary)]">
                  Recargo propio en OBSIDIAN
                </span>
                <span className="font-mono-tech text-[22px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  US$ 0.00
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
