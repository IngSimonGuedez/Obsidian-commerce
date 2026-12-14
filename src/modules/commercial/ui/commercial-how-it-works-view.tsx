"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Layers,
  Palette,
  Store,
} from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";

interface CommercialHowItWorksViewProps {
  viewer: CommercialViewerSession;
}

const LAUNCH_STAGES = [
  {
    step: "Etapa 1",
    duration: "2 minutos",
    title: "Crea tu cuenta y define país, moneda e identidad comercial",
    description:
      "En el asistente de onboarding eliges el nombre de tu empresa, tu identificador URL único, país de operación, moneda base ISO 4217 (USD, COP, CLP, MXN, PEN, ARS o BRL), tipo de catálogo (físico, digital o híbrido) y métodos iniciales de cobro.",
    deliverables: [
      "Tienda aprovisionada en aislamiento multi-tenant inmediato",
      "Configuración automática de decimales y huso horario local",
      "Hasta 2 tiendas gratuitas disponibles bajo una misma cuenta titular",
    ],
    icon: Store,
    image: "/demo-catalog/piece-05.png",
    imageAlt: "Garrafa Térmica Borosilicato",
  },
  {
    step: "Etapa 2",
    duration: "5 minutos",
    title: "Carga tus productos, fotografías de estudio y variantes",
    description:
      "Organiza tu árbol de categorías, sube hasta 8 imágenes reales por producto y genera automáticamente combinaciones de talla, acabado o formato con SKU, precio y umbral de alerta de inventario independiente.",
    deliverables: [
      "Asiento inicial automático en el libro Kardex de inventario",
      "Vista previa editorial en tiempo real mientras redactas la ficha",
      "Soporte nativo para archivos o enlaces privados en productos digitales",
    ],
    icon: Layers,
    image: "/demo-catalog/piece-06.png",
    imageAlt: "Chaqueta Técnica Atelier Sur",
  },
  {
    step: "Etapa 3",
    duration: "3 minutos",
    title: "Personaliza el diseño visual y verifica contraste WCAG",
    description:
      "Abre el editor dividido de tienda para elegir plantilla, ajustar colores de marca, redactar tus páginas de envío, devoluciones y privacidad, e inspeccionar la versión móvil antes de publicar a producción.",
    deliverables: [
      "Borrador seguro que no altera lo que ven tus compradores actuales",
      "Validación automática de legibilidad cromática WCAG AA",
      "Publicación en un clic tras verificar tu correo electrónico",
    ],
    icon: Palette,
    image: "/demo-catalog/piece-08.png",
    imageAlt: "Bandeja Bronce Bruñido",
  },
  {
    step: "Etapa 4",
    duration: "Operación continua",
    title: "Recibe pedidos, liquida pagos sin comisión SaaS y escala",
    description:
      "Activa Stripe, Mercado Pago o transferencia verificada. Cada compra descuenta stock de manera atómica, notifica a tu panel superior, emite comprobante imprimible y construye el directorio histórico de tus clientes.",
    deliverables: [
      "0.00% de comisión propia de OBSIDIAN sobre tus ingresos",
      "Seguimiento público de estado y guía logística para el comprador",
      "Escalamiento a Starter, Professional o Enterprise en cualquier momento",
    ],
    icon: CreditCard,
    image: "/demo-catalog/piece-10.png",
    imageAlt: "Auriculares de Referencia Studio R1",
  },
] as const;

export function CommercialHowItWorksView({
  viewer,
}: CommercialHowItWorksViewProps) {
  const ctaHref = viewer.isAuthenticated
    ? "/onboarding"
    : "/auth/register?plan=free&interval=monthly";

  return (
    <CommercialSiteShell activeNav="how-it-works" viewer={viewer}>
      {/* Dark Command Header */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-16">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-[30px] sm:text-[42px] font-bold leading-tight tracking-[-0.03em] text-white">
                Del registro al primer pedido cobrado en cuatro etapas claras
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
                Sin servidores que mantener, sin plugins frágiles de terceros y sin costos ocultos de puesta en marcha.
              </p>
            </div>

            <Link
              href={ctaHref}
              className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D] shrink-0 w-fit"
            >
              <span>
                {viewer.isAuthenticated
                  ? "Crear nueva tienda en onboarding"
                  : "Iniciar Etapa 1 gratis"}
              </span>
              <ArrowRight className="size-4 text-[#0787A4]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Chronological Split Stages */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20">
        <div className="-mt-8 flex flex-col gap-6">
          {LAUNCH_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <article
                key={stage.step}
                className="split-card-floating overflow-hidden"
              >
                <div className="grid grid-cols-1 items-center lg:grid-cols-12">
                  <div className="p-6 sm:p-8 lg:col-span-8 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[12px] font-bold text-[var(--accent-teal-text)]">
                        <Icon className="size-3.5" />
                        <span>{stage.step}</span>
                      </span>
                      <span className="font-mono-tech text-[12px] text-[var(--text-muted)]">
                        Tiempo estimado: {stage.duration}
                      </span>
                    </div>

                    <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                      {stage.title}
                    </h2>

                    <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                      {stage.description}
                    </p>

                    <ul className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-2 border-t border-[var(--border-color)]">
                      {stage.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-[12.5px] leading-snug text-[var(--text-primary)]"
                        >
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[var(--accent-teal)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--border-color)] bg-[var(--bg-subtle)] h-full flex items-center justify-center p-6">
                    <img
                      src={stage.image}
                      alt={stage.imageAlt}
                      className="aspect-square w-full max-w-[240px] rounded-2xl object-cover border border-[var(--border-color)]"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </CommercialSiteShell>
  );
}
