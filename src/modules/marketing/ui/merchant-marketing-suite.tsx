"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  Gift,
  Mail,
  Megaphone,
  Plus,
  Send,
  ShoppingCart,
  Sparkles,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import type { MarketingWorkspacePayload } from "@/modules/marketing/marketing.service";
import type {
  CouponDiscountType,
  CustomerSegmentCode,
  PromotionRuleType,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

type MarketingTabKey =
  | "hub"
  | "coupons"
  | "promotions"
  | "abandoned"
  | "campaigns"
  | "loyalty";

const SUBNAV_ITEMS: ReadonlyArray<{
  key: MarketingTabKey;
  label: string;
  path: (slug: string) => string;
}> = [
  { key: "hub", label: "Centro", path: (s) => `/stores/${s}/marketing` },
  {
    key: "coupons",
    label: "Cupones",
    path: (s) => `/stores/${s}/marketing/coupons`,
  },
  {
    key: "promotions",
    label: "Promociones",
    path: (s) => `/stores/${s}/marketing/promotions`,
  },
  {
    key: "abandoned",
    label: "Carritos abandonados",
    path: (s) => `/stores/${s}/marketing/abandoned-carts`,
  },
  {
    key: "campaigns",
    label: "Campañas",
    path: (s) => `/stores/${s}/marketing/campaigns`,
  },
  {
    key: "loyalty",
    label: "Fidelización",
    path: (s) => `/stores/${s}/marketing/loyalty`,
  },
];

function MarketingSubnav({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: MarketingTabKey;
}) {
  return (
    <nav
      aria-label="Submódulos de marketing"
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
    >
      {SUBNAV_ITEMS.map((item) => {
        const isCurrent = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.path(storeSlug)}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
              isCurrent
                ? "bg-white text-[#171B1D] font-semibold"
                : "text-[var(--text-header-muted)] hover:text-white font-medium",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

async function postMarketingAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<MarketingWorkspacePayload> {
  const res = await fetch(`/api/stores/${storeSlug}/marketing/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(
      payload?.error?.message ?? "No se pudo ejecutar la operación.",
    );
  }
  return payload as MarketingWorkspacePayload;
}

/**
 * `#050` Marketing Command Center (`/stores/[storeSlug]/marketing`).
 */
export function MarketingHubView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const { store, summary } = initialData;

  const quickCards = [
    {
      title: "Cupones de descuento",
      metric: `${summary.activeCouponsCount} activos · ${summary.totalCouponRedemptions} canjes`,
      description:
        "Códigos porcentuales o de monto fijo en moneda local con vigencia y tope de usos.",
      href: `/stores/${store.slug}/marketing/coupons`,
      icon: Tag,
    },
    {
      title: "Promociones automáticas",
      metric: `${summary.activePromotionsCount} reglas activas`,
      description:
        "Descuentos por volumen, envío gratis promocional y beneficios automáticos en bolsa.",
      href: `/stores/${store.slug}/marketing/promotions`,
      icon: Sparkles,
    },
    {
      title: "Carritos abandonados",
      metric: `${summary.openAbandonedCartsCount} por recuperar (${summary.recoverableCartValueFormatted})`,
      description:
        "Detecta checkouts inconclusos y dispara recordatorios directos de recuperación.",
      href: `/stores/${store.slug}/marketing/abandoned-carts`,
      icon: ShoppingCart,
    },
    {
      title: "Campañas y comunicaciones",
      metric: `${summary.sentCampaignsCount} campañas enviadas`,
      description:
        "Comunicaciones dirigidas a segmentos VIP, recurrentes o compradores inactivos.",
      href: `/stores/${store.slug}/marketing/campaigns`,
      icon: Mail,
    },
    {
      title: "Programa de fidelización",
      metric: `${summary.totalLoyaltyPointsIssued.toLocaleString("es-419")} pts emitidos`,
      description:
        "Reglas de acumulación y canje de puntos para incentivar segunda y tercera compra.",
      href: `/stores/${store.slug}/marketing/loyalty`,
      icon: Award,
    },
    {
      title: "Segmentos y reseñas",
      metric: `${summary.pendingReviewsCount} reseñas pendientes`,
      description:
        "Clasificación dinámica de cartera y moderación de opiniones verificadas.",
      href: `/stores/${store.slug}/customers/segments`,
      icon: Megaphone,
    },
  ] as const;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={store.slug} active="hub" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Centro de marketing y retención
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Orquesta incentivos, recuperación de ventas y lealtad para{" "}
              <strong className="text-white">{store.name}</strong> en moneda{" "}
              {store.currencyCode}.
            </p>
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Cupones activos"
            value={String(summary.activeCouponsCount)}
            deltaText={`${summary.totalCouponRedemptions} canjes acumulados`}
            trend="positive"
            icon={<Tag className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Valor recuperable"
            value={summary.recoverableCartValueFormatted}
            deltaText={`${summary.openAbandonedCartsCount} bolsas abiertas`}
            trend="neutral"
            icon={<ShoppingCart className="size-5" />}
            iconTone="peach"
          />
          <SplitKpiCard
            label="Campañas despachadas"
            value={String(summary.sentCampaignsCount)}
            deltaText={`${summary.activePromotionsCount} promociones automáticas`}
            trend="positive"
            icon={<Send className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Puntos de lealtad"
            value={summary.totalLoyaltyPointsIssued.toLocaleString("es-419")}
            deltaText={
              initialData.loyalty.isEnabled
                ? "Programa activo"
                : "Programa en pausa"
            }
            trend="positive"
            icon={<Gift className="size-5" />}
            iconTone="teal"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {quickCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="split-card split-card-interactive p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                    <Icon className="size-5" />
                  </span>
                  <ArrowUpRight className="size-4 text-[var(--text-muted)]" />
                </div>
                <div>
                  <h2 className="text-[16.5px] font-bold text-[var(--text-primary)]">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    {card.description}
                  </p>
                </div>
              </div>
              <p className="border-t border-[var(--border-color)] pt-3 font-mono-tech text-[12px] font-semibold text-[var(--accent-teal-text)] tabular-nums">
                {card.metric}
              </p>
            </Link>
          );
        })}
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#051` Discount Coupons Manager (`/stores/[storeSlug]/marketing/coupons`).
 */
export function StoreCouponsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] =
    useState<CouponDiscountType>("PERCENTAGE");
  const [rawVal, setRawVal] = useState("15");
  const [minOrderMinor, setMinOrderMinor] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [busy, setBusy] = useState(false);

  const canWrite = data.role !== "STAFF";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const numericVal = Math.max(1, Number(rawVal) || 1);
      const discountValue =
        discountType === "PERCENTAGE"
          ? Math.min(10000, Math.round(numericVal * 100))
          : Math.round(numericVal);

      const updated = await postMarketingAction(data.store.slug, {
        action: "CREATE_COUPON",
        payload: {
          code: code.trim().toUpperCase(),
          description,
          discountType,
          discountValue,
          minOrderMinor: Math.max(0, Number(minOrderMinor) || 0),
          maxUses: maxUses.trim() ? Math.max(1, Number(maxUses)) : null,
        },
      });
      setData(updated);
      setCode("");
      setDescription("");
      toast.success("Cupón promocional creado");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear cupón.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(couponId: string, isActive: boolean) {
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const updated = await postMarketingAction(data.store.slug, {
        action: "TOGGLE_COUPON",
        couponId,
        payload: { isActive },
      });
      setData(updated);
      toast.success(isActive ? "Cupón activado" : "Cupón pausado");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={data.store.slug} active="coupons" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Cupones de descuento (`#051`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Códigos únicos por comercio calculados en unidades menores enteras ({data.store.currencyCode}).
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Cupones registrados ({data.coupons.length})
            </h2>
          </div>

          {data.coupons.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Aún no has creado códigos promocionales en esta tienda.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {data.coupons.map((c) => (
                <li
                  key={c.id}
                  className="px-6 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[14px] font-bold text-[var(--text-primary)]">
                        {c.code}
                      </span>
                      <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                        {c.discountLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] tabular-nums">
                      Mínimo: {c.minOrderFormatted} · Canjes: {c.usedCount}
                      {c.maxUses ? ` / ${c.maxUses}` : " (ilimitados)"}
                    </p>
                  </div>

                  {canWrite ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggle(c.id, !c.isActive)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer",
                        c.isActive
                          ? "border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)]"
                          : "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)]",
                      )}
                    >
                      {c.isActive ? "Pausar" : "Activar"}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleCreate}
          className="split-card lg:col-span-5 p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="text-[16px] font-bold text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3">
            Emitir nuevo cupón
          </h2>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cpn-code"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Código promocional *
            </label>
            <input
              id="cpn-code"
              type="text"
              required
              disabled={!canWrite || busy}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="BIENVENIDA15"
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="cpn-type"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Tipo de descuento
              </label>
              <select
                id="cpn-type"
                disabled={!canWrite || busy}
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as CouponDiscountType)
                }
                className="studio-control h-11 rounded-xl px-3 text-[13px] text-[var(--text-primary)]"
              >
                <option value="PERCENTAGE">Porcentaje (%)</option>
                <option value="FIXED_AMOUNT">
                  Monto fijo (unidades menores)
                </option>
              </select>
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="cpn-val"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                {discountType === "PERCENTAGE"
                  ? "Porcentaje (1-100)"
                  : "Valor menor"}
              </label>
              <input
                id="cpn-val"
                type="number"
                min={1}
                required
                disabled={!canWrite || busy}
                value={rawVal}
                onChange={(e) => setRawVal(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="cpn-min"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Compra mínima (menor)
              </label>
              <input
                id="cpn-min"
                type="number"
                min={0}
                disabled={!canWrite || busy}
                value={minOrderMinor}
                onChange={(e) => setMinOrderMinor(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
              />
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="cpn-max"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Límite de usos (opcional)
              </label>
              <input
                id="cpn-max"
                type="number"
                min={1}
                disabled={!canWrite || busy}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Ilimitado"
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cpn-desc"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Nota interna
            </label>
            <input
              id="cpn-desc"
              type="text"
              disabled={!canWrite || busy}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Campaña lanzamiento colección..."
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={!canWrite || busy}
            className="obsidian-pressable mt-1 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>Crear cupón</span>
          </button>
        </form>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#052` Automatic Promotions (`/stores/[storeSlug]/marketing/promotions`).
 */
export function StorePromotionsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [ruleType, setRuleType] = useState<PromotionRuleType>(
    "MIN_SUBTOTAL_PERCENT",
  );
  const [thresholdValue, setThresholdValue] = useState("10000");
  const [rewardPct, setRewardPct] = useState("10");
  const [busy, setBusy] = useState(false);

  const canWrite = data.role !== "STAFF";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const updated = await postMarketingAction(data.store.slug, {
        action: "CREATE_PROMOTION",
        payload: {
          name,
          ruleType,
          thresholdValue: Math.max(0, Number(thresholdValue) || 0),
          rewardValue:
            ruleType === "FREE_SHIPPING_THRESHOLD"
              ? 0
              : Math.min(10000, Math.round((Number(rewardPct) || 5) * 100)),
        },
      });
      setData(updated);
      setName("");
      toast.success("Regla promocional automática activada");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear regla.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={data.store.slug} active="promotions" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Promociones automáticas (`#052`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Beneficios aplicados sin código al alcanzar monto mínimo o volumen de piezas en el carrito.
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Reglas configuradas ({data.promotions.length})
            </h2>
          </div>

          {data.promotions.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Sin promociones automáticas activas.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {data.promotions.map((p) => (
                <li
                  key={p.id}
                  className="px-6 py-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                      {p.summaryLabel}
                    </p>
                  </div>
                  {canWrite ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const next = await postMarketingAction(
                            data.store.slug,
                            {
                              action: "TOGGLE_PROMOTION",
                              promotionId: p.id,
                              payload: { isActive: !p.isActive },
                            },
                          );
                          setData(next);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="rounded-full border border-[var(--border-strong)] px-3.5 py-1 text-[12px] font-semibold cursor-pointer"
                    >
                      {p.isActive ? "Activa (Pausar)" : "Pausada (Activar)"}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleCreate}
          className="split-card lg:col-span-5 p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="text-[16px] font-bold text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3">
            Nueva promoción automática
          </h2>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="prm-name"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Nombre de la regla *
            </label>
            <input
              id="prm-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. 10% comprando 3 o más piezas"
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="prm-type"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Condición disparadora
            </label>
            <select
              id="prm-type"
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as PromotionRuleType)}
              className="studio-control h-11 rounded-xl px-3 text-[13px] text-[var(--text-primary)]"
            >
              <option value="MIN_SUBTOTAL_PERCENT">
                Porcentaje al superar subtotal mínimo
              </option>
              <option value="VOLUME_QUANTITY_PERCENT">
                Porcentaje por volumen de unidades
              </option>
              <option value="FREE_SHIPPING_THRESHOLD">
                Envío gratis desde subtotal mínimo
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="prm-thresh"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                {ruleType === "VOLUME_QUANTITY_PERCENT"
                  ? "Unidades mínimas"
                  : "Subtotal (menor)"}
              </label>
              <input
                id="prm-thresh"
                type="number"
                min={1}
                value={thresholdValue}
                onChange={(e) => setThresholdValue(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
              />
            </div>

            {ruleType !== "FREE_SHIPPING_THRESHOLD" ? (
              <div className="studio-field flex flex-col gap-1.5">
                <label
                  htmlFor="prm-reward"
                  className="text-[12px] font-semibold text-[var(--text-primary)]"
                >
                  Descuento (%)
                </label>
                <input
                  id="prm-reward"
                  type="number"
                  min={1}
                  max={100}
                  value={rewardPct}
                  onChange={(e) => setRewardPct(e.target.value)}
                  className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
                />
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={!canWrite || busy}
            className="obsidian-pressable mt-1 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>Activar regla</span>
          </button>
        </form>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#053` Abandoned Carts Recovery (`/stores/[storeSlug]/marketing/abandoned-carts`).
 */
export function AbandonedCartsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const canWrite = data.role !== "STAFF";

  async function handleReminder(cartId: string, email: string) {
    if (!canWrite || sendingId) return;
    setSendingId(cartId);
    try {
      const updated = await postMarketingAction(data.store.slug, {
        action: "SEND_CART_REMINDER",
        cartId,
      });
      setData(updated);
      toast.success(`Recordatorio enviado a ${email}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al enviar.");
    } finally {
      setSendingId(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={data.store.slug} active="abandoned" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Recuperación de carritos abandonados (`#053`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Valor potencial detectado:{" "}
              <strong className="text-white tabular-nums">
                {data.summary.recoverableCartValueFormatted}
              </strong>{" "}
              en {data.summary.openAbandonedCartsCount} sesiones inconclusas.
            </p>
          </div>
        </div>
      }
    >
      <section className="split-card overflow-hidden">
        {data.abandonedCarts.length === 0 ? (
          <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
            No hay carritos abandonados registrados en este momento.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-6 py-3.5">Comprador</th>
                  <th className="px-4 py-3.5">Piezas</th>
                  <th className="px-4 py-3.5">Valor estimado</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-6 py-3.5 text-right">Recuperación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {data.abandonedCarts.map((cart) => (
                  <tr key={cart.id}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {cart.buyerName}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {cart.buyerEmail}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono-tech tabular-nums">
                      {cart.itemsCount} uds.
                    </td>
                    <td className="px-4 py-4 font-bold tabular-nums">
                      {cart.cartValueFormatted}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                          cart.recoveryStatus === "REMINDER_SENT"
                            ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                            : "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
                        )}
                      >
                        {cart.recoveryStatus === "REMINDER_SENT"
                          ? "Recordatorio enviado"
                          : "Pendiente de aviso"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canWrite ? (
                        <button
                          type="button"
                          disabled={sendingId === cart.id}
                          onClick={() =>
                            handleReminder(cart.id, cart.buyerEmail)
                          }
                          className="obsidian-pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
                        >
                          <Send className="size-3" />
                          <span>Enviar recordatorio</span>
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </SplitPageFrame>
  );
}

/**
 * `#054` Segmented Customer Campaigns (`/stores/[storeSlug]/marketing/campaigns`).
 */
export function StoreCampaignsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [targetSegment, setTargetSegment] =
    useState<CustomerSegmentCode>("ALL_CUSTOMERS");
  const [subject, setSubject] = useState("");
  const [bodyPreview, setBodyPreview] = useState("");
  const [busy, setBusy] = useState(false);

  const canWrite = data.role !== "STAFF";

  async function handleDispatch(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const updated = await postMarketingAction(data.store.slug, {
        action: "CREATE_CAMPAIGN",
        payload: {
          name,
          targetSegment,
          subject,
          bodyPreview,
          sendNow: true,
        },
      });
      setData(updated);
      setName("");
      setSubject("");
      setBodyPreview("");
      toast.success("Campaña despachada al segmento seleccionado");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al enviar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={data.store.slug} active="campaigns" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Campañas y comunicaciones (`#054`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Envía lanzamientos o beneficios exclusivos a segmentos específicos de tu directorio.
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Historial de campañas ({data.campaigns.length})
            </h2>
          </div>

          {data.campaigns.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Aún no se han enviado campañas desde este comercio.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {data.campaigns.map((c) => (
                <li key={c.id} className="px-6 py-4 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[var(--text-primary)]">
                      {c.name}
                    </p>
                    <span className="rounded-full bg-[var(--accent-green-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-green-text)] tabular-nums">
                      {c.status} · {c.recipientsCount} destinatarios
                    </span>
                  </div>
                  <p className="text-[13px] font-medium text-[var(--text-primary)]">
                    Asunto: {c.subject}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Segmento: {c.targetSegment}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleDispatch}
          className="split-card lg:col-span-5 p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="text-[16px] font-bold text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3">
            Redactar campaña segmentada
          </h2>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cmp-name"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Nombre interno *
            </label>
            <input
              id="cmp-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Preventa Edición Invierno"
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cmp-seg"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Segmento objetivo
            </label>
            <select
              id="cmp-seg"
              value={targetSegment}
              onChange={(e) =>
                setTargetSegment(e.target.value as CustomerSegmentCode)
              }
              className="studio-control h-11 rounded-xl px-3 text-[13px] text-[var(--text-primary)]"
            >
              <option value="ALL_CUSTOMERS">Todos los clientes</option>
              <option value="VIP">Clientes VIP</option>
              <option value="REPEAT">Compradores recurrentes</option>
              <option value="FIRST_TIME">Primera compra</option>
              <option value="AT_RISK">En riesgo (+45 días)</option>
            </select>
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cmp-subj"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Asunto del mensaje *
            </label>
            <input
              id="cmp-subj"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Acceso anticipado para clientes de la marca"
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="cmp-body"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Contenido *
            </label>
            <textarea
              id="cmp-body"
              rows={3}
              required
              value={bodyPreview}
              onChange={(e) => setBodyPreview(e.target.value)}
              placeholder="Escribe el comunicado comercial..."
              className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={!canWrite || busy}
            className="obsidian-pressable mt-1 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Send className="size-3.5" />
            <span>Despachar campaña</span>
          </button>
        </form>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#055` Loyalty Program Rules & Balances (`/stores/[storeSlug]/marketing/loyalty`).
 */
export function StoreLoyaltyView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [isEnabled, setIsEnabled] = useState(initialData.loyalty.isEnabled);
  const [pointsPerUnit, setPointsPerUnit] = useState(
    String(initialData.loyalty.pointsPerUnit),
  );
  const [unitAmountMinor, setUnitAmountMinor] = useState(
    String(initialData.loyalty.unitAmountMinor),
  );
  const [redemptionPointsStep, setRedemptionPointsStep] = useState(
    String(initialData.loyalty.redemptionPointsStep),
  );
  const [redemptionDiscountMinor, setRedemptionDiscountMinor] = useState(
    String(initialData.loyalty.redemptionDiscountMinor),
  );
  const [busy, setBusy] = useState(false);

  const canWrite = data.role !== "STAFF";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const updated = await postMarketingAction(data.store.slug, {
        action: "UPDATE_LOYALTY",
        payload: {
          isEnabled,
          pointsPerUnit: Math.max(1, Number(pointsPerUnit) || 1),
          unitAmountMinor: Math.max(1, Number(unitAmountMinor) || 100),
          redemptionPointsStep: Math.max(10, Number(redemptionPointsStep) || 100),
          redemptionDiscountMinor: Math.max(
            1,
            Number(redemptionDiscountMinor) || 500,
          ),
        },
      });
      setData(updated);
      toast.success("Reglas del programa de fidelización guardadas");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <MarketingSubnav storeSlug={data.store.slug} active="loyalty" />
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Programa de fidelización (`#055`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Recompensa recompras otorgando{" "}
              <strong className="text-white tabular-nums">
                {data.loyalty.pointsPerUnit} punto(s)
              </strong>{" "}
              por cada {data.loyalty.unitAmountFormatted} pagados.
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="split-card lg:col-span-6 p-6 flex flex-col gap-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Reglas de acumulación y canje
            </h2>
            <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
                className="size-4 rounded accent-[var(--accent-teal)]"
              />
              <span>Programa habilitado</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="loy-pts"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Puntos otorgados
              </label>
              <input
                id="loy-pts"
                type="number"
                min={1}
                value={pointsPerUnit}
                onChange={(e) => setPointsPerUnit(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
              />
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="loy-unit"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Por cada gasto (menor)
              </label>
              <input
                id="loy-unit"
                type="number"
                min={1}
                value={unitAmountMinor}
                onChange={(e) => setUnitAmountMinor(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="loy-step"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Tramo de puntos a canjear
              </label>
              <input
                id="loy-step"
                type="number"
                min={10}
                value={redemptionPointsStep}
                onChange={(e) => setRedemptionPointsStep(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
              />
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="loy-disc"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Equivalencia (menor)
              </label>
              <input
                id="loy-disc"
                type="number"
                min={1}
                value={redemptionDiscountMinor}
                onChange={(e) => setRedemptionDiscountMinor(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!canWrite || busy}
            className="obsidian-pressable mt-1 inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            Guardar configuración de puntos
          </button>
        </form>

        <section className="split-card lg:col-span-6 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Balances de clientes ({data.loyalty.topMembers.length})
            </h2>
          </div>

          {data.loyalty.topMembers.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Los compradores acumularán puntos con sus próximas compras confirmadas.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)] text-[13px]">
              {data.loyalty.topMembers.map((m) => (
                <li
                  key={m.id}
                  className="px-6 py-3.5 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {m.fullName}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {m.email} · {m.ordersCount} pedidos
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 font-mono-tech text-[12px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                    {m.loyaltyPointsBalance} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
