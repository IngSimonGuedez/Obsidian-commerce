"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Globe2,
  Layers,
  Lock,
  Package,
  Palette,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import { cn } from "@/shared/lib/cn";

interface CommercialFeaturesViewProps {
  viewer: CommercialViewerSession;
}

const PLATFORM_CAPABILITIES = [
  {
    id: "catalog-kardex",
    title: "Catálogo físico, digital y Kardex auditable",
    icon: Package,
    summary:
      "Modela piezas físicas con control de inventario o entregables digitales con acceso tras el pago, todo bajo un mismo motor.",
    capabilities: [
      "Hasta 3 ejes de opciones y 60 variantes cartesianas por producto con SKU y precio propio",
      "Galería híbrida de hasta 8 fotografías por pieza con ordenamiento editorial",
      "Libro Kardex inmutable que registra cada entrada, ajuste manual, reserva de compra y devolución",
      "Alertas automáticas de stock bajo en el centro de notificaciones del comerciante",
    ],
    routesCovered: "#031 · #032 · #033 · #034 · #036 · #037",
  },
  {
    id: "acid-checkout",
    title: "Checkout ACID anti-sobreventa y pedidos",
    icon: Receipt,
    summary:
      "Diseñado para lanzamientos de alta demanda donde 20 compradores intentan adquirir simultáneamente la última unidad disponible.",
    capabilities: [
      "Bloqueo pesimista en PostgreSQL que impide saldos negativos o ventas duplicadas",
      "Compra rápida como invitado o con cuenta de comprador aislada por comercio",
      "Omisión automática de dirección física cuando la bolsa es 100% digital",
      "Emisión de facturas y comprobantes imprimibles con bitácora cronológica de estados",
    ],
    routesCovered: "#039–#043 · #045–#047 · #100–#104 · #107–#108",
  },
  {
    id: "latam-payments",
    title: "Pagos LATAM / Global con 0% comisión propia",
    icon: CreditCard,
    summary:
      "Conecta las pasarelas líderes de Latinoamérica y mercados internacionales conservando el 100% de tu margen operativo.",
    capabilities: [
      "Soporte para Stripe, Mercado Pago y transferencia o pago móvil manual con verificación",
      "0.00% de comisión adicional cobrada por OBSIDIAN en cualquiera de los 4 planes",
      "Webhooks transaccionales con registro de idempotencia ante reintentos de red",
      "Configuración flexible de tarifas de envío estándar, express, retiro en local y umbral de envío gratis",
    ],
    routesCovered: "#064 · #065",
  },
  {
    id: "storefront-editor",
    title: "Editor visual de tienda y SEO técnico",
    icon: Palette,
    summary:
      "Construye una tienda pública atractiva sin tocar código y sin poner en riesgo la legibilidad ni el posicionamiento orgánico.",
    capabilities: [
      "3 plantillas arquitectónicas configurables con vista previa escritorio/móvil en vivo",
      "Auditor automático de contraste WCAG AA antes de publicar cambios cromáticos",
      "Separación estricta entre Borrador de trabajo y Versión publicada en vivo",
      "Generación automática de metadatos SEO, sitemap.xml y robots.txt por tienda",
    ],
    routesCovered: "#056–#060 · #062 · #076 · #094–#098 · #110 · #113–#115",
  },
  {
    id: "multi-currency",
    title: "Monedas ISO 4217 e impuestos regionales",
    icon: Globe2,
    summary:
      "Precisión contable absoluta para operar en pesos, soles, reales o dólares sin errores de coma flotante.",
    capabilities: [
      " Objeto de valor Money basado en enteros menores respetando 0 decimales (CLP) o 2 decimales (USD, COP, MXN, PEN, ARS, BRL)",
      "Motor tributario configurable por comercio: IVA/IGV incluido en precio o sumado en checkout",
      "Fechas persistidas en UTC y formateadas según el huso horario operativo de cada tienda",
    ],
    routesCovered: "#027 · #063 · #067",
  },
  {
    id: "security-billing",
    title: "Seguridad de sesiones y suscripciones flexibles",
    icon: Lock,
    summary:
      "Gobierno completo sobre accesos de cuenta, cuotas del plan contratado y métodos de pago tokenizados.",
    capabilities: [
      "Autenticación HttpOnly con revocación masiva de sesiones remotas protegida por confirmación explícita",
      "Planes en USD con 20% de ahorro anual y 14 días de prueba gratis sin tarjeta",
      "Bóveda PCI-segura que almacena únicamente marca, últimos 4 dígitos y token opaco",
      "Ventana de gracia de 7 días ante cobros recurrentes fallidos sin apagar la tienda pública",
    ],
    routesCovered: "#018–#022 · #026 · #085–#088 · #090–#092",
  },
] as const;

export function CommercialFeaturesView({
  viewer,
}: CommercialFeaturesViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    PLATFORM_CAPABILITIES[0].id,
  );

  const activeModule =
    PLATFORM_CAPABILITIES.find((m) => m.id === selectedId) ??
    PLATFORM_CAPABILITIES[0];

  return (
    <CommercialSiteShell activeNav="features" viewer={viewer}>
      {/* Dark Command Header */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-16">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-[30px] sm:text-[42px] font-bold leading-tight tracking-[-0.03em] text-white">
                Módulos diseñados para operar comercio real, no páginas decorativas
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
                Explora la arquitectura funcional completa de OBSIDIAN: desde el motor de inventario y checkout transaccional hasta la bóveda tokenizada de suscripciones.
              </p>
            </div>

            <Link
              href={
                viewer.isAuthenticated
                  ? "/stores"
                  : "/auth/register?plan=free&interval=monthly"
              }
              className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D] shrink-0 w-fit"
            >
              <span>
                {viewer.isAuthenticated
                  ? "Ir a mis tiendas"
                  : "Probar todos los módulos"}
              </span>
              <ArrowRight className="size-4 text-[#0787A4]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Sticky Module Index (4) + Detailed Specification Dossier (8) */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20">
        <div className="-mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Col 4: Module Selector Rail */}
          <aside className="split-card-floating lg:col-span-4 overflow-hidden h-fit">
            <div className="border-b border-[var(--border-color)] px-5 py-4">
              <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
                Pilares operativos ({PLATFORM_CAPABILITIES.length})
              </h2>
            </div>
            <div className="divide-y divide-[var(--border-color)]">
              {PLATFORM_CAPABILITIES.map((mod) => {
                const Icon = mod.icon;
                const isCurrent = mod.id === activeModule.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedId(mod.id)}
                    className={cn(
                      "flex w-full items-center gap-3 px-5 py-4 text-left transition-colors cursor-pointer",
                      isCurrent
                        ? "bg-[var(--accent-teal)] text-white font-semibold"
                        : "bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        isCurrent ? "text-white" : "text-[var(--accent-teal)]",
                      )}
                    />
                    <span className="text-[13.5px] leading-snug">
                      {mod.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Col 8: Active Capability Dossier + Complete Matrix */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <article className="split-card-floating p-6 sm:p-8 flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-color)] pb-5">
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                    {activeModule.title}
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                    {activeModule.summary}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono-tech text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  Rutas {activeModule.routesCovered}
                </span>
              </div>

              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeModule.capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--accent-teal)]" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* Full Architectural Overview Ledger */}
            <div className="split-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-[var(--accent-teal)]" />
                  <h3 className="text-[15.5px] font-bold text-[var(--text-primary)]">
                    Garantías transversales de ingeniería
                  </h3>
                </div>
                <ShieldCheck className="size-4 text-[var(--accent-teal)]" />
              </div>

              <div className="divide-y divide-[var(--border-color)] text-[13.5px]">
                <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Aislamiento Multi-Tenant
                  </span>
                  <span className="sm:col-span-2 text-[var(--text-secondary)]">
                    Ninguna tienda puede consultar productos, clientes, pedidos ni métodos de pago de otro comercio en la base de datos.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Trazabilidad de Auditoría
                  </span>
                  <span className="sm:col-span-2 text-[var(--text-secondary)]">
                    Cambios de configuración fiscal, estados de pedidos, sesiones revocadas y movimientos de plan quedan registrados en bitácora inmutable.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Experiencia Responsive y Accesible
                  </span>
                  <span className="sm:col-span-2 text-[var(--text-secondary)]">
                    Operable en escritorio, tablet y teléfono móvil con soporte completo de teclado y respeto automático a prefers-reduced-motion.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
