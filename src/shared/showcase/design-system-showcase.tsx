"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  Clock,
  Copy,
  CreditCard,
  ShoppingCart,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { MerchantShell } from "@/shared/layout/merchant-shell";
import { OriginalComponentsWorkshop } from "@/shared/showcase/original-components-workshop";
import { Button } from "@/shared/ui/button";
import { InventoryRingModule, PerformanceHorizonChart } from "@/shared/ui/charts";
import type { ObsidianSurfaceId } from "@/shared/ui/command-palette";
import {
  ArchitecturalMediaFrame,
  ArchitecturalToggle,
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { OrdersLedgerView } from "@/shared/ui/orders-table";
import { TonalMetricMonolith } from "@/shared/ui/tonal-metric-monolith";
import { cn } from "@/shared/lib/cn";

const MINERAL_PALETTE = [
  { name: "Carbón Profundo", hex: "#181B20", role: "Base ground · nunca negro puro" },
  { name: "Grafito", hex: "#20242B", role: "Monolitos y losas elevadas" },
  { name: "Azul Pizarra", hex: "#282F3A", role: "Luz ambiental direccional" },
  { name: "Gris Azulado", hex: "#343D49", role: "Hairlines y trazos activos" },
  { name: "Gris Medio", hex: "#4C5560", role: "Coordenadas y ejes discretos" },
  { name: "Blanco Humo", hex: "#D9DEE5", role: "Titulares y cifras principales" },
  { name: "Texto Secundario", hex: "#9AA4B1", role: "Lectura editorial WCAG AA" },
  { name: "Turquesa Controlado", hex: "#19C8C0", role: "Señal precisa de foco (<5%)" },
  { name: "Ámbar Suave", hex: "#D6A36F", role: "Contrapunto cálido y marcos 1px" },
];

export interface DesignSystemShowcaseProps {
  initialSurface?: ObsidianSurfaceId;
}

/**
 * OBSIDIAN — Dark Cinematic Art Direction Multi-Composition Experience (`.01` to `.05`).
 */
export function DesignSystemShowcase({
  initialSurface = "components",
}: DesignSystemShowcaseProps) {
  const [surface, setSurface] = useState<ObsidianSurfaceId>(initialSurface);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Scene .03 — Editorial Product Studio reactive state
  const [studioChapter, setStudioChapter] = useState<"identity" | "valuation" | "narrative">(
    "identity",
  );
  const [pieceTitle, setPieceTitle] = useState("Lámpara Arquitectónica Akari 04");
  const [pieceSubtitle, setPieceSubtitle] = useState("Edición numerada en aluminio anodizado");
  const [piecePrice, setPiecePrice] = useState("420.00");
  const [pieceSku, setPieceSku] = useState("OBS-AKR-004");
  const [pieceCollection, setPieceCollection] = useState("lighting");
  const [pieceStory, setPieceStory] = useState(
    "Geometría escultórica de aluminio cepillado con difusor mineral cálido, diseñada para estudios contemporáneos.",
  );
  const [piecePublished, setPiecePublished] = useState(true);
  const [pieceMedia, setPieceMedia] = useState<string | null>(null);

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard?.writeText(hex);
    } catch {
      // Ignore headless clipboard restriction
    }
    setCopiedHex(hex);
    toast.success(`Tono mineral ${hex} copiado`);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  return (
    <MerchantShell activeSurface={surface} onSelectSurface={setSurface}>
      {/* SCENE .01 — PANORAMA EJECUTIVO */}
      {surface === "overview" && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-end pt-2">
            <div className="xl:col-span-5 flex flex-col gap-4 pb-1">
              <span
                aria-hidden="true"
                className="inline-block h-[1.5px] w-7 bg-obsidian-turquoise"
              />
              <p className="text-base font-light text-obsidian-smoke tracking-wide">
                Bienvenido, Simón
              </p>

              <h1 className="text-4xl sm:text-[44px] font-light leading-[1.1] tracking-[-0.03em] text-obsidian-smoke">
                Todo en control,
                <span className="block text-obsidian-amber font-light">
                  en un solo lugar.
                </span>
              </h1>

              <p className="max-w-[38ch] text-sm leading-relaxed text-obsidian-secondary">
                Dirige tus tiendas, catálogo e ingresos internacionales desde una arquitectura silenciosa y precisa.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  variant="turquoise"
                  onClick={() => setSurface("components")}
                >
                  <span>Taller de Componentes</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="architectural"
                  onClick={() => setSurface("orders")}
                >
                  <span>Ver reportes</span>
                </Button>
              </div>
            </div>

            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TonalMetricMonolith
                tone="turquoise"
                title="Ventas Totales"
                value="$24,780"
                delta="+12.5%"
                icon={<ShoppingCart className="size-4.5 stroke-[1.5]" />}
                points={[16, 23, 19, 28, 25, 34, 31, 42]}
              />
              <TonalMetricMonolith
                tone="amber"
                title="Productos Activos"
                value="1,240"
                delta="+8.2%"
                icon={<Box className="size-4.5 stroke-[1.5]" />}
                points={[14, 21, 18, 24, 20, 31, 28, 39]}
              />
              <TonalMetricMonolith
                tone="turquoise"
                title="Clientes"
                value="8,900"
                delta="+11.3%"
                icon={<Users className="size-4.5 stroke-[1.5]" />}
                points={[12, 18, 22, 19, 29, 26, 35, 44]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <PerformanceHorizonChart className="xl:col-span-8" />

            <section className="obsidian-monolith xl:col-span-4 rounded-[16px] p-6 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Clock className="size-4 text-obsidian-muted stroke-[1.5]" aria-hidden="true" />
                  <h2 className="text-[15px] font-medium text-obsidian-smoke">
                    Actividad Reciente
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSurface("orders")}
                  className="text-xs text-obsidian-turquoise hover:opacity-80 cursor-pointer"
                >
                  Ver todo →
                </button>
              </div>

              <div className="relative pl-5 flex flex-col gap-5 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[1px] before:bg-obsidian-blue-gray">
                {[
                  { title: "Pedido #1048", meta: "Hace 5 min · $299.00", dot: "var(--obsidian-turquoise)", Icon: Box },
                  { title: "Nuevo cliente registrado", meta: "Hace 12 min", dot: "var(--obsidian-turquoise)", Icon: User },
                  { title: "Stock actualizado", meta: "Hace 24 min · 120 unidades", dot: "var(--obsidian-amber)", Icon: Box },
                  { title: "Pago recibido", meta: "Hace 1 h · $1,250.00", dot: "var(--obsidian-turquoise)", Icon: CreditCard },
                ].map((ev) => {
                  const Icon = ev.Icon;
                  return (
                    <div
                      key={ev.title}
                      className="relative flex items-center justify-between gap-3"
                    >
                      <span
                        style={{ backgroundColor: ev.dot }}
                        className="absolute -left-5 top-1.5 size-[11px] rounded-full border-[2.5px] border-obsidian-surface"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-medium text-obsidian-smoke">{ev.title}</p>
                        <p className="text-xs text-obsidian-muted mt-0.5 tabular-nums">
                          {ev.meta}
                        </p>
                      </div>
                      <Icon
                        className="size-4 text-obsidian-muted stroke-[1.4] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4">
              <InventoryRingModule onInspect={() => setSurface("studio")} />
            </div>

            <section className="obsidian-monolith lg:col-span-4 rounded-[16px] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-obsidian-smoke">
                  <ShoppingCart className="size-4 text-obsidian-muted stroke-[1.5]" />
                  <span>Órdenes Pendientes</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSurface("orders")}
                  className="text-xs text-obsidian-turquoise hover:opacity-80 cursor-pointer"
                >
                  Ver todas →
                </button>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-4xl font-light tracking-[-0.03em] text-obsidian-smoke tabular-nums">
                    36
                  </p>
                  <p className="text-xs text-obsidian-muted mt-1">Por procesar</p>
                </div>

                <div className="flex flex-col items-end gap-3 flex-1 max-w-[175px]">
                  <svg viewBox="0 0 160 32" className="w-full h-8" aria-hidden="true">
                    <path
                      d="M 0 26 C 24 20, 36 28, 58 16 C 80 6, 98 22, 122 10 C 138 3, 148 14, 160 6"
                      fill="none"
                      stroke="var(--obsidian-amber)"
                      strokeWidth="1.35"
                    />
                  </svg>
                  <Button
                    variant="architectural"
                    size="sm"
                    onClick={() => setSurface("orders")}
                  >
                    <span>Gestionar pedidos</span>
                  </Button>
                </div>
              </div>
            </section>

            <section className="obsidian-monolith relative lg:col-span-4 overflow-hidden rounded-[16px] p-6 flex flex-col justify-between gap-5">
              <svg
                viewBox="0 0 180 180"
                className="pointer-events-none absolute right-0 bottom-0 h-full w-44 opacity-85"
                aria-hidden="true"
              >
                <polygon points="88,28 180,8 180,180 48,180" fill="#14181E" />
                <polygon points="88,28 118,44 118,180 48,180" fill="#252C37" />
                <line x1="88" y1="28" x2="88" y2="180" stroke="var(--obsidian-blue-gray)" strokeWidth="1" />
                <line x1="68" y1="74" x2="112" y2="82" stroke="var(--obsidian-bg)" strokeWidth="2" />
                <line x1="62" y1="108" x2="112" y2="116" stroke="var(--obsidian-bg)" strokeWidth="2" />
              </svg>

              <div className="relative z-10 flex flex-col gap-3 max-w-[230px]">
                <span className="inline-block h-[1.5px] w-6 bg-obsidian-amber" aria-hidden="true" />
                <h3 className="text-lg font-light leading-snug text-obsidian-smoke">
                  Escala tu negocio con dirección propia.
                </h3>
              </div>

              <div className="relative z-10">
                <button
                  type="button"
                  onClick={() => setSurface("components")}
                  className="inline-flex min-h-9 items-center gap-2 border-b border-obsidian-turquoise/70 pb-1 text-xs text-obsidian-turquoise hover:border-obsidian-turquoise cursor-pointer"
                >
                  <span>Explorar componentes originales</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SCENE .02 — REGISTRO DE ÓRDENES */}
      {surface === "orders" && (
        <div className="relative flex flex-col gap-10 pt-2">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-6 left-0 text-[150px] font-light leading-none tracking-[-0.06em] text-obsidian-smoke/[0.028]"
          >
            02
          </span>

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-muted">
                .02 / Operaciones Multi-tienda
              </span>
              <h1 className="text-3xl sm:text-[40px] font-light tracking-[-0.03em] text-obsidian-smoke">
                Registro de Órdenes{" "}
                <span className="font-editorial italic text-obsidian-amber font-normal">
                  &amp; Liquidaciones
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                  Volumen 30D
                </p>
                <p className="mt-1 text-2xl font-light text-obsidian-smoke tabular-nums">
                  $11,420.32
                </p>
              </div>
              <div className="h-9 w-[1px] bg-obsidian-slate" aria-hidden="true" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                  Por despachar
                </p>
                <p className="mt-1 text-2xl font-light text-obsidian-amber tabular-nums">
                  36
                </p>
              </div>
              <div className="h-9 w-[1px] bg-obsidian-slate" aria-hidden="true" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                  Cumplimiento
                </p>
                <p className="mt-1 text-2xl font-light text-obsidian-turquoise tabular-nums">
                  98.4%
                </p>
              </div>
            </div>
          </div>

          <OrdersLedgerView />
        </div>
      )}

      {/* SCENE .03 — ESTUDIO DE PIEZA */}
      {surface === "studio" && (
        <div className="relative flex flex-col gap-10 pt-2">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-6 right-4 text-[150px] font-light leading-none tracking-[-0.06em] text-obsidian-smoke/[0.028]"
          >
            03
          </span>

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-muted">
                .03 / Curaduría de Catálogo
              </span>
              <h1 className="mt-1 text-3xl sm:text-[40px] font-light tracking-[-0.03em] text-obsidian-smoke">
                Estudio Editorial{" "}
                <span className="font-editorial italic text-obsidian-amber font-normal">
                  de Pieza
                </span>
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="architectural"
                onClick={() => toast.message("Borrador conservado sin publicar.")}
              >
                <span>Guardar borrador</span>
              </Button>
              <Button
                variant="turquoise"
                onClick={() =>
                  toast.success(`Pieza "${pieceTitle}" publicada en el escaparate`)
                }
              >
                <span>Publicar pieza</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
            <section className="obsidian-elevated-slab xl:col-span-7 border border-obsidian-blue-gray/70 p-7 sm:p-10 flex flex-col gap-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-5">
                <div role="tablist" aria-label="Capítulos de edición" className="flex items-center gap-6">
                  {(
                    [
                      { id: "identity", code: "01", label: "Identidad" },
                      { id: "valuation", code: "02", label: "Valor & Stock" },
                      { id: "narrative", code: "03", label: "Narrativa" },
                    ] as const
                  ).map((ch) => {
                    const active = studioChapter === ch.id;
                    return (
                      <button
                        key={ch.id}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setStudioChapter(ch.id)}
                        className={cn(
                          "min-h-9 pb-1 text-xs tracking-wide transition-colors cursor-pointer",
                          active
                            ? "border-b border-obsidian-turquoise text-obsidian-smoke"
                            : "text-obsidian-muted hover:text-obsidian-secondary",
                        )}
                      >
                        <span className="font-mono-tech mr-1.5 text-[11px] text-obsidian-turquoise">
                          {ch.code}
                        </span>
                        {ch.label}
                      </button>
                    );
                  })}
                </div>

                <ArchitecturalToggle
                  checked={piecePublished}
                  onCheckedChange={setPiecePublished}
                  label={piecePublished ? "Visible en tienda" : "Edición privada"}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-7">
                <HairlineField
                  index="01"
                  label="Nombre de la Pieza"
                  htmlFor="obsidian-piece-title"
                  className="sm:col-span-8"
                >
                  <HairlineInput
                    id="obsidian-piece-title"
                    value={pieceTitle}
                    onChange={(e) => setPieceTitle(e.target.value)}
                    placeholder="Nombre comercial o editorial"
                  />
                </HairlineField>

                <HairlineField
                  index="02"
                  label="Valor (USD)"
                  htmlFor="obsidian-piece-price"
                  className="sm:col-span-4"
                >
                  <HairlineInput
                    id="obsidian-piece-price"
                    value={piecePrice}
                    onChange={(e) => setPiecePrice(e.target.value)}
                    className="font-mono-tech tabular-nums"
                  />
                </HairlineField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-7">
                <HairlineField
                  index="03"
                  label="Subtítulo Editorial"
                  htmlFor="obsidian-piece-sub"
                  className="sm:col-span-7"
                >
                  <HairlineInput
                    id="obsidian-piece-sub"
                    value={pieceSubtitle}
                    onChange={(e) => setPieceSubtitle(e.target.value)}
                  />
                </HairlineField>

                <HairlineField
                  index="04"
                  label="Código / SKU"
                  htmlFor="obsidian-piece-sku"
                  className="sm:col-span-5"
                >
                  <HairlineInput
                    id="obsidian-piece-sku"
                    value={pieceSku}
                    onChange={(e) => setPieceSku(e.target.value)}
                    className="font-mono-tech"
                  />
                </HairlineField>
              </div>

              <HairlineField
                index="05"
                label="Colección Curada"
                htmlFor="obsidian-piece-col"
              >
                <HairlineSelect
                  id="obsidian-piece-col"
                  value={pieceCollection}
                  onChange={(e) => setPieceCollection(e.target.value)}
                  options={[
                    { value: "lighting", label: "Iluminación Arquitectónica" },
                    { value: "acoustics", label: "Acústica de Precisión" },
                    { value: "objects", label: "Objetos Monolíticos" },
                  ]}
                />
              </HairlineField>

              <HairlineField
                index="06"
                label="Narrativa y Materialidad"
                htmlFor="obsidian-piece-story"
              >
                <HairlineTextarea
                  id="obsidian-piece-story"
                  value={pieceStory}
                  onChange={setPieceStory}
                />
              </HairlineField>

              <ArchitecturalMediaFrame
                fileName={pieceMedia}
                onAttachSample={(file) => {
                  setPieceMedia(file);
                  toast.success(`Lámina "${file}" vinculada al estudio`);
                }}
              />
            </section>

            <aside className="xl:col-span-5 border border-[var(--frame-amber)] bg-obsidian-deep/80 p-8 flex flex-col justify-between gap-8 min-h-[510px]">
              <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase tracking-[0.18em] text-obsidian-muted">
                <span>Escaparate Comprador · Live</span>
                <span className="text-obsidian-amber">{pieceSku}</span>
              </div>

              <div className="relative mx-auto my-2 flex h-52 w-full items-center justify-center overflow-hidden bg-obsidian-surface">
                <svg viewBox="0 0 260 180" className="h-44 w-60" aria-hidden="true">
                  <defs>
                    <linearGradient id="sculpt-stone" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="var(--obsidian-blue-gray)" />
                      <stop offset="55%" stopColor="var(--obsidian-graphite)" />
                      <stop offset="100%" stopColor="var(--obsidian-deep)" />
                    </linearGradient>
                  </defs>
                  <circle cx="152" cy="78" r="52" fill="url(#sculpt-stone)" />
                  <rect x="74" y="64" width="66" height="86" fill="var(--obsidian-bg)" stroke="var(--obsidian-blue-gray)" />
                  <line x1="54" y1="150" x2="206" y2="150" stroke="var(--obsidian-amber)" strokeOpacity="0.45" />
                </svg>
                <span className="absolute bottom-3 right-4 font-mono-tech text-[11px] text-obsidian-muted">
                  {piecePublished ? "PUBLICADO" : "PRIVADO"}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <p className="font-editorial italic text-xl text-obsidian-amber">
                  {pieceSubtitle || "Edición de autor"}
                </p>
                <h2
                  data-testid="live-preview-title"
                  className="text-2xl font-light tracking-[-0.025em] text-obsidian-smoke"
                >
                  {pieceTitle.trim() || "Pieza sin título"}
                </h2>
                <p className="text-xs leading-relaxed text-obsidian-secondary line-clamp-3">
                  {pieceStory}
                </p>

                <div className="mt-3 flex items-baseline justify-between border-t border-[var(--hairline-subtle)] pt-4">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-obsidian-muted">
                    Adquisición directa
                  </span>
                  <span
                    data-testid="live-preview-price"
                    className="font-mono-tech text-xl text-obsidian-smoke tabular-nums"
                  >
                    ${piecePrice.trim() || "0.00"}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* SCENE .04 — MANIFIESTO & MATERIA */}
      {surface === "manifesto" && (
        <div className="flex flex-col gap-14 pt-4">
          <section className="relative overflow-hidden border-b border-[var(--hairline-subtle)] pb-14 pt-6">
            <div className="mx-auto max-w-3xl flex flex-col gap-3">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-obsidian-muted">
                .04 — Dirección de Arte Digital
              </span>
              <p className="text-4xl sm:text-[64px] font-light tracking-[0.22em] text-obsidian-smoke uppercase leading-none">
                OBSIDIAN
              </p>
              <div className="flex justify-end">
                <p className="max-w-xs text-right text-xs uppercase tracking-[0.18em] text-obsidian-secondary">
                  Dark Cinematic Minimalism ·{" "}
                  <span className="text-obsidian-amber">Editorial Architecture</span>
                </p>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-light tracking-[-0.02em] text-obsidian-smoke">
                Identidad Cromática Mineral (Clic para copiar HEX)
              </h2>
              <span className="font-mono-tech text-xs text-obsidian-muted">
                9 tonos normativos · Acentos bajo estricto control
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
              {MINERAL_PALETTE.map((sw) => {
                const copied = copiedHex === sw.hex;
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => handleCopyHex(sw.hex)}
                    className="obsidian-pressable group flex flex-col justify-between border border-[var(--hairline-subtle)] bg-obsidian-graphite/50 p-3 text-left hover:border-obsidian-mid cursor-pointer min-h-[168px]"
                  >
                    <div
                      style={{ backgroundColor: sw.hex }}
                      className="h-16 w-full border border-white/10"
                    />
                    <div className="mt-3 flex flex-col gap-1">
                      <span className="flex items-center justify-between font-mono-tech text-[11px] text-obsidian-smoke">
                        {sw.hex}
                        {copied ? (
                          <Check className="size-3 text-obsidian-turquoise" />
                        ) : (
                          <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity" />
                        )}
                      </span>
                      <span className="text-xs font-medium text-obsidian-smoke">
                        {sw.name}
                      </span>
                      <span className="text-xs leading-snug text-obsidian-muted">
                        {sw.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h3 className="text-2xl sm:text-3xl font-light leading-snug text-obsidian-amber">
                La identidad permanece;{" "}
                <span className="block font-editorial italic text-obsidian-smoke text-3xl sm:text-4xl">
                  la composición evoluciona.
                </span>
              </h3>
              <p className="text-sm leading-relaxed text-obsidian-secondary">
                Ninguna pantalla repite mecánicamente el esqueleto de la anterior. Las tarjetas solo existen cuando agrupar información lo exige; el espacio vacío conduce la mirada.
              </p>
            </div>

            <div className="lg:col-span-7 border border-[var(--frame-amber)] bg-obsidian-surface/70 p-7 sm:p-9 flex flex-col gap-6">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-obsidian-amber">
                  01 · Tipografía como Arquitectura
                </p>
                <p className="mt-1.5 text-sm text-obsidian-secondary">
                  <strong className="font-medium text-obsidian-smoke">Manrope Light</strong> construye estructura silenciosa,{" "}
                  <span className="font-editorial italic text-base text-obsidian-amber">
                    Instrument Serif
                  </span>{" "}
                  aporta calidez editorial y{" "}
                  <span className="font-mono-tech text-xs text-obsidian-turquoise">Geist Mono</span>{" "}
                  alinea coordenadas y cifras tabulares.
                </p>
              </div>

              <div className="border-t border-[var(--hairline-subtle)] pt-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-obsidian-amber">
                  02 · Auditado con Impeccable + OBSIDIAN
                </p>
                <p className="mt-1.5 text-sm text-obsidian-secondary">
                  Todos los textos cumplen contraste WCAG AA (≥ 4.5:1), navegación por teclado y reglas anti-genericidad en{" "}
                  <code className="font-mono-tech text-xs text-obsidian-smoke">
                    .agents/skills/obsidian-art-direction/
                  </code>
                  .
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SCENE .05 — TALLER DE COMPONENTES ORIGINALES */}
      {surface === "components" && <OriginalComponentsWorkshop />}
    </MerchantShell>
  );
}
