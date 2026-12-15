"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Boxes,
  CheckCircle2,
  PackageCheck,
  RotateCcw,
  Tag,
  Truck,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import {
  LOGISTICS_CARRIERS_CATALOG,
  type LogisticsWorkspaceView,
} from "@/modules/logistics/advanced-logistics.service";
import type {
  LogisticsCarrierCode,
  PaymentConfigMode,
  ShipmentStatus,
} from "@/shared/db/schema";
import { CURRENCY_CATALOG } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

async function postLogisticsAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<LogisticsWorkspaceView & { trackingNumber?: string }> {
  const res = await fetch(`/api/stores/${storeSlug}/logistics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error en operación logística.");
  }
  return { ...json.workspace, trackingNumber: json.trackingNumber };
}

function majorToMinor(val: string, minorUnits: 0 | 2): number {
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 10 ** minorUnits);
}

function LogisticsSubNav({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: "shipments" | "carriers" | "warehouses" | "returns";
}) {
  const tabs = [
    { id: "shipments", label: "Etiquetas y Rastreo", href: `/stores/${storeSlug}/logistics` },
    {
      id: "carriers",
      label: "Transportistas",
      href: `/stores/${storeSlug}/logistics/carriers`,
    },
    {
      id: "warehouses",
      label: "Multi-almacén",
      href: `/stores/${storeSlug}/logistics/warehouses`,
    },
    {
      id: "returns",
      label: "Logística Inversa",
      href: `/stores/${storeSlug}/logistics/returns`,
    },
  ] as const;

  return (
    <nav
      aria-label="Subnavegación Logística Avanzada"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
    >
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors",
              active === tab.id
                ? "bg-[#161A1C] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <Link
        href={`/s/${storeSlug}/returns-portal`}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0787A4] hover:underline"
      >
        Portal público de devoluciones
        <ArrowRight className="size-3.5" />
      </Link>
    </nav>
  );
}

function ObsidianLogisticsFrame({
  eyebrow,
  title,
  subtitle,
  storeSlug,
  active,
  kpis,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  storeSlug: string;
  active: "shipments" | "carriers" | "warehouses" | "returns";
  kpis: readonly SplitKpiCardProps[];
  children: React.ReactNode;
}) {
  return (
    <SplitPageFrame
      headerContent={
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7FE0F5]">
            {eyebrow}
          </p>
          <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--text-header-muted)]">
            {subtitle}
          </p>
        </div>
      }
      kpiCards={kpis.map((k) => (
        <SplitKpiCard key={k.label} {...k} />
      ))}
    >
      <LogisticsSubNav storeSlug={storeSlug} active={active} />
      {children}
    </SplitPageFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* LOG-01: Etiquetas automáticas y rastreo (/logistics)                       */
/* -------------------------------------------------------------------------- */
export function StoreLogisticsShipmentsView({
  initialData,
}: {
  initialData: LogisticsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [orderId, setOrderId] = useState(data.eligibleOrders[0]?.orderId ?? "");
  const [carrierCode, setCarrierCode] = useState<LogisticsCarrierCode>(
    data.carriers[0]?.carrierCode ?? "SERVIENTREGA",
  );
  const [weightGrams, setWeightGrams] = useState("1000");
  const [lengthCm, setLengthCm] = useState("30");
  const [widthCm, setWidthCm] = useState("20");
  const [heightCm, setHeightCm] = useState("15");
  const [busy, setBusy] = useState(false);

  async function handleCreateLabel(e: React.FormEvent) {
    e.preventDefault();
    if (!orderId) return;
    setBusy(true);
    try {
      const next = await postLogisticsAction(data.store.slug, {
        action: "CREATE_LABEL",
        orderId,
        carrierCode,
        weightGrams: Number(weightGrams),
        lengthCm: Number(lengthCm),
        widthCm: Number(widthCm),
        heightCm: Number(heightCm),
      });
      setData(next);
      toast.success(`Etiqueta emitida · Guía ${next.trackingNumber}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al emitir guía.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAdvance(shipmentId: string, nextStatus: ShipmentStatus) {
    setBusy(true);
    try {
      const next = await postLogisticsAction(data.store.slug, {
        action: "ADVANCE_TRACKING",
        shipmentId,
        nextStatus,
      });
      setData(next);
      toast.success(`Rastreo actualizado a ${nextStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transición inválida.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianLogisticsFrame
      eyebrow="Fase 3 · Logística Avanzada"
      title="Etiquetas automáticas y rastreo de envíos"
      subtitle="Emite guías con cálculo automático de peso volumétrico y sincroniza entregas con el pedido."
      storeSlug={data.store.slug}
      active="shipments"
      kpis={[
        {
          label: "Guías emitidas",
          value: String(data.shipments.length),
          icon: <Tag className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "En tránsito",
          value: String(
            data.shipments.filter(
              (s) => s.status === "IN_TRANSIT" || s.status === "OUT_FOR_DELIVERY",
            ).length,
          ),
          icon: <Truck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Entregados",
          value: String(data.shipments.filter((s) => s.status === "DELIVERED").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Transportistas activos",
          value: String(data.carriers.filter((c) => c.isActive).length),
          icon: <PackageCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleCreateLabel}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Generar etiqueta automática para pedido pagado
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="lg:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.eligibleOrders.length === 0 ? (
                <option value="">Sin pedidos pagados elegibles</option>
              ) : (
                data.eligibleOrders.map((o) => (
                  <option key={o.orderId} value={o.orderId}>
                    {o.orderNumber} — {o.buyerName} ({o.status})
                  </option>
                ))
              )}
            </select>
            <select
              value={carrierCode}
              onChange={(e) => setCarrierCode(e.target.value as LogisticsCarrierCode)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {LOGISTICS_CARRIERS_CATALOG.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              placeholder="Peso (g)"
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min="0"
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value)}
                placeholder="L"
                className="h-10 w-1/3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 font-mono text-[12.5px]"
              />
              <input
                type="number"
                min="0"
                value={widthCm}
                onChange={(e) => setWidthCm(e.target.value)}
                placeholder="A"
                className="h-10 w-1/3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 font-mono text-[12.5px]"
              />
              <input
                type="number"
                min="0"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="H"
                className="h-10 w-1/3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 font-mono text-[12.5px]"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !orderId}
              className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
            >
              Emitir etiqueta
            </button>
          </div>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.shipments.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-[var(--text-muted)]">
              No hay guías de despacho emitidas todavía.
            </p>
          ) : (
            data.shipments.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <p className="font-mono text-[14px] font-bold text-[var(--text-primary)]">
                    {s.trackingNumber} · {s.carrierName}
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                    Destinatario: {s.recipientName} · Peso facturable:{" "}
                    {s.billableWeightGrams} g · Flete: <strong>{s.rateFormatted}</strong> ·
                    Estado: <strong className="text-[#0787A4]">{s.status}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.status === "LABEL_CREATED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAdvance(s.id, "IN_TRANSIT")}
                      className="rounded-xl bg-[#0787A4] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Despachar (IN_TRANSIT)
                    </button>
                  )}
                  {(s.status === "IN_TRANSIT" || s.status === "OUT_FOR_DELIVERY") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAdvance(s.id, "DELIVERED")}
                      className="rounded-xl bg-[#161A1C] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Marcar entregado
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianLogisticsFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* LOG-02: Conectores de transportistas (/logistics/carriers)                 */
/* -------------------------------------------------------------------------- */
export function StoreLogisticsCarriersView({
  initialData,
}: {
  initialData: LogisticsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [carrierCode, setCarrierCode] =
    useState<LogisticsCarrierCode>("SERVIENTREGA");
  const [accountReference, setAccountReference] = useState("");
  const [mode, setMode] = useState<PaymentConfigMode>("SANDBOX");
  const [baseMajor, setBaseMajor] = useState("5");
  const [per500gMajor, setPer500gMajor] = useState("2");
  const [busy, setBusy] = useState(false);

  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postLogisticsAction(data.store.slug, {
        action: "CONNECT_CARRIER",
        carrierCode,
        accountReference,
        mode,
        baseRateMinor: majorToMinor(baseMajor, minorUnits),
        per500gMinor: majorToMinor(per500gMajor, minorUnits),
        isActive: true,
      });
      setData(next);
      setAccountReference("");
      toast.success(`Transportista ${carrierCode} conectado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al conectar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianLogisticsFrame
      eyebrow="Red de Transportistas · LATAM & Global"
      title="Conectores de transportistas y tarifas"
      subtitle="Configura contratos con couriers regionales y globales usando tarifas enteras por bloque de 500 g."
      storeSlug={data.store.slug}
      active="carriers"
      kpis={[
        {
          label: "Conectados",
          value: String(data.carriers.length),
          icon: <Truck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Catálogo soportado",
          value: String(LOGISTICS_CARRIERS_CATALOG.length),
          icon: <PackageCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Modo LIVE",
          value: String(data.carriers.filter((c) => c.mode === "LIVE").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Moneda tarifaria",
          value: data.store.currencyCode,
          icon: <Tag className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleConnect}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <select
            value={carrierCode}
            onChange={(e) => setCarrierCode(e.target.value as LogisticsCarrierCode)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            {LOGISTICS_CARRIERS_CATALOG.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.region})
              </option>
            ))}
          </select>
          <input
            value={accountReference}
            onChange={(e) => setAccountReference(e.target.value)}
            placeholder="Cuenta / Convenio"
            required
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as PaymentConfigMode)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="SANDBOX">SANDBOX</option>
            <option value="LIVE">LIVE</option>
          </select>
          <input
            type="number"
            min="0"
            value={baseMajor}
            onChange={(e) => setBaseMajor(e.target.value)}
            placeholder={`Base (${data.store.currencyCode})`}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <input
            type="number"
            min="0"
            value={per500gMajor}
            onChange={(e) => setPer500gMajor(e.target.value)}
            placeholder="Por cada 500 g"
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
          >
            Guardar conector
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.carriers.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-[var(--text-muted)]">
              Conecta al menos un transportista para emitir etiquetas automáticas y habilitar devoluciones.
            </p>
          ) : (
            data.carriers.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[15px] font-bold text-[var(--text-primary)]">
                    {c.carrierName} ·{" "}
                    <span className="font-mono text-[12px] text-[#0787A4]">
                      {c.mode}
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                    Convenio: {c.accountReference} · Base: {c.baseRateFormatted} ·
                    Adicional 500g: {c.per500gFormatted}
                  </p>
                </div>
                <span className="rounded-full bg-[#E5F4F6] px-3 py-1 text-[11.5px] font-semibold text-[#0787A4]">
                  {c.isActive ? "ACTIVO" : "INACTIVO"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianLogisticsFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* LOG-03: Multi-almacén y transferencias (/logistics/warehouses)             */
/* -------------------------------------------------------------------------- */
export function StoreLogisticsWarehousesView({
  initialData,
}: {
  initialData: LogisticsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [fromBranchId, setFromBranchId] = useState(data.warehouses[0]?.id ?? "");
  const [toBranchId, setToBranchId] = useState(data.warehouses[1]?.id ?? "");
  const [variantId, setVariantId] = useState(
    data.catalogVariants[0]?.variantId ?? "",
  );
  const [quantity, setQuantity] = useState("5");
  const [busy, setBusy] = useState(false);

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postLogisticsAction(data.store.slug, {
        action: "TRANSFER_STOCK",
        fromBranchId,
        toBranchId,
        variantId,
        quantity: Number(quantity),
      });
      setData(next);
      toast.success("Transferencia inter-almacén ejecutada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al transferir.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianLogisticsFrame
      eyebrow="Distribución Física · Multi-almacén"
      title="Almacenes y transferencias de stock"
      subtitle="Mueve inventario entre bodegas y sucursales manteniendo intacto el stock total del catálogo."
      storeSlug={data.store.slug}
      active="warehouses"
      kpis={[
        {
          label: "Almacenes / Sucursales",
          value: String(data.warehouses.length),
          icon: <Warehouse className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Posiciones de stock",
          value: String(data.warehouseStocks.length),
          icon: <Boxes className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Transferencias ACID",
          value: String(data.transfers.length),
          icon: <ArrowLeftRight className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "SKUs activos",
          value: String(data.catalogVariants.length),
          icon: <PackageCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleTransfer}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <select
            value={fromBranchId}
            onChange={(e) => setFromBranchId(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="">Almacén origen...</option>
            {data.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                Origen: {w.name} ({w.code})
              </option>
            ))}
          </select>
          <select
            value={toBranchId}
            onChange={(e) => setToBranchId(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="">Almacén destino...</option>
            {data.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                Destino: {w.name} ({w.code})
              </option>
            ))}
          </select>
          <select
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            {data.catalogVariants.map((v) => (
              <option key={v.variantId} value={v.variantId}>
                {v.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Unidades"
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <button
            type="submit"
            disabled={busy || !fromBranchId || !toBranchId || !variantId}
            className="h-10 rounded-xl bg-[#0787A4] px-4 text-[13px] font-semibold text-white"
          >
            Transferir unidades
          </button>
        </form>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 text-[15px] font-bold text-[var(--text-primary)]">
              Existencias por almacén
            </h2>
            <div className="divide-y divide-[var(--border-subtle)]">
              {data.warehouseStocks.map((s) => (
                <div
                  key={`${s.branchId}-${s.variantId}`}
                  className="flex items-center justify-between py-2.5 text-[13px] tabular-nums"
                >
                  <span>
                    <strong>{s.branchName}</strong> · {s.sku}
                  </span>
                  <span className="font-mono font-bold">{s.stockOnHand} uds</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 text-[15px] font-bold text-[var(--text-primary)]">
              Historial de transferencias
            </h2>
            <div className="divide-y divide-[var(--border-subtle)]">
              {data.transfers.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5 text-[12.5px] tabular-nums"
                >
                  <span>
                    {t.fromBranchName} → {t.toBranchName} ({t.sku})
                  </span>
                  <span className="font-mono font-bold text-[#0787A4]">
                    {t.quantity} uds
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ObsidianLogisticsFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* LOG-04: Logística inversa (/logistics/returns)                             */
/* -------------------------------------------------------------------------- */
export function StoreLogisticsReturnsView({
  initialData,
}: {
  initialData: LogisticsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busy, setBusy] = useState(false);

  async function handleAdvance(shipmentId: string, nextStatus: ShipmentStatus) {
    setBusy(true);
    try {
      const next = await postLogisticsAction(data.store.slug, {
        action: "ADVANCE_TRACKING",
        shipmentId,
        nextStatus,
      });
      setData(next);
      toast.success(`Guía de retorno actualizada a ${nextStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianLogisticsFrame
      eyebrow="Postventa · Logística Inversa"
      title="Guías de devolución y recolección"
      subtitle="Supervisa las etiquetas generadas por compradores desde /returns-portal hasta su recepción."
      storeSlug={data.store.slug}
      active="returns"
      kpis={[
        {
          label: "Guías de retorno",
          value: String(data.returnShipments.length),
          icon: <RotateCcw className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Recibidas en bodega",
          value: String(
            data.returnShipments.filter((r) => r.status === "DELIVERED").length,
          ),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Ventana activa",
          value: "30 días",
          icon: <PackageCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Transportistas",
          value: String(data.carriers.length),
          icon: <Truck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {data.returnShipments.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            Aún no hay guías de logística inversa emitidas para este comercio.
          </p>
        ) : (
          data.returnShipments.map((r) => (
            <div
              key={r.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono text-[14px] font-bold text-[var(--text-primary)]">
                  {r.trackingNumber} · {r.carrierName}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Motivo: {r.returnReason || "Sin detalle"} · Estado:{" "}
                  <strong className="text-[#0787A4]">{r.status}</strong>
                </p>
              </div>
              {r.status !== "DELIVERED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleAdvance(
                      r.id,
                      r.status === "LABEL_CREATED" ? "IN_TRANSIT" : "DELIVERED",
                    )
                  }
                  className="rounded-xl bg-[#161A1C] px-3.5 py-1.5 text-[12px] font-semibold text-white"
                >
                  {r.status === "LABEL_CREATED"
                    ? "Confirmar recolección"
                    : "Confirmar recepción"}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </ObsidianLogisticsFrame>
  );
}
