"use client";

import React, { useState } from "react";
import { ArrowRight, PanelRightOpen, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { ArchitecturalDrawer } from "@/shared/ui/architectural-drawer";
import { Button } from "@/shared/ui/button";
import { EditorialStepper, type EditorialStep } from "@/shared/ui/editorial-stepper";
import { EditorialEmptyState, MonolithSkeleton } from "@/shared/ui/empty-and-loading";
import { PlanArchitectureMatrix } from "@/shared/ui/plan-architecture-matrix";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { StatusBadge } from "@/shared/ui/status-badge";
import { VariantMatrixEditor } from "@/shared/ui/variant-matrix-editor";

const ONBOARDING_STEPS: EditorialStep[] = [
  {
    id: "brand",
    code: "01",
    label: "Identidad de Tienda",
    editorialHint: "Nombre, slug y tono de marca",
  },
  {
    id: "region",
    code: "02",
    label: "Mercado y Moneda",
    editorialHint: "LATAM primero · impuestos e ISO 4217",
  },
  {
    id: "payments",
    code: "03",
    label: "Pasarelas y Envíos",
    editorialHint: "Mercado Pago, Stripe y tarifas",
  },
  {
    id: "launch",
    code: "04",
    label: "Publicación",
    editorialHint: "Escaparate listo para vender",
  },
];

const STEP_COPY: Record<number, { heading: string; detail: string }> = {
  0: {
    heading: "Configura el núcleo comercial sin rellenar formularios interminables.",
    detail:
      "Cada comercio recibe su propio espacio multi-tenant aislado y su subdominio operativo desde el minuto uno.",
  },
  1: {
    heading: "Localización real para Latinoamérica y expansión internacional.",
    detail:
      "Configura IVA/IGV/ITBMS, moneda base en enteros de precisión exacta y zona horaria en UTC.",
  },
  2: {
    heading: "Adaptadores desacoplados para cobrar desde el primer día.",
    detail:
      "Conecta Stripe, Mercado Pago o transferencias verificables sin quedar atado a un solo proveedor.",
  },
  3: {
    heading: "Verificación final y apertura del escaparate público.",
    detail:
      "Revisa tu catálogo inicial, activa el sitemap automático y lanza tu tienda con un solo gesto.",
  },
};

/**
 * Scene `.05` — Interactive Workshop showcasing the 6 original, studio-crafted
 * OBSIDIAN UI components designed without generic AI SaaS templates.
 */
export function OriginalComponentsWorkshop() {
  const [stepIdx, setStepIdx] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  const activeCopy = STEP_COPY[stepIdx] ?? STEP_COPY[0];

  return (
    <div className="relative flex flex-col gap-16 pt-2">
      {/* Monumental Embossed Relief Coordinate */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-6 right-2 text-[150px] font-light leading-none tracking-[-0.06em] text-obsidian-smoke/[0.028]"
      >
        05
      </span>

      {/* Masthead directly on canvas (No Card) */}
      <header className="relative z-10 flex flex-wrap items-end justify-between gap-8 border-b border-[var(--hairline-subtle)] pb-8">
        <div className="flex flex-col gap-2 max-w-xl">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-obsidian-muted">
            .05 / Biblioteca de Componentes de Autor
          </span>
          <h1 className="text-3xl sm:text-[42px] font-light leading-[1.1] tracking-[-0.03em] text-obsidian-smoke">
            Piezas operativas{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              sin molde genérico
            </span>
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-obsidian-secondary">
            Seis componentes críticos del Ecommerce SaaS reinterpretados desde cero bajo dirección OBSIDIAN y auditados con Impeccable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="turquoise" onClick={() => setDrawerOpen(true)}>
            <PanelRightOpen className="size-4" aria-hidden="true" />
            <span>Abrir Drawer Lateral</span>
          </Button>
          <Button variant="amber-line" onClick={() => setConfirmOpen(true)}>
            <ShieldAlert className="size-4" aria-hidden="true" />
            <span>Probar Decisión Crítica</span>
          </Button>
        </div>
      </header>

      {/* 01. Editorial Coordinate Stepper (Onboarding / Checkout) */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs text-obsidian-turquoise">01</span>
            <h2 className="mt-1 text-xl font-light text-obsidian-smoke">
              EditorialStepper — Progreso de Onboarding y Checkout
            </h2>
          </div>
          <span className="text-xs text-obsidian-muted">
            Hilo mineral continuo · cero círculos numerados genéricos
          </span>
        </div>

        <EditorialStepper
          steps={ONBOARDING_STEPS}
          activeIndex={stepIdx}
          onStepChange={setStepIdx}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border border-[var(--hairline-subtle)] bg-obsidian-surface/65 p-6">
          <div className="lg:col-span-8 flex flex-col gap-1.5">
            <p className="text-base font-normal text-obsidian-smoke">
              {activeCopy.heading}
            </p>
            <p className="text-sm text-obsidian-secondary">{activeCopy.detail}</p>
          </div>
          <div className="lg:col-span-4 flex items-center lg:justify-end gap-3">
            <Button
              variant="architectural"
              size="sm"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            >
              Anterior
            </Button>
            <Button
              variant="turquoise"
              size="sm"
              onClick={() => {
                if (stepIdx < ONBOARDING_STEPS.length - 1) {
                  setStepIdx((i) => i + 1);
                } else {
                  toast.success("Flujo de onboarding completado en simulador");
                }
              }}
            >
              <span>{stepIdx === ONBOARDING_STEPS.length - 1 ? "Finalizar" : "Siguiente"}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      {/* 02. Variant Matrix Editor (Catalog #036 / Inventory #037) */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs text-obsidian-turquoise">02</span>
            <h2 className="mt-1 text-xl font-light text-obsidian-smoke">
              VariantMatrixEditor — Variantes, Materiales y Stock de Precisión
            </h2>
          </div>
          <span className="text-xs text-obsidian-muted">
            Muestras minerales + controles de stock de 44px con alerta discreta ≤ 5 u.
          </span>
        </div>

        <div className="obsidian-elevated-slab border border-obsidian-blue-gray/70 p-6 sm:p-8">
          <VariantMatrixEditor />
        </div>
      </section>

      {/* 03. Asymmetrical Plan Architecture Matrix (#005 / #086) */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs text-obsidian-turquoise">03</span>
            <h2 className="mt-1 text-xl font-light text-obsidian-smoke">
              PlanArchitectureMatrix — Planes SaaS sin Plantilla de Tarjetas
            </h2>
          </div>
          <span className="text-xs text-obsidian-muted">
            Columnas abiertas con filetes 1px; solo el plan recomendado se eleva en marco bronce
          </span>
        </div>

        <PlanArchitectureMatrix />
      </section>

      {/* 04. Editorial Empty State & Directional Sheen Skeleton */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs text-obsidian-turquoise">04</span>
            <h2 className="mt-1 text-xl font-light text-obsidian-smoke">
              EditorialEmptyState &amp; MonolithSkeleton
            </h2>
          </div>

          <Button
            variant="architectural"
            size="sm"
            onClick={() => setShowSkeleton((s) => !s)}
          >
            {showSkeleton ? "Mostrar Estado Vacío" : "Simular Carga Cinematográfica"}
          </Button>
        </div>

        {showSkeleton ? (
          <MonolithSkeleton rows={3} />
        ) : (
          <EditorialEmptyState
            coordinate=".05"
            title="Tu catálogo aún espera"
            editorialPhrase="su primera colección."
            description="Cuando publiques tus primeros productos físicos o digitales aparecerán aquí junto con su disponibilidad, SKU y estado de visibilidad."
            actionLabel="Crear primera pieza"
            onAction={() => toast.info("Acción conectada al Estudio Editorial de Pieza (.03)")}
          />
        )}
      </section>

      {/* 05. Architectural Drawer (Slide-Over Cart / Order Dossier) */}
      <ArchitecturalDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        coordinate=".D1"
        title="Resumen de Despacho"
        editorialNote="Orden #ORD-1048 · Ciudad de México"
        footer={
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-xs text-obsidian-muted">Total verificado</span>
              <p className="font-mono-tech text-lg text-obsidian-smoke tabular-nums">
                $719.00 USD
              </p>
            </div>
            <Button
              variant="turquoise"
              onClick={() => {
                toast.success("Despacho confirmado y notificación enviada al comprador");
                setDrawerOpen(false);
              }}
            >
              <span>Confirmar envío</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-[var(--hairline-subtle)] pb-4">
            <span className="text-xs uppercase tracking-[0.14em] text-obsidian-muted">
              Estado actual
            </span>
            <StatusBadge status="shipping" />
          </div>

          <div className="divide-y divide-[var(--hairline-subtle)]">
            {[
              { name: "Lámpara Arquitectónica Akari 04", meta: "Obsidiana Mate · 1 u.", price: "$299.00" },
              { name: "Auriculares Monolith Studio", meta: "Aluminio Cepillado · 1 u.", price: "$420.00" },
            ].map((item) => (
              <div key={item.name} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="text-sm text-obsidian-smoke">{item.name}</p>
                  <p className="mt-1 text-xs text-obsidian-muted">{item.meta}</p>
                </div>
                <span className="font-mono-tech text-sm text-obsidian-smoke tabular-nums">
                  {item.price}
                </span>
              </div>
            ))}
          </div>

          <div className="border border-[var(--frame-amber)] bg-obsidian-deep/70 p-4 text-xs leading-relaxed text-obsidian-secondary">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-obsidian-amber">
              Nota logística
            </p>
            <p className="mt-1.5">
              Embalaje rígido de galería verificado. Entrega estimada en 48 horas hábiles con seguimiento trazable.
            </p>
          </div>
        </div>
      </ArchitecturalDrawer>

      {/* 06. Split Confirm Dialog (Destructive Governance Friction) */}
      <SplitConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() =>
          toast.message("Comercio suspendido en bitácora audit_logs", {
            description: "Escaparate público deshabilitado temporalmente con trazabilidad.",
          })
        }
        title="Suspender comercio del ecosistema"
        entityLabel="Atelier Norte · atelier-norte.obsidian.app"
        consequence="El escaparate público dejará de aceptar compras de inmediato y se registrará el motivo en audit_logs. Los datos históricos y pedidos pagados se conservarán intactos."
        confirmationPhrase="SUSPENDER"
        confirmButtonLabel="Confirmar suspensión"
      />
    </div>
  );
}
