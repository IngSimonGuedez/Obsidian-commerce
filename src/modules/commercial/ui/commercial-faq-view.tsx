"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import { cn } from "@/shared/lib/cn";

interface CommercialFaqViewProps {
  viewer: CommercialViewerSession;
}

type FaqCategory = "ALL" | "BILLING" | "PAYMENTS" | "CATALOG" | "SECURITY";

const FAQ_ITEMS: ReadonlyArray<{
  id: string;
  category: Exclude<FaqCategory, "ALL">;
  question: string;
  answer: string;
}> = [
  {
    id: "zero-commission",
    category: "PAYMENTS",
    question: "¿Realmente OBSIDIAN cobra 0% de comisión por cada venta?",
    answer:
      "Sí. En los cuatro planes comerciales —incluido Free— OBSIDIAN cobra exactamente 0.00% de comisión propia sobre tus pedidos. Solo pagas la tarifa estándar directa de la pasarela que conectes (Stripe, Mercado Pago) o cero en transferencias bancarias manuales.",
  },
  {
    id: "free-trial-14d",
    category: "BILLING",
    question: "¿Necesito ingresar una tarjeta para probar los planes pagos?",
    answer:
      "No. Puedes activar 14 días de prueba gratuita en Starter, Professional o Enterprise sin ingresar tarjeta de crédito. Además, el plan Free (US$ 0.00) no tiene fecha de caducidad y permite operar hasta 2 tiendas con 25 piezas por tienda.",
  },
  {
    id: "downgrade-safety",
    category: "BILLING",
    question: "¿Qué ocurre con mis productos si bajo de un plan pago a Free?",
    answer:
      "Aplicamos preservación no destructiva: jamás borramos productos, imágenes ni pedidos históricos. Si tu catálogo supera el cupo de 25 piezas del plan Free, tus piezas existentes siguen intactas y únicamente se pausa el alta de nuevos productos hasta archivar excedentes o volver a subir de nivel.",
  },
  {
    id: "past-due-grace",
    category: "BILLING",
    question: "¿Se apaga mi tienda pública si falla la renovación de mi tarjeta?",
    answer:
      "No de forma abrupta. Si un cobro recurrente es rechazado por el banco, tu suscripción entra en estado de pago pendiente con una ventana de gracia operativa de 7 días corridos. Durante ese período tu tienda sigue vendiendo con normalidad mientras actualizas tu tarjeta o regularizas la factura.",
  },
  {
    id: "latam-currencies",
    category: "PAYMENTS",
    question: "¿Puedo vender en moneda local de mi país aunque el SaaS se cotice en USD?",
    answer:
      "Totalmente. Los planes del SaaS están expresados en USD para transparencia internacional, pero cada tienda creada puede vender en su propia moneda ISO 4217 nativa (COP, CLP sin decimales, MXN, PEN, ARS, BRL o USD) con cálculo entero exacto.",
  },
  {
    id: "digital-and-physical",
    category: "CATALOG",
    question: "¿Puedo vender productos físicos y archivos digitales en la misma tienda?",
    answer:
      "Sí. Cada pieza puede declararse como física (con seguimiento de stock en Kardex y cálculo de envío) o digital (con enlace/archivo privado tras confirmar pago y omisión automática de dirección física cuando el carrito es 100% digital).",
  },
  {
    id: "overselling-protection",
    category: "CATALOG",
    question: "¿Cómo evita la plataforma vender dos veces la última unidad en stock?",
    answer:
      "El motor de checkout ejecuta la reserva de inventario dentro de una transacción ACID con bloqueo de fila en PostgreSQL. Si múltiples compradores intentan pagar simultáneamente el último ejemplar, solo el primero concreta la reserva y el resto recibe aviso limpio sin cobro duplicado.",
  },
  {
    id: "multi-tenant-isolation",
    category: "SECURITY",
    question: "¿Cómo se aíslan los datos y sesiones entre diferentes comercios?",
    answer:
      "Todas las tablas operativas exigen aislamiento estricto por store_id, los carritos de compra están particionados por comercio y las sesiones tanto de comerciantes como de compradores utilizan cookies HttpOnly independientes.",
  },
];

const CATEGORIES: ReadonlyArray<{ id: FaqCategory; label: string }> = [
  { id: "ALL", label: "Todas" },
  { id: "BILLING", label: "Planes y facturación USD" },
  { id: "PAYMENTS", label: "Pagos y 0% comisión" },
  { id: "CATALOG", label: "Catálogo e inventario" },
  { id: "SECURITY", label: "Seguridad y aislamiento" },
];

export function CommercialFaqView({ viewer }: CommercialFaqViewProps) {
  const [category, setCategory] = useState<FaqCategory>("ALL");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0]!.id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (category !== "ALL" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <CommercialSiteShell activeNav="faq" viewer={viewer}>
      {/* Dark Command Header */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-16">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[30px] sm:text-[42px] font-bold leading-tight tracking-[-0.03em] text-white">
                Preguntas frecuentes comerciales y operativas
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
                Respuestas directas sobre comisiones, monedas locales, prueba de 14 días sin tarjeta y resguardo de catálogo.
              </p>
            </div>

            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--text-header-muted)]" />
              <input
                type="search"
                aria-label="Filtrar preguntas frecuentes"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por comisión, trial, moneda..."
                className="h-11 w-full rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] pl-10 pr-4 text-[13px] text-white placeholder:text-[var(--text-header-muted)] focus:border-[#7FE0F5] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main FAQ Ledger */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20">
        <div className="-mt-8 flex flex-col gap-6">
          {/* Overlapping Category Filter Bar */}
          <div className="split-card-floating px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12.5px] cursor-pointer transition-colors",
                    category === cat.id
                      ? "bg-[var(--accent-teal)] text-white font-semibold"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium",
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
              {filtered.length} respuestas
            </span>
          </div>

          {/* Accordion List */}
          <div className="split-card divide-y divide-[var(--border-color)] overflow-hidden">
            {filtered.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                  No encontramos preguntas con ese término
                </p>
                <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                  Prueba otro término o escríbenos directamente en la página de contacto.
                </p>
              </div>
            ) : (
              filtered.map((item) => {
                const isOpen = openId === item.id;
                return (
                  <div key={item.id} className="px-6 py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenId(isOpen ? "" : item.id)}
                      className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-[15.5px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200",
                          isOpen && "rotate-180 text-[var(--accent-teal)]",
                        )}
                      />
                    </button>

                    <div
                      className="sidebar-subnav-collapse"
                      data-expanded={isOpen ? "true" : "false"}
                    >
                      <div className="sidebar-subnav-inner">
                        <p className="pt-3 max-w-[72ch] text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Contact Prompt */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                ¿Tienes un caso fiscal, logístico o multi-tienda específico?
              </p>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                Envíanos tu consulta y recibirás respuesta con número de seguimiento.
              </p>
            </div>
            <Link
              href="/contact"
              className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12.5px] font-semibold text-[var(--btn-teal-text)] w-fit"
            >
              <span>Contactar al equipo</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
