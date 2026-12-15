"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Building,
  Calculator,
  CheckCircle2,
  CreditCard,
  PackageCheck,
  Receipt,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import type { PosWorkspaceView } from "@/modules/pos/pos-branches.service";
import type { PosPaymentMethod } from "@/shared/db/schema";
import { CURRENCY_CATALOG, Money } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

async function postPosAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<PosWorkspaceView & { receiptNumber?: string; discrepancyMinor?: number }> {
  const res = await fetch(`/api/stores/${storeSlug}/pos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error al operar POS.");
  }
  return {
    ...json.workspace,
    receiptNumber: json.receiptNumber,
    discrepancyMinor: json.discrepancyMinor,
  };
}

function majorToMinor(val: string, minorUnits: 0 | 2): number {
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 10 ** minorUnits);
}

function PosSubNav({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: "terminal" | "registers" | "branches";
}) {
  const tabs = [
    { id: "terminal", label: "Terminal POS", href: `/stores/${storeSlug}/pos` },
    {
      id: "registers",
      label: "Apertura y Arqueo de Caja",
      href: `/stores/${storeSlug}/pos/registers`,
    },
    {
      id: "branches",
      label: "Sucursales y Stock Unificado",
      href: `/stores/${storeSlug}/pos/branches`,
    },
  ] as const;

  return (
    <nav
      aria-label="Subnavegación POS y Sucursales"
      className="mb-5 flex flex-wrap gap-1.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
    >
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
    </nav>
  );
}

function ObsidianPosFrame({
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
  active: "terminal" | "registers" | "branches";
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
      <PosSubNav storeSlug={storeSlug} active={active} />
      {children}
    </SplitPageFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* POS-01: Terminal POS Presencial (/pos)                                     */
/* -------------------------------------------------------------------------- */
export function StorePosTerminalView({
  initialData,
}: {
  initialData: PosWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [branchId, setBranchId] = useState(data.branches[0]?.id ?? "");
  const [cart, setCart] = useState<Array<{ variantId: string; quantity: number }>>([]);
  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>("CASH");
  const [tenderedMajor, setTenderedMajor] = useState("");
  const [busy, setBusy] = useState(false);

  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;
  const openRegister = data.registers.find(
    (r) => r.branchId === branchId && r.status === "OPEN",
  );

  const variantMap = useMemo(
    () => new Map(data.catalogVariants.map((v) => [v.variantId, v])),
    [data.catalogVariants],
  );

  const totalMinor = cart.reduce((sum, item) => {
    const v = variantMap.get(item.variantId);
    return sum + (v ? v.priceMinor * item.quantity : 0);
  }, 0);

  function addToCart(variantId: string) {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.variantId === variantId);
      if (idx === -1) return [...prev, { variantId, quantity: 1 }];
      return prev.map((i, k) =>
        k === idx ? { ...i, quantity: i.quantity + 1 } : i,
      );
    });
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId || cart.length === 0) return;
    setBusy(true);
    try {
      const next = await postPosAction(data.store.slug, {
        action: "RECORD_SALE",
        branchId,
        paymentMethod,
        tenderedMinor:
          paymentMethod === "CASH"
            ? majorToMinor(tenderedMajor, minorUnits)
            : totalMinor,
        lines: cart,
      });
      setData(next);
      setCart([]);
      setTenderedMajor("");
      toast.success(`Venta registrada · Recibo ${next.receiptNumber}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo cobrar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianPosFrame
      eyebrow="Fase 3 · Omnicanal Presencial"
      title="Terminal Punto de Venta (POS)"
      subtitle="Cobra en mostrador con descuento instantáneo del inventario unificado y emisión de recibo."
      storeSlug={data.store.slug}
      active="terminal"
      kpis={[
        {
          label: "Sucursales activas",
          value: String(data.branches.length),
          icon: <Store className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Cajas abiertas",
          value: String(data.registers.filter((r) => r.status === "OPEN").length),
          icon: <Calculator className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Ventas POS hoy",
          value: String(data.sales.length),
          icon: <Receipt className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "SKUs disponibles",
          value: String(data.catalogVariants.length),
          icon: <PackageCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Catálogo rápido POS */}
        <section className="lg:col-span-7 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
              Catálogo de mostrador
            </h2>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12.5px] font-semibold"
            >
              {data.branches.length === 0 ? (
                <option value="">Crea una sucursal primero</option>
              ) : (
                data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))
              )}
            </select>
          </div>

          {!openRegister && branchId && (
            <div className="rounded-xl border border-[#E97870]/40 bg-[#FCECEB] p-3 text-[12.5px] text-[#171B1D]">
              No hay turno de caja abierto en esta sucursal.{" "}
              <Link
                href={`/stores/${data.store.slug}/pos/registers`}
                className="font-bold underline"
              >
                Abrir caja aquí
              </Link>
              .
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.catalogVariants.map((v) => (
              <button
                key={v.variantId}
                type="button"
                onClick={() => addToCart(v.variantId)}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3.5 text-left transition-colors hover:border-[#0787A4]"
              >
                <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                  {v.label}
                </p>
                <div className="mt-2 flex items-center justify-between text-[12px] tabular-nums">
                  <span className="font-mono font-bold text-[#0787A4]">
                    {v.priceFormatted}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    Stock: {v.stockOnHand}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Ticket & Cobro */}
        <section className="lg:col-span-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Ticket en curso
          </h2>
          {cart.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[var(--text-muted)]">
              Selecciona productos del catálogo para armar el cobro.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {cart.map((item) => {
                const v = variantMap.get(item.variantId);
                return (
                  <div
                    key={item.variantId}
                    className="flex items-center justify-between py-2 text-[13px]"
                  >
                    <span>
                      {v?.sku} × <strong>{item.quantity}</strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      {Money.fromMinor(
                        (v?.priceMinor ?? 0) * item.quantity,
                        data.store.currencyCode,
                      ).format()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[16px] font-bold tabular-nums">
            <span>Total</span>
            <span>
              {Money.fromMinor(totalMinor, data.store.currencyCode).format()}
            </span>
          </div>

          <form onSubmit={handleCheckout} className="space-y-3">
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as PosPaymentMethod)
              }
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="CASH">Efectivo (CASH)</option>
              <option value="CARD_TERMINAL">Datáfono / Tarjeta</option>
              <option value="TRANSFER_QR">Transferencia / QR</option>
            </select>

            {paymentMethod === "CASH" && (
              <input
                type="number"
                min="0"
                step="any"
                value={tenderedMajor}
                onChange={(e) => setTenderedMajor(e.target.value)}
                placeholder={`Efectivo recibido (${data.store.currencyCode})`}
                required
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
            )}

            <button
              type="submit"
              disabled={busy || cart.length === 0 || !openRegister}
              className="w-full rounded-xl bg-[#0787A4] py-2.5 text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98]"
            >
              Confirmar cobro y descontar stock
            </button>
          </form>

          {data.sales.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Últimos recibos
              </p>
              {data.sales.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-[12px] tabular-nums"
                >
                  <span className="font-mono font-semibold">{s.receiptNumber}</span>
                  <span>
                    {s.paymentMethod} · <strong>{s.totalFormatted}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </ObsidianPosFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* POS-02: Apertura y Arqueo de Caja (/pos/registers)                         */
/* -------------------------------------------------------------------------- */
export function StorePosRegistersView({
  initialData,
}: {
  initialData: PosWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [branchId, setBranchId] = useState(data.branches[0]?.id ?? "");
  const [openingMajor, setOpeningMajor] = useState("100");
  const [countedMap, setCountedMap] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;

  async function handleOpen(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId) return;
    setBusy(true);
    try {
      const next = await postPosAction(data.store.slug, {
        action: "OPEN_REGISTER",
        branchId,
        openingFloatMinor: majorToMinor(openingMajor, minorUnits),
      });
      setData(next);
      toast.success("Turno de caja abierto.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al abrir caja.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClose(registerId: string) {
    const counted = countedMap[registerId];
    if (counted === undefined || counted === "") return;
    setBusy(true);
    try {
      const next = await postPosAction(data.store.slug, {
        action: "CLOSE_REGISTER",
        registerId,
        countedCashMinor: majorToMinor(counted, minorUnits),
      });
      setData(next);
      toast.success("Arqueo registrado y turno cerrado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cerrar caja.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianPosFrame
      eyebrow="Control de Efectivo · POS"
      title="Apertura y arqueo de caja"
      subtitle="Registra el fondo inicial, controla el efectivo esperado y audita diferencias al cierre."
      storeSlug={data.store.slug}
      active="registers"
      kpis={[
        {
          label: "Turnos abiertos",
          value: String(data.registers.filter((r) => r.status === "OPEN").length),
          icon: <Banknote className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Turnos cerrados",
          value: String(data.registers.filter((r) => r.status === "CLOSED").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Ventas registradas",
          value: String(data.sales.length),
          icon: <CreditCard className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Moneda de caja",
          value: data.store.currencyCode,
          icon: <Calculator className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleOpen}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="text-[12px] font-semibold text-[var(--text-secondary)]">
              Sucursal
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[var(--text-secondary)]">
              Fondo inicial ({data.store.currencyCode})
            </label>
            <input
              type="number"
              min="0"
              value={openingMajor}
              onChange={(e) => setOpeningMajor(e.target.value)}
              className="mt-1 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !branchId}
            className="h-10 rounded-xl bg-[#161A1C] px-5 text-[13px] font-semibold text-white"
          >
            Abrir turno de caja
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.registers.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[var(--text-muted)]">
              Aún no se han abierto turnos de caja.
            </p>
          ) : (
            data.registers.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                    {r.branchName} ·{" "}
                    <span
                      className={
                        r.status === "OPEN" ? "text-[#0787A4]" : "text-[var(--text-muted)]"
                      }
                    >
                      {r.status}
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                    Fondo: {r.openingFloatFormatted} · Esperado:{" "}
                    <strong>{r.expectedCashFormatted}</strong>
                    {r.countedCashFormatted
                      ? ` · Contado: ${r.countedCashFormatted} · Descuadre: ${r.discrepancyFormatted}`
                      : ""}
                  </p>
                </div>
                {r.status === "OPEN" && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={countedMap[r.id] ?? ""}
                      onChange={(e) =>
                        setCountedMap((prev) => ({
                          ...prev,
                          [r.id]: e.target.value,
                        }))
                      }
                      placeholder="Efectivo contado"
                      className="h-9 w-36 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[12.5px]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClose(r.id)}
                      className="rounded-xl bg-[#0787A4] px-3.5 py-1.5 text-[12.5px] font-semibold text-white"
                    >
                      Cerrar y arquear
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianPosFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* POS-03: Sucursales y Stock Unificado (/pos/branches)                       */
/* -------------------------------------------------------------------------- */
export function StorePosBranchesView({
  initialData,
}: {
  initialData: PosWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [stockBranchId, setStockBranchId] = useState(data.branches[0]?.id ?? "");
  const [stockVariantId, setStockVariantId] = useState(
    data.catalogVariants[0]?.variantId ?? "",
  );
  const [stockQty, setStockQty] = useState("25");
  const [busy, setBusy] = useState(false);

  async function handleCreateBranch(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postPosAction(data.store.slug, {
        action: "CREATE_BRANCH",
        name,
        code,
        city,
      });
      setData(next);
      if (!stockBranchId && next.branches[0]) {
        setStockBranchId(next.branches[0].id);
      }
      setName("");
      setCode("");
      setCity("");
      toast.success("Sucursal creada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear sucursal.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncStock(e: React.FormEvent) {
    e.preventDefault();
    if (!stockBranchId || !stockVariantId) return;
    setBusy(true);
    try {
      const next = await postPosAction(data.store.slug, {
        action: "SYNC_BRANCH_STOCK",
        branchId: stockBranchId,
        variantId: stockVariantId,
        stockOnHand: Number(stockQty),
      });
      setData(next);
      toast.success("Stock de sucursal sincronizado con catálogo unificado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al sincronizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianPosFrame
      eyebrow="Red Física · Sucursales"
      title="Sucursales y sincronización unificada de stock"
      subtitle="Administra puntos físicos y consolida el stock total disponible entre tienda física y storefront."
      storeSlug={data.store.slug}
      active="branches"
      kpis={[
        {
          label: "Sucursales",
          value: String(data.branches.length),
          icon: <Building className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Asignaciones SKU",
          value: String(data.branchStocks.length),
          icon: <PackageCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "SKUs catálogo",
          value: String(data.catalogVariants.length),
          icon: <Store className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Sincronización",
          value: "ACID",
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Nueva sucursal física
          </h2>
          <form onSubmit={handleCreateBranch} className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre (ej. Flagship Zona T)"
              required
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Código (ej. BOG-01)"
                required
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ciudad"
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#161A1C] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Crear sucursal
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] pt-2">
            {data.branches.map((b) => (
              <div key={b.id} className="py-2.5">
                <p className="text-[14px] font-bold text-[var(--text-primary)]">
                  {b.name}{" "}
                  <span className="font-mono text-[12px] text-[var(--text-muted)]">
                    ({b.code})
                  </span>
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {b.city || "Ciudad sin definir"} · {b.countryCode}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Asignar stock por sucursal
          </h2>
          <form onSubmit={handleSyncStock} className="space-y-3">
            <select
              value={stockBranchId}
              onChange={(e) => setStockBranchId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={stockVariantId}
              onChange={(e) => setStockVariantId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.catalogVariants.map((v) => (
                <option key={v.variantId} value={v.variantId}>
                  {v.label} (Global: {v.stockOnHand})
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="Unidades en sucursal"
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
            />
            <button
              type="submit"
              disabled={busy || !stockBranchId || !stockVariantId}
              className="rounded-xl bg-[#0787A4] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Sincronizar stock unificado
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] pt-2">
            {data.branchStocks.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between py-2 text-[12.5px] tabular-nums"
              >
                <span>
                  <strong>{s.branchName}</strong> · {s.sku}
                </span>
                <span className="font-mono">
                  Sucursal: <strong>{s.branchStockOnHand}</strong> (Global:{" "}
                  {s.unifiedCatalogStock})
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ObsidianPosFrame>
  );
}
