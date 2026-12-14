"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  DollarSign,
  Download,
  FileText,
  Globe,
  Plus,
  TrendingUp,
  Webhook,
} from "lucide-react";
import { toast } from "sonner";
import type { SaasCmsEntryView } from "@/modules/commercial/cms.service";
import type {
  SuperadminFinanceReportsWorkspace,
  SuperadminTransactionsWorkspace,
} from "@/modules/superadmin/saas-finance.service";
import type {
  SaasCmsEntryStatus,
  SaasCmsEntryType,
  SaasInvoiceStatus,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

/**
 * `#123` Global SaaS Billing Transactions & Webhook Events Ledger (`/admin/transactions`).
 */
export function SuperadminTransactionsView({
  data,
}: {
  data: SuperadminTransactionsWorkspace;
}) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | SaasInvoiceStatus>(
    "ALL",
  );

  const filteredTx = useMemo(
    () =>
      statusFilter === "ALL"
        ? data.transactions
        : data.transactions.filter((tx) => tx.status === statusFilter),
    [data.transactions, statusFilter],
  );

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Transacciones SaaS y registro de webhooks
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Auditoría global de cobros recurrentes en USD, intentos en mora y eventos idempotentes de pasarela.
            </p>
          </div>
          <Link
            href="/admin/finance-reports"
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D]"
          >
            <span>Ver informes financieros</span>
            <ArrowUpRight className="size-3.5 text-[#0787A4]" />
          </Link>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Recaudado USD"
            value={data.summary.collectedUsdFormatted}
            deltaText={`${data.summary.paidInvoicesCount} cobros exitosos`}
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Intentos totales"
            value={String(data.summary.totalInvoicesCount)}
            deltaText="Facturas SaaS emitidas"
            trend="neutral"
            icon={<Activity className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="En mora / fallidos"
            value={String(data.summary.failedOrPastDueCount)}
            deltaText="Período de gracia 7d"
            trend={
              data.summary.failedOrPastDueCount > 0 ? "negative" : "positive"
            }
            icon={<AlertTriangle className="size-5" />}
            iconTone="coral"
          />
          <SplitKpiCard
            label="Webhooks conciliados"
            value={String(data.summary.processedWebhooksCount)}
            deltaText="Registro idempotente"
            trend="positive"
            icon={<Webhook className="size-5" />}
            iconTone="peach"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Libro de intentos de cobro SaaS
            </h2>

            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1 text-[12px]">
              {(
                [
                  { key: "ALL", label: "Todos" },
                  { key: "PAID", label: "Pagados" },
                  { key: "PAST_DUE", label: "En mora" },
                  { key: "VOID", label: "Anulados" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "rounded-full px-3 py-1 transition-colors cursor-pointer",
                    statusFilter === tab.key
                      ? "bg-[#161A1C] text-white font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTx.length === 0 ? (
            <p className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 text-[13px] text-[var(--text-secondary)]">
              No existen transacciones registradas bajo este filtro.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <th className="pb-3 pr-3">Comprobante</th>
                    <th className="pb-3 px-2">Comercio / Plan</th>
                    <th className="pb-3 px-2">Pasarela</th>
                    <th className="pb-3 px-2">Estado</th>
                    <th className="pb-3 pl-2 text-right">Importe USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 pr-3 font-mono-tech font-semibold text-[var(--text-primary)] tabular-nums">
                        {tx.invoiceNumber}
                      </td>
                      <td className="py-3 px-2">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {tx.storeName}
                        </p>
                        <p className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                          {tx.planTier} · {tx.billingInterval}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-[var(--text-secondary)]">
                        {tx.billingProvider === "STRIPE_BILLING"
                          ? "Stripe Billing"
                          : "Mercado Pago"}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            tx.status === "PAID"
                              ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                              : tx.status === "PAST_DUE"
                                ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                          )}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3 pl-2 text-right font-bold text-[var(--text-primary)] tabular-nums">
                        {tx.amountUsdFormatted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="split-card p-6 lg:col-span-4">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Eventos de webhook recibidos
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Protección contra cobros o activaciones duplicadas por provider_event_id.
          </p>

          {data.webhookEvents.length === 0 ? (
            <p className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[12.5px] text-[var(--text-secondary)]">
              Sin eventos de webhook externos procesados en esta instancia.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-[12.5px]">
              {data.webhookEvents.map((wh) => (
                <li key={wh.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      {wh.providerEventId}
                    </span>
                    <CheckCircle2 className="size-4 text-[var(--accent-teal)]" />
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                    {wh.provider} · {wh.storeName}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#132` Global Commercial SaaS CMS Studio (`/admin/cms`) governing `#007` Case Studies & `#009` Blog.
 */
export function SuperadminCmsView({
  initialEntries,
}: {
  initialEntries: readonly SaasCmsEntryView[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState(initialEntries);
  const [typeFilter, setTypeFilter] = useState<"ALL" | SaasCmsEntryType>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [entryType, setEntryType] = useState<SaasCmsEntryType>("BLOG_POST");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Ingeniería Comercial");
  const [authorName, setAuthorName] = useState("Equipo OBSIDIAN");
  const [excerpt, setExcerpt] = useState("");
  const [bodyMarkdown, setBodyMarkdown] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [countryCode, setCountryCode] = useState("CO");
  const [headlineMetric, setHeadlineMetric] = useState("");
  const [status, setStatus] = useState<SaasCmsEntryStatus>("PUBLISHED");
  const [saving, setSaving] = useState(false);

  const visibleEntries = useMemo(
    () =>
      typeFilter === "ALL"
        ? entries
        : entries.filter((e) => e.entryType === typeFilter),
    [entries, typeFilter],
  );

  function resetFormForNew() {
    setEditingId(null);
    setEntryType("BLOG_POST");
    setTitle("");
    setSlug("");
    setCategory("Ingeniería Comercial");
    setAuthorName("Equipo OBSIDIAN");
    setExcerpt("");
    setBodyMarkdown("");
    setCompanyName("");
    setCountryCode("CO");
    setHeadlineMetric("");
    setStatus("DRAFT");
  }

  function loadEntryIntoEditor(entry: SaasCmsEntryView) {
    setEditingId(entry.id);
    setEntryType(entry.entryType);
    setTitle(entry.title);
    setSlug(entry.slug);
    setCategory(entry.category);
    setAuthorName(entry.authorName);
    setExcerpt(entry.excerpt);
    setBodyMarkdown(entry.bodyMarkdown);
    setCompanyName(entry.companyName ?? "");
    setCountryCode(entry.countryCode ?? "CO");
    setHeadlineMetric(entry.headlineMetric ?? "");
    setStatus(entry.status);
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId ?? undefined,
          entryType,
          slug: slug || undefined,
          title,
          excerpt,
          bodyMarkdown,
          category,
          authorName,
          companyName: entryType === "CASE_STUDY" ? companyName : null,
          countryCode: entryType === "CASE_STUDY" ? countryCode : null,
          headlineMetric: entryType === "CASE_STUDY" ? headlineMetric : null,
          status,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No fue posible guardar la publicación.",
        );
      }
      setEntries(payload.entries);
      toast.success(
        editingId
          ? "Publicación CMS actualizada"
          : "Nueva publicación CMS registrada",
      );
      if (!editingId) resetFormForNew();
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al guardar contenido CMS.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(entry: SaasCmsEntryView) {
    const nextStatus: SaasCmsEntryStatus =
      entry.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId: entry.id, status: nextStatus }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "Error al cambiar visibilidad.",
        );
      }
      setEntries(payload.entries);
      toast.success(
        nextStatus === "PUBLISHED"
          ? "Entrada publicada en el sitio comercial"
          : "Entrada movida a borrador privado",
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo actualizar estado.",
      );
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              CMS editorial del sitio comercial
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Gobierna los artículos del Blog (#009) y los Casos de éxito (#007) con control de borrador y auditoría.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/customers"
              className="rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 py-1.5 text-[12px] font-medium text-white"
            >
              Ver /customers
            </Link>
            <Link
              href="/blog"
              className="rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 py-1.5 text-[12px] font-medium text-white"
            >
              Ver /blog
            </Link>
            <button
              type="button"
              onClick={resetFormForNew}
              className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D] cursor-pointer"
            >
              <Plus className="size-3.5 text-[#0787A4]" />
              <span>Nueva pieza</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-5 lg:col-span-5 flex flex-col gap-4">
          <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1 text-[12px]">
            {(
              [
                { key: "ALL", label: `Todos (${entries.length})` },
                { key: "BLOG_POST", label: "Blog (#009)" },
                { key: "CASE_STUDY", label: "Casos (#007)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={cn(
                  "rounded-full px-3 py-1 transition-colors cursor-pointer",
                  typeFilter === tab.key
                    ? "bg-[#161A1C] text-white font-semibold"
                    : "text-[var(--text-secondary)]",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <ul className="divide-y divide-[var(--border-subtle)]">
            {visibleEntries.map((item) => (
              <li key={item.id} className="py-3.5 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => loadEntryIntoEditor(item)}
                    className="text-left font-semibold text-[13.5px] text-[var(--text-primary)] hover:text-[var(--accent-teal-text)] cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                      item.status === "PUBLISHED"
                        ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                    )}
                  >
                    {item.status === "PUBLISHED" ? "Publicado" : "Borrador"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
                  <span className="font-mono-tech">
                    {item.entryType === "CASE_STUDY" ? "CASO" : "BLOG"} · /{item.slug}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item)}
                    className="font-semibold text-[var(--accent-teal-text)] hover:underline cursor-pointer"
                  >
                    {item.status === "PUBLISHED"
                      ? "Pasar a borrador"
                      : "Publicar ahora"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <form
          onSubmit={handleSaveEntry}
          className="split-card p-6 lg:col-span-7 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {editingId ? "Editar publicación CMS" : "Crear publicación CMS"}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Colección destino</span>
              <select
                aria-label="Colección destino"
                value={entryType}
                onChange={(e) =>
                  setEntryType(e.target.value as SaasCmsEntryType)
                }
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[13px]"
              >
                <option value="BLOG_POST">Artículo de Blog (#009)</option>
                <option value="CASE_STUDY">Caso de éxito (#007)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Estado de publicación</span>
              <select
                aria-label="Estado de publicación"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as SaasCmsEntryStatus)
                }
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[13px]"
              >
                <option value="DRAFT">Borrador privado (DRAFT)</option>
                <option value="PUBLISHED">Publicado en vivo (PUBLISHED)</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Título editorial</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Cómo escalar ventas directas sin comisiones ocultas"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Slug URL (opcional)</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-desde-titulo"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-tech text-[12px]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Categoría</span>
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Autor / Vocero</span>
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[13px]"
              />
            </label>
          </div>

          {entryType === "CASE_STUDY" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <span>Marca / Comercio</span>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Casa Bruma"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[12.5px]"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <span>País ISO (2 letras)</span>
                <input
                  maxLength={2}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono-tech text-[12.5px]"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <span>Métrica de impacto</span>
                <input
                  value={headlineMetric}
                  onChange={(e) => setHeadlineMetric(e.target.value)}
                  placeholder="+184% conversión"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[12.5px]"
                />
              </label>
            </div>
          ) : null}

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Resumen ejecutivo</span>
            <textarea
              required
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Cuerpo editorial (Markdown limpio)</span>
            <textarea
              required
              rows={6}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[13px]"
            />
          </label>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar publicación auditada"}
            </button>
          </div>
        </form>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#137` Executive SaaS Financial Reports (`/admin/finance-reports`).
 */
export function SuperadminFinanceReportsView({
  data,
}: {
  data: SuperadminFinanceReportsWorkspace;
}) {
  const { kpis, tierBreakdown, gmvByCurrency } = data;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Informes financieros de plataforma SaaS
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              MRR neto en USD, ARR anualizado, ARPU, ingreso en riesgo y GMV segregado por moneda ISO 4217.
            </p>
          </div>

          <a
            href="/api/admin/finance-reports/export"
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D]"
          >
            <Download className="size-3.5 text-[#0787A4]" />
            <span>Exportar informe CSV</span>
          </a>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="MRR Neto activo"
            value={kpis.netMrrUsdFormatted}
            deltaText={`ARR proyectado: ${kpis.projectedArrUsdFormatted}`}
            trend="positive"
            icon={<TrendingUp className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="ARPU suscripción paga"
            value={kpis.arpuUsdFormatted}
            deltaText={`${kpis.paidSubscribersCount} tiendas en planes pagos`}
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="MRR en riesgo / mora"
            value={kpis.atRiskMrrUsdFormatted}
            deltaText={`Tasa churn/baja: ${kpis.churnRatePercent}%`}
            trend={kpis.atRiskMrrUsdMinor > 0 ? "negative" : "positive"}
            icon={<AlertTriangle className="size-5" />}
            iconTone="coral"
          />
          <SplitKpiCard
            label="Facturado acumulado"
            value={kpis.collectedLifetimeUsdFormatted}
            deltaText={`${kpis.activeSaasCouponsCount} cupones SaaS activos`}
            trend="neutral"
            icon={<Globe className="size-5" />}
            iconTone="peach"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Composición de MRR por nivel de plan comercial
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Suscripciones anuales normalizadas a su equivalente mensual en USD.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <th className="pb-3 pr-3">Plan</th>
                  <th className="pb-3 px-3 text-right">Activas</th>
                  <th className="pb-3 px-3 text-right">En Trial 14d</th>
                  <th className="pb-3 px-3 text-right">MRR USD</th>
                  <th className="pb-3 pl-3 text-right">% del MRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {tierBreakdown.map((row) => (
                  <tr key={row.tier}>
                    <td className="py-3.5 pr-3 font-bold text-[var(--text-primary)]">
                      {row.label}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold tabular-nums">
                      {row.activeSubscriptionsCount}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tech tabular-nums text-[var(--text-secondary)]">
                      {row.trialingCount}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-[var(--accent-teal-text)] tabular-nums">
                      {row.mrrUsdFormatted}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-mono-tech tabular-nums">
                      {row.shareOfMrrPercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="split-card p-6 lg:col-span-5">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            GMV procesado por comercios (ISO 4217)
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Volumen bruto de pedidos pagados agrupado estrictamente por divisa sin conversiones aproximadas.
          </p>

          {gmvByCurrency.length === 0 ? (
            <p className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Aún no se registran órdenes pagadas en los comercios de la plataforma.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-[var(--border-subtle)] text-[13px]">
              {gmvByCurrency.map((row) => (
                <li
                  key={row.currencyCode}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <span className="font-mono-tech font-bold text-[var(--text-primary)]">
                      {row.currencyCode}
                    </span>
                    <span className="ml-2 text-[12px] text-[var(--text-secondary)]">
                      {row.paidOrdersCount} pedidos pagados
                    </span>
                  </div>
                  <span className="font-bold text-[var(--accent-teal-text)] tabular-nums">
                    {row.gmvFormatted}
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
