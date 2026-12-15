"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Layers,
  Percent,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { B2bMerchantWorkspaceView } from "@/modules/b2b/b2b-wholesale.service";
import type {
  B2bCompanyApprovalStatus,
  B2bPaymentTerms,
} from "@/shared/db/schema";
import { CURRENCY_CATALOG } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

async function postB2bAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<B2bMerchantWorkspaceView> {
  const res = await fetch(`/api/stores/${storeSlug}/b2b`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(
      json.error?.message ?? "No se pudo procesar la operación B2B.",
    );
  }
  return json.workspace;
}

function majorToMinor(majorInput: string, minorUnits: 0 | 2): number {
  const parsed = Number(majorInput);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 10 ** minorUnits);
}

function B2bNavBar({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: "companies" | "price-lists" | "quotes" | "approvals";
}) {
  const tabs = [
    { id: "companies", label: "Cuentas Empresariales", href: `/stores/${storeSlug}/b2b` },
    {
      id: "price-lists",
      label: "Listas y Volumen",
      href: `/stores/${storeSlug}/b2b/price-lists`,
    },
    { id: "quotes", label: "Cotizaciones (RFQ)", href: `/stores/${storeSlug}/b2b/quotes` },
    {
      id: "approvals",
      label: "Flujos de Aprobación",
      href: `/stores/${storeSlug}/b2b/approvals`,
    },
  ] as const;

  return (
    <nav
      aria-label="Subnavegación B2B Mayorista"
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
        href={`/s/${storeSlug}/wholesale`}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0787A4] hover:underline"
      >
        Ver portal mayorista público
        <ArrowRight className="size-3.5" />
      </Link>
    </nav>
  );
}

function PlanUpgradeBanner({
  storeSlug,
  b2bEligible,
}: {
  storeSlug: string;
  b2bEligible: boolean;
}) {
  if (b2bEligible) return null;
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-[16px] border border-[#E97870]/40 bg-[#FCECEB] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[13.5px] font-bold text-[#171B1D]">
          Plan Professional o Enterprise requerido para activar B2B Mayorista
        </p>
        <p className="text-[12.5px] text-[#5B6468]">
          Actualiza tu suscripción para aprobar cuentas empresariales, emitir listas por volumen y operar líneas de crédito NET-30.
        </p>
      </div>
      <Link
        href={`/stores/${storeSlug}/billing/plans`}
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#161A1C] px-4 text-[12.5px] font-semibold text-white"
      >
        Actualizar plan
      </Link>
    </div>
  );
}

function ObsidianB2bFrame({
  eyebrow,
  title,
  subtitle,
  kpis,
  storeSlug,
  activeTab,
  b2bEligible,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  kpis: readonly SplitKpiCardProps[];
  storeSlug: string;
  activeTab: "companies" | "price-lists" | "quotes" | "approvals";
  b2bEligible: boolean;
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
      <B2bNavBar storeSlug={storeSlug} active={activeTab} />
      <PlanUpgradeBanner storeSlug={storeSlug} b2bEligible={b2bEligible} />
      {children}
    </SplitPageFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* B2B-01: Cuentas empresariales y cupo de crédito (/b2b)                     */
/* -------------------------------------------------------------------------- */
export function StoreB2bCompaniesView({
  initialData,
}: {
  initialData: B2bMerchantWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [priceListId, setPriceListId] = useState(data.priceLists[0]?.id ?? "");
  const [creditMajor, setCreditMajor] = useState("5000");
  const [thresholdMajor, setThresholdMajor] = useState("1000");
  const [busy, setBusy] = useState(false);

  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "UPSERT_COMPANY",
        companyName,
        taxId,
        contactName,
        contactEmail,
        priceListId: priceListId || null,
        creditLimitMinor: majorToMinor(creditMajor, minorUnits),
        orderApprovalThresholdMinor: majorToMinor(thresholdMajor, minorUnits),
        approvalStatus: "APPROVED",
        requiresOrderApproval: true,
      });
      setData(next);
      setCompanyName("");
      setTaxId("");
      setContactName("");
      setContactEmail("");
      toast.success("Cuenta empresarial mayorista habilitada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear cuenta.");
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(
    companyId: string,
    approvalStatus: B2bCompanyApprovalStatus,
    currentCreditMinor: number,
    assignedListId: string | null,
  ) {
    setBusy(true);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "UPSERT_COMPANY",
        companyId,
        approvalStatus,
        creditLimitMinor: currentCreditMinor,
        priceListId: assignedListId,
      });
      setData(next);
      toast.success(`Estado actualizado a ${approvalStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianB2bFrame
      eyebrow="Fase 3 · Comercio Mayorista B2B"
      title="Cuentas empresariales y crédito corporativo"
      subtitle="Verifica empresas compradoras, asigna listas mayoristas y controla cupos de crédito NET-30."
      storeSlug={data.store.slug}
      activeTab="companies"
      b2bEligible={data.store.b2bEligible}
      kpis={[
        {
          label: "Empresas registradas",
          value: String(data.companies.length),
          icon: <Building2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Cuentas aprobadas",
          value: String(
            data.companies.filter((c) => c.approvalStatus === "APPROVED").length,
          ),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Solicitudes pendientes",
          value: String(
            data.companies.filter((c) => c.approvalStatus === "PENDING").length,
          ),
          icon: <ClipboardCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Listas activas",
          value: String(data.priceLists.length),
          icon: <CreditCard className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleCreateCompany}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Alta directa de cuenta corporativa
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Razón social (ej. Grupo Andino SAS)"
              required
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <input
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="NIT / RUT / RFC / Tax ID"
              required
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
            />
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Responsable de compras"
              required
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="compras@empresa.com"
              required
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <select
              value={priceListId}
              onChange={(e) => setPriceListId(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="">Sin lista asignada aún</option>
              {data.priceLists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.paymentTerms})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                value={creditMajor}
                onChange={(e) => setCreditMajor(e.target.value)}
                placeholder={`Cupo (${data.store.currencyCode})`}
                className="h-10 w-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
              <input
                type="number"
                min="0"
                value={thresholdMajor}
                onChange={(e) => setThresholdMajor(e.target.value)}
                placeholder="Umbral aprobación"
                className="h-10 w-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#161A1C] px-5 py-2 text-[13px] font-semibold text-white transition-transform active:scale-[0.98]"
          >
            Habilitar cuenta empresarial
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.companies.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-[var(--text-muted)]">
              Aún no hay cuentas empresariales registradas en esta tienda.
            </p>
          ) : (
            data.companies.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <p className="text-[15px] font-bold text-[var(--text-primary)]">
                    {c.companyName}{" "}
                    <span className="font-mono text-[12px] font-normal text-[var(--text-muted)]">
                      ({c.taxId})
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {c.contactName} · {c.contactEmail} · Lista:{" "}
                    <strong>{c.priceListName ?? "Estándar"}</strong>
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                    Crédito disponible: {c.creditAvailableFormatted} de{" "}
                    {c.creditLimitFormatted} · Umbral aprobación:{" "}
                    {c.thresholdFormatted}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={c.approvalStatus}
                    disabled={busy}
                    onChange={(e) =>
                      handleStatusChange(
                        c.id,
                        e.target.value as B2bCompanyApprovalStatus,
                        c.creditLimitMinor,
                        c.priceListId,
                      )
                    }
                    className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12.5px] font-semibold"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianB2bFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* B2B-02: Listas de precios mayoristas y escalas por volumen                 */
/* -------------------------------------------------------------------------- */
export function StoreB2bPriceListsView({
  initialData,
}: {
  initialData: B2bMerchantWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("15");
  const [minOrderMajor, setMinOrderMajor] = useState("250");
  const [paymentTerms, setPaymentTerms] = useState<B2bPaymentTerms>("NET_30");

  const [tierListId, setTierListId] = useState(data.priceLists[0]?.id ?? "");
  const [tierVariantId, setTierVariantId] = useState("");
  const [minQty, setMinQty] = useState("25");
  const [tierDiscountPercent, setTierDiscountPercent] = useState("25");
  const [busy, setBusy] = useState(false);

  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;

  async function handleCreateList(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "CREATE_PRICE_LIST",
        name,
        code,
        discountBasisPoints: Math.round(Number(discountPercent) * 100),
        minOrderAmountMinor: majorToMinor(minOrderMajor, minorUnits),
        paymentTerms,
      });
      setData(next);
      if (!tierListId && next.priceLists[0]) {
        setTierListId(next.priceLists[0].id);
      }
      setName("");
      setCode("");
      toast.success("Lista de precios mayorista creada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear lista.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTier(e: React.FormEvent) {
    e.preventDefault();
    if (!tierListId) return;
    setBusy(true);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "CREATE_VOLUME_TIER",
        priceListId: tierListId,
        variantId: tierVariantId || null,
        minQuantity: Number(minQty),
        discountBasisPoints: Math.round(Number(tierDiscountPercent) * 100),
      });
      setData(next);
      toast.success("Escalón de volumen agregado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear escalón.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianB2bFrame
      eyebrow="Tarifario Corporativo · B2B"
      title="Listas mayoristas y compras por volumen"
      subtitle="Configura descuentos base, pedidos mínimos, plazos NET-15/30/60 y escalas automáticas por cantidad."
      storeSlug={data.store.slug}
      activeTab="price-lists"
      b2bEligible={data.store.b2bEligible}
      kpis={[
        {
          label: "Listas mayoristas",
          value: String(data.priceLists.length),
          icon: <FileSpreadsheet className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Escalas de volumen",
          value: String(data.volumeTiers.length),
          icon: <Layers className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "SKUs elegibles",
          value: String(data.catalogVariants.length),
          icon: <Percent className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Moneda base",
          value: data.store.currencyCode,
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Nueva lista de precios mayorista
          </h2>
          <form onSubmit={handleCreateList} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre (ej. Distribuidor Oro)"
                required
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
              />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Código (ej. DIST-GOLD)"
                required
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                min="0"
                max="90"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="% Dcto"
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
              <input
                type="number"
                min="0"
                value={minOrderMajor}
                onChange={(e) => setMinOrderMajor(e.target.value)}
                placeholder="Mínimo orden"
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
              <select
                value={paymentTerms}
                onChange={(e) =>
                  setPaymentTerms(e.target.value as B2bPaymentTerms)
                }
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12.5px]"
              >
                <option value="PREPAID">PREPAID</option>
                <option value="NET_15">NET_15</option>
                <option value="NET_30">NET_30</option>
                <option value="NET_60">NET_60</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#161A1C] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Crear lista mayorista
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] pt-2">
            {data.priceLists.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[14px] font-bold text-[var(--text-primary)]">
                    {l.name}{" "}
                    <span className="font-mono text-[11.5px] text-[var(--text-muted)]">
                      {l.code}
                    </span>
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                    Base -{(l.discountBasisPoints / 100).toFixed(1)}% · Mínimo{" "}
                    {l.minOrderFormatted} · {l.paymentTerms}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Escalas de descuento por volumen
          </h2>
          <form onSubmit={handleCreateTier} className="space-y-3">
            <select
              value={tierListId}
              onChange={(e) => setTierListId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="">Selecciona lista mayorista...</option>
              {data.priceLists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={tierVariantId}
              onChange={(e) => setTierVariantId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="">Aplicar a todos los SKUs de la lista</option>
              {data.catalogVariants.map((v) => (
                <option key={v.variantId} value={v.variantId}>
                  {v.label} ({v.retailPriceFormatted})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min="2"
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                placeholder="Desde N unidades"
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
              <input
                type="number"
                min="1"
                max="95"
                value={tierDiscountPercent}
                onChange={(e) => setTierDiscountPercent(e.target.value)}
                placeholder="% Descuento volumen"
                className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !tierListId}
              className="rounded-xl bg-[#0787A4] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Agregar escalón de volumen
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] pt-2">
            {data.volumeTiers.map((t) => (
              <div key={t.id} className="py-2.5 text-[12.5px]">
                <p className="font-semibold text-[var(--text-primary)]">
                  {t.priceListName} · Desde {t.minQuantity}+ uds →{" "}
                  {t.unitPriceFormatted ??
                    `-${(t.discountBasisPoints / 100).toFixed(1)}%`}
                </p>
                <p className="text-[var(--text-muted)]">{t.variantLabel}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ObsidianB2bFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* B2B-03: Cotizaciones (RFQ) y negociación mayorista                         */
/* -------------------------------------------------------------------------- */
export function StoreB2bQuotesView({
  initialData,
}: {
  initialData: B2bMerchantWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [customTotals, setCustomTotals] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const minorUnits = CURRENCY_CATALOG[data.store.currencyCode].minorUnits;

  async function handleQuote(quoteId: string) {
    const val = customTotals[quoteId];
    if (!val) return;
    setBusyId(quoteId);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "QUOTE_RFQ",
        quoteId,
        wholesaleTotalMinor: majorToMinor(val, minorUnits),
      });
      setData(next);
      toast.success("Oferta mayorista actualizada en la RFQ.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cotizar.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ObsidianB2bFrame
      eyebrow="Negociación Comercial · RFQ"
      title="Solicitudes de cotización (RFQ)"
      subtitle="Revisa pedidos por volumen enviados desde el portal mayorista y emite ofertas personalizadas."
      storeSlug={data.store.slug}
      activeTab="quotes"
      b2bEligible={data.store.b2bEligible}
      kpis={[
        {
          label: "Total RFQs",
          value: String(data.quotes.length),
          icon: <FileSpreadsheet className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Recibidas",
          value: String(data.quotes.filter((q) => q.status === "SUBMITTED").length),
          icon: <Layers className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Cotizadas",
          value: String(data.quotes.filter((q) => q.status === "QUOTED").length),
          icon: <Percent className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Aprobadas",
          value: String(data.quotes.filter((q) => q.status === "APPROVED").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {data.quotes.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            No se han recibido solicitudes de cotización (RFQ) todavía.
          </p>
        ) : (
          data.quotes.map((q) => (
            <div key={q.id} className="py-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-[13.5px] font-bold text-[var(--text-primary)]">
                    {q.quoteNumber} · {q.companyName}
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    Solicitante: {q.requesterName} ({q.requesterEmail}) · Plazo:{" "}
                    <strong>{q.paymentTerms}</strong>
                  </p>
                </div>
                <span className="rounded-full bg-[#E5F4F6] px-3 py-1 font-mono text-[11.5px] font-semibold text-[#0787A4]">
                  {q.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-main)] p-3 text-[12.5px] tabular-nums">
                <span>
                  Retail referencia: <strong>{q.retailSubtotalFormatted}</strong> →
                  Total mayorista: <strong>{q.wholesaleTotalFormatted}</strong> (
                  {q.items.length} líneas)
                </span>
                {q.status !== "APPROVED" && q.status !== "REJECTED" && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={customTotals[q.id] ?? ""}
                      onChange={(e) =>
                        setCustomTotals((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder={`Nuevo total (${q.currencyCode})`}
                      className="h-8 w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-[12px]"
                    />
                    <button
                      type="button"
                      disabled={busyId === q.id}
                      onClick={() => handleQuote(q.id)}
                      className="rounded-lg bg-[#161A1C] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Emitir oferta
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </ObsidianB2bFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* B2B-04: Flujos de aprobación corporativa                                   */
/* -------------------------------------------------------------------------- */
export function StoreB2bApprovalsView({
  initialData,
}: {
  initialData: B2bMerchantWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busyId, setBusyId] = useState<string | null>(null);

  const actionableQuotes = data.quotes.filter(
    (q) =>
      q.status === "PENDING_APPROVAL" ||
      q.status === "QUOTED" ||
      q.status === "SUBMITTED",
  );

  async function handleDecision(quoteId: string, decision: "APPROVE" | "REJECT") {
    setBusyId(quoteId);
    try {
      const next = await postB2bAction(data.store.slug, {
        action: "DECIDE_RFQ",
        quoteId,
        decision,
      });
      setData(next);
      toast.success(
        decision === "APPROVE"
          ? "Orden mayorista aprobada y cupo actualizado."
          : "Cotización rechazada.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo procesar.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ObsidianB2bFrame
      eyebrow="Control Financiero B2B · Aprobaciones"
      title="Flujos de aprobación de órdenes corporativas"
      subtitle="Valida umbrales de autorización, mínimos de compra por lista y disponibilidad de cupo NET-30."
      storeSlug={data.store.slug}
      activeTab="approvals"
      b2bEligible={data.store.b2bEligible}
      kpis={[
        {
          label: "En cola de aprobación",
          value: String(actionableQuotes.length),
          icon: <ClipboardCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Aprobadas históricas",
          value: String(data.quotes.filter((q) => q.status === "APPROVED").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Rechazadas",
          value: String(data.quotes.filter((q) => q.status === "REJECTED").length),
          icon: <XCircle className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Cuentas con regla activa",
          value: String(
            data.companies.filter((c) => c.requiresOrderApproval).length,
          ),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {actionableQuotes.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            No hay órdenes ni cotizaciones pendientes de aprobación en este momento.
          </p>
        ) : (
          actionableQuotes.map((q) => (
            <div
              key={q.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono text-[14px] font-bold text-[var(--text-primary)]">
                  {q.quoteNumber} · {q.companyName}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                  Importe mayorista: <strong>{q.wholesaleTotalFormatted}</strong> ·
                  Condición: {q.paymentTerms} · Estado: {q.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === q.id}
                  onClick={() => handleDecision(q.id, "APPROVE")}
                  className="rounded-xl bg-[#0787A4] px-4 py-1.5 text-[12.5px] font-semibold text-white"
                >
                  Aprobar orden
                </button>
                <button
                  type="button"
                  disabled={busyId === q.id}
                  onClick={() => handleDecision(q.id, "REJECT")}
                  className="rounded-xl bg-[#FCECEB] px-4 py-1.5 text-[12.5px] font-semibold text-[#E97870]"
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </ObsidianB2bFrame>
  );
}
