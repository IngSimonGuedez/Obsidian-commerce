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
import { TonalMetricMonolith } from "@/shared/ui/tonal-metric-monolith";
import { OrdersLedgerView } from "@/shared/ui/orders-table";
import { cn } from "@/shared/lib/cn";

const MINERAL_PALETTE = [
  { name: "Carbón Profundo", hex: "#181B20", role: "Base ground · nunca negro puro" },
  { name: "Grafito", hex: "#20242B", role: "Monolitos y losas elevadas" },
  { name: "Azul Pizarra", hex: "#282F3A", role: "Luz ambiental direccional" },
  { name: "Gris Azulado", hex: "#343D49", role: "Hairlines y trazos activos" },
  { name: "Gris Medio", hex: "#4C5560", role: "Coordenadas y ejes discretos" },
  { name: "Blanco Humo", hex: "#D9DEE5", role: "Titulares y cifras principales" },
  { name: "Texto Secundario", hex: "#929CA9", role: "Lectura editorial continua" },
  { name: "Turquesa Controlado", hex: "#19C8C0", role: "Señal precisa de foco (<5%)" },
  { name: "Ámbar Suave", hex: "#D6A36F", role: "Contrapunto cálido y marcos 1px" },
];

/**
 * OBSIDIAN — Dark Cinematic Art Direction Multi-Composition Experience.
 * Each of the 4 scenes (`.01` to `.04`) uses a completely distinct spatial architecture
 * while sharing the same mineral palette, matte lighting, and editorial typography.
 */
export function DesignSystemShowcase() {
  const [surface, setSurface] = useState<ObsidianSurfaceId>("overview");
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
      {/* =====================================================================
          SCENE .01 — PANORAMA EJECUTIVO (Inspired by Reference 1: NovaERP)
          Composition: Naked Left Editorial Statement (5 cols) + 3 Matte Monoliths (7 cols)
          -> Horizon Spline (8 cols) + Vertical Thread Timeline (4 cols)
          -> Radial Gauge + Naked Counter + Architectural Monolith Corner
          ===================================================================== */}
      {surface === "overview" && (
        <div className="flex flex-col gap-8">
          {/* Band 1: Asymmetrical Naked Editorial Hero + 3 Tonal Monoliths */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-end pt-2">
            {/* Naked Editorial Focal Point directly on the dark background (NO CARD) */}
            <div className="xl:col-span-5 flex flex-col gap-4 pb-1">
              <span
                aria-hidden="true"
                className="inline-block h-[1.5px] w-7 bg-[#19C8C0]"
              />
              <p className="text-base font-light text-[#D9DEE5] tracking-wide">
                Bienvenido, Simón
              </p>

              <h1 className="text-4xl sm:text-[44px] font-light leading-[1.1] tracking-[-0.03em] text-[#D9DEE5]">
                Todo en control,
                <span className="block text-[#D6A36F] font-light">
                  en un solo lugar.
                </span>
              </h1>

              <p className="max-w-[38ch] text-sm leading-relaxed text-[#929CA9]">
                Dirige tus tiendas, catálogo e ingresos internacionales desde una arquitectura silenciosa y precisa.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  variant="turquoise"
                  onClick={() => setSurface("orders")}
                >
                  <span>Ver reportes</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="architectural"
                  onClick={() => setSurface("manifesto")}
                >
                  <span>Dirección OBSIDIAN</span>
                </Button>
              </div>
            </div>

            {/* 3 Calm Matte Tonal Monoliths */}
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

          {/* Band 2: Performance Horizon Curve (8 cols) + Vertical Thread Timeline (4 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <PerformanceHorizonChart className="xl:col-span-8" />

            <section className="obsidian-monolith xl:col-span-4 rounded-[16px] p-6 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Clock className="size-4 text-[#65707D] stroke-[1.5]" aria-hidden="true" />
                  <h2 className="text-[15px] font-medium text-[#D9DEE5]">
                    Actividad Reciente
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSurface("orders")}
                  className="text-xs text-[#19C8C0] hover:opacity-80 cursor-pointer"
                >
                  Ver todo →
                </button>
              </div>

              {/* Architectural Vertical Spine Timeline */}
              <div className="relative pl-5 flex flex-col gap-5 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[1px] before:bg-[#343D49]">
                {[
                  {
                    title: "Pedido #1048",
                    meta: "Hace 5 min · $299.00",
                    dot: "#19C8C0",
                    Icon: Box,
                  },
                  {
                    title: "Nuevo cliente registrado",
                    meta: "Hace 12 min",
                    dot: "#19C8C0",
                    Icon: User,
                  },
                  {
                    title: "Stock actualizado",
                    meta: "Hace 24 min · 120 unidades",
                    dot: "#D6A36F",
                    Icon: Box,
                  },
                  {
                    title: "Pago recibido",
                    meta: "Hace 1 h · $1,250.00",
                    dot: "#19C8C0",
                    Icon: CreditCard,
                  },
                ].map((ev) => {
                  const Icon = ev.Icon;
                  return (
                    <div
                      key={ev.title}
                      className="relative flex items-center justify-between gap-3"
                    >
                      <span
                        style={{ backgroundColor: ev.dot }}
                        className="absolute -left-5 top-1.5 size-[11px] rounded-full border-[2.5px] border-[#1C2027]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-medium text-[#D9DEE5]">{ev.title}</p>
                        <p className="text-[11px] text-[#65707D] mt-0.5 tabular-nums">
                          {ev.meta}
                        </p>
                      </div>
                      <Icon
                        className="size-4 text-[#65707D] stroke-[1.4] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Band 3: Three Distinct Architectural Modules (Ring + Counter + Brutalist Monolith) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4">
              <InventoryRingModule onInspect={() => setSurface("studio")} />
            </div>

            <section className="obsidian-monolith lg:col-span-4 rounded-[16px] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-[#D9DEE5]">
                  <ShoppingCart className="size-4 text-[#65707D] stroke-[1.5]" />
                  <span>Órdenes Pendientes</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSurface("orders")}
                  className="text-xs text-[#19C8C0] hover:opacity-80 cursor-pointer"
                >
                  Ver todas →
                </button>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-4xl font-light tracking-[-0.03em] text-[#D9DEE5] tabular-nums">
                    36
                  </p>
                  <p className="text-xs text-[#65707D] mt-1">Por procesar</p>
                </div>

                <div className="flex flex-col items-end gap-3 flex-1 max-w-[175px]">
                  <svg viewBox="0 0 160 32" className="w-full h-8" aria-hidden="true">
                    <path
                      d="M 0 26 C 24 20, 36 28, 58 16 C 80 6, 98 22, 122 10 C 138 3, 148 14, 160 6"
                      fill="none"
                      stroke="#D6A36F"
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

            {/* Architectural Brutalist Monolith Panel (Bottom-Right of NovaERP reference) */}
            <section className="obsidian-monolith relative lg:col-span-4 overflow-hidden rounded-[16px] p-6 flex flex-col justify-between gap-5">
              {/* Crisp Architectural Concrete Geometry SVG */}
              <svg
                viewBox="0 0 180 180"
                className="pointer-events-none absolute right-0 bottom-0 h-full w-44 opacity-85"
                aria-hidden="true"
              >
                <polygon points="88,28 180,8 180,180 48,180" fill="#14181E" />
                <polygon points="88,28 118,44 118,180 48,180" fill="#252C37" />
                <line x1="88" y1="28" x2="88" y2="180" stroke="#343D49" strokeWidth="1" />
                <line x1="68" y1="74" x2="112" y2="82" stroke="#181B20" strokeWidth="2" />
                <line x1="62" y1="108" x2="112" y2="116" stroke="#181B20" strokeWidth="2" />
              </svg>

              <div className="relative z-10 flex flex-col gap-3 max-w-[230px]">
                <span className="inline-block h-[1.5px] w-6 bg-[#D6A36F]" aria-hidden="true" />
                <h3 className="text-lg font-light leading-snug text-[#D9DEE5]">
                  Escala tu negocio con dirección propia.
                </h3>
              </div>

              <div className="relative z-10">
                <button
                  type="button"
                  onClick={() => setSurface("studio")}
                  className="inline-flex items-center gap-2 border-b border-[#19C8C0]/70 pb-1 text-xs text-[#19C8C0] hover:border-[#19C8C0] cursor-pointer"
                >
                  <span>Abrir estudio de piezas</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* =====================================================================
          SCENE .02 — REGISTRO DE ÓRDENES (Inspired by Reference 2 Editorial Index)
          Composition: Embossed 02 relief + Naked Typographic Masthead (NO KPI CARDS)
          + Editorial Dash Index + Frameless Ledger + 1px Bronze Dossier
          ===================================================================== */}
      {surface === "orders" && (
        <div className="relative flex flex-col gap-10 pt-2">
          {/* Monumental Low-Contrast Tonal Relief Numeral (Reference 2 principle) */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-6 left-0 text-[150px] font-light leading-none tracking-[-0.06em] text-[#D9DEE5]/[0.028]"
          >
            02
          </span>

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#65707D]">
                .02 / Operaciones Multi-tienda
              </span>
              <h1 className="text-3xl sm:text-[40px] font-light tracking-[-0.03em] text-[#D9DEE5]">
                Registro de Órdenes{" "}
                <span className="font-editorial italic text-[#D6A36F] font-normal">
                  &amp; Liquidaciones
                </span>
              </h1>
            </div>

            {/* Naked Architectural Figures Separated by 1px Vertical Hairlines (Zero Cards!) */}
            <div className="flex flex-wrap items-center gap-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#65707D]">
                  Volumen 30D
                </p>
                <p className="mt-1 text-2xl font-light text-[#D9DEE5] tabular-nums">
                  $11,420.32
                </p>
              </div>
              <div className="h-9 w-[1px] bg-[#282F3A]" aria-hidden="true" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#65707D]">
                  Por despachar
                </p>
                <p className="mt-1 text-2xl font-light text-[#D6A36F] tabular-nums">
                  36
                </p>
              </div>
              <div className="h-9 w-[1px] bg-[#282F3A]" aria-hidden="true" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#65707D]">
                  Cumplimiento
                </p>
                <p className="mt-1 text-2xl font-light text-[#19C8C0] tabular-nums">
                  98.4%
                </p>
              </div>
            </div>
          </div>

          <OrdersLedgerView />
        </div>
      )}

      {/* =====================================================================
          SCENE .03 — ESTUDIO DE PIEZA (Inspired by Reference 3: TRUSDO Elevated Slab)
          Composition: Elevated Graphite Slab with Bottom-Hairline Inputs (7 cols)
          counterbalanced by a 1px Warm Amber Framed Editorial Poster Preview (5 cols)
          ===================================================================== */}
      {surface === "studio" && (
        <div className="relative flex flex-col gap-10 pt-2">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-6 right-4 text-[150px] font-light leading-none tracking-[-0.06em] text-[#D9DEE5]/[0.028]"
          >
            03
          </span>

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#65707D]">
                .03 / Curaduría de Catálogo
              </span>
              <h1 className="mt-1 text-3xl sm:text-[40px] font-light tracking-[-0.03em] text-[#D9DEE5]">
                Estudio Editorial{" "}
                <span className="font-editorial italic text-[#D6A36F] font-normal">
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
            {/* Left 7-Col Elevated Graphite Slab with Bottom-Hairline Fields (TRUSDO Principle) */}
            <section className="obsidian-elevated-slab xl:col-span-7 border border-[#2E3540] p-7 sm:p-10 flex flex-col gap-8">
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
                          "pb-1 text-xs tracking-wide transition-colors cursor-pointer",
                          active
                            ? "border-b border-[#19C8C0] text-[#D9DEE5]"
                            : "text-[#65707D] hover:text-[#929CA9]",
                        )}
                      >
                        <span className="font-mono-tech mr-1.5 text-[10px] text-[#19C8C0]">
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

            {/* Right 5-Col Live Storefront Poster Framed in 1px Warm Amber (Reference 2 Principle) */}
            <aside className="xl:col-span-5 border border-[var(--frame-amber)] bg-[#16191F]/80 p-8 flex flex-col justify-between gap-8 min-h-[510px]">
              <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase tracking-[0.18em] text-[#65707D]">
                <span>Escaparate Comprador · Live</span>
                <span className="text-[#D6A36F]">{pieceSku}</span>
              </div>

              {/* Sculptural Abstract Object Artwork */}
              <div className="relative mx-auto my-2 flex h-52 w-full items-center justify-center overflow-hidden bg-[#1D2128]">
                <svg viewBox="0 0 260 180" className="h-44 w-60" aria-hidden="true">
                  <defs>
                    <linearGradient id="sculpt-stone" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#343D49" />
                      <stop offset="55%" stopColor="#20242B" />
                      <stop offset="100%" stopColor="#13161B" />
                    </linearGradient>
                  </defs>
                  <circle cx="152" cy="78" r="52" fill="url(#sculpt-stone)" />
                  <rect x="74" y="64" width="66" height="86" fill="#181B20" stroke="#343D49" />
                  <line x1="54" y1="150" x2="206" y2="150" stroke="#D6A36F" strokeOpacity="0.45" />
                </svg>
                <span className="absolute bottom-3 right-4 font-mono-tech text-[10px] text-[#65707D]">
                  {piecePublished ? "PUBLICADO" : "PRIVADO"}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <p className="font-editorial italic text-xl text-[#D6A36F]">
                  {pieceSubtitle || "Edición de autor"}
                </p>
                <h2
                  data-testid="live-preview-title"
                  className="text-2xl font-light tracking-[-0.025em] text-[#D9DEE5]"
                >
                  {pieceTitle.trim() || "Pieza sin título"}
                </h2>
                <p className="text-xs leading-relaxed text-[#929CA9] line-clamp-3">
                  {pieceStory}
                </p>

                <div className="mt-3 flex items-baseline justify-between border-t border-[var(--hairline-subtle)] pt-4">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#65707D]">
                    Adquisición directa
                  </span>
                  <span
                    data-testid="live-preview-price"
                    className="font-mono-tech text-xl text-[#D9DEE5] tabular-nums"
                  >
                    ${piecePrice.trim() || "0.00"}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* =====================================================================
          SCENE .04 — MANIFIESTO & MATERIA (Inspired by TRUSDO Poster + Reference 2)
          Composition: Diagonal Counterbalanced Display Wordmark + Vertical Mineral
          Monolith Swatches + 1px Bronze Architectural Spec Frame
          ===================================================================== */}
      {surface === "manifesto" && (
        <div className="flex flex-col gap-14 pt-4">
          {/* Poster Specimen (TRUSDO Counterbalance) */}
          <section className="relative overflow-hidden border-b border-[var(--hairline-subtle)] pb-14 pt-6">
            <div className="mx-auto max-w-3xl flex flex-col gap-3">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#65707D]">
                .04 — Dirección de Arte Digital
              </span>
              <p className="text-4xl sm:text-[64px] font-light tracking-[0.22em] text-[#D9DEE5] uppercase leading-none">
                OBSIDIAN
              </p>
              <div className="flex justify-end">
                <p className="max-w-xs text-right text-xs uppercase tracking-[0.18em] text-[#929CA9]">
                  Dark Cinematic Minimalism ·{" "}
                  <span className="text-[#D6A36F]">Editorial Architecture</span>
                </p>
              </div>
            </div>
          </section>

          {/* 9 Mineral Monolith Swatches (Click to copy HEX) */}
          <section className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-light tracking-[-0.02em] text-[#D9DEE5]">
                Identidad Cromática Mineral (Clic para copiar HEX)
              </h2>
              <span className="font-mono-tech text-xs text-[#65707D]">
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
                    className="obsidian-pressable group flex flex-col justify-between border border-[var(--hairline-subtle)] bg-[#20242B]/50 p-3 text-left hover:border-[#4C5560] cursor-pointer min-h-[168px]"
                  >
                    <div
                      style={{ backgroundColor: sw.hex }}
                      className="h-16 w-full border border-white/10"
                    />
                    <div className="mt-3 flex flex-col gap-1">
                      <span className="flex items-center justify-between font-mono-tech text-[11px] text-[#D9DEE5]">
                        {sw.hex}
                        {copied ? (
                          <Check className="size-3 text-[#19C8C0]" />
                        ) : (
                          <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity" />
                        )}
                      </span>
                      <span className="text-xs font-medium text-[#D9DEE5]">
                        {sw.name}
                      </span>
                      <span className="text-[10px] leading-snug text-[#65707D]">
                        {sw.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Asymmetrical Editorial Rules + 1px Amber Callout Frame (Reference 2 homage) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h3 className="text-2xl sm:text-3xl font-light leading-snug text-[#D6A36F]">
                La identidad permanece;{" "}
                <span className="block font-editorial italic text-[#D9DEE5] text-3xl sm:text-4xl">
                  la composición evoluciona.
                </span>
              </h3>
              <p className="text-sm leading-relaxed text-[#929CA9]">
                Ninguna pantalla repite mecánicamente el esqueleto de la anterior. Las tarjetas solo existen cuando agrupar información lo exige; el espacio vacío conduce la mirada.
              </p>
            </div>

            <div className="lg:col-span-7 border border-[var(--frame-amber)] bg-[#1C2027]/70 p-7 sm:p-9 flex flex-col gap-6">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D6A36F]">
                  01 · Tipografía como Arquitectura
                </p>
                <p className="mt-1.5 text-sm text-[#929CA9]">
                  <strong className="font-medium text-[#D9DEE5]">Manrope Light</strong> construye estructura silenciosa,{" "}
                  <span className="font-editorial italic text-base text-[#D6A36F]">
                    Instrument Serif
                  </span>{" "}
                  aporta calidez editorial y{" "}
                  <span className="font-mono-tech text-xs text-[#19C8C0]">Geist Mono</span>{" "}
                  alinea coordenadas y cifras tabulares.
                </p>
              </div>

              <div className="border-t border-[var(--hairline-subtle)] pt-5">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D6A36F]">
                  02 · Skill Permanente Activa en Repositorio
                </p>
                <p className="mt-1.5 text-sm text-[#929CA9]">
                  Instalada en{" "}
                  <code className="font-mono-tech text-xs text-[#D9DEE5]">
                    .agents/skills/obsidian-art-direction/SKILL.md
                  </code>{" "}
                  con sus tres manuales obligatorios de principios visuales, composición y rechazo anti-genericidad.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </MerchantShell>
  );
}
