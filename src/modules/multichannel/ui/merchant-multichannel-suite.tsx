"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  RefreshCw,
  Share2,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import {
  SALES_CHANNELS_CATALOG,
  type MultichannelWorkspaceView,
} from "@/modules/multichannel/multichannel-public-api.service";
import type {
  SalesChannelCode,
  SalesChannelStatus,
  SupportedPanelLocale,
} from "@/shared/db/schema";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

async function postMultichannelAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<MultichannelWorkspaceView & { syncedProductsCount?: number }> {
  const res = await fetch(`/api/stores/${storeSlug}/multichannel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error en operación multicanal.");
  }
  return {
    ...json.workspace,
    syncedProductsCount: json.syncedProductsCount,
  };
}

function MultichannelSubNav({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: "channels" | "storefronts" | "developers";
}) {
  const tabs = [
    { id: "channels", label: "Canales y Marketplaces", href: `/stores/${storeSlug}/channels` },
    {
      id: "storefronts",
      label: "Multi-storefront",
      href: `/stores/${storeSlug}/channels/storefronts`,
    },
    {
      id: "developers",
      label: "Ecosistema Public API v1",
      href: `/stores/${storeSlug}/channels/developers`,
    },
  ] as const;

  return (
    <nav
      aria-label="Subnavegación Multicanal"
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

function ObsidianMultichannelFrame({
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
  active: "channels" | "storefronts" | "developers";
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
      <MultichannelSubNav storeSlug={storeSlug} active={active} />
      {children}
    </SplitPageFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* MCH-01: Canales Externos y Marketplaces (/channels)                        */
/* -------------------------------------------------------------------------- */
export function StoreMultichannelHubView({
  initialData,
}: {
  initialData: MultichannelWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [channelCode, setChannelCode] =
    useState<SalesChannelCode>("INSTAGRAM_SHOP");
  const [accountHandle, setAccountHandle] = useState("");
  const [status, setStatus] = useState<SalesChannelStatus>("CONNECTED");
  const [busy, setBusy] = useState(false);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postMultichannelAction(data.store.slug, {
        action: "CONNECT_CHANNEL",
        channelCode,
        accountHandle,
        status,
      });
      setData(next);
      setAccountHandle("");
      toast.success(`Canal ${channelCode} conectado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al conectar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSync(code: SalesChannelCode) {
    setBusy(true);
    try {
      const next = await postMultichannelAction(data.store.slug, {
        action: "SYNC_CHANNEL",
        channelCode: code,
      });
      setData(next);
      toast.success(
        `Catálogo sincronizado (${next.syncedProductsCount ?? 0} productos).`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al sincronizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianMultichannelFrame
      eyebrow="Fase 3 · Venta Omnicanal Externa"
      title="Canales de venta y marketplaces"
      subtitle="Sincroniza tu catálogo activo hacia Instagram Shopping, Google Merchant Center, Mercado Libre y Amazon."
      storeSlug={data.store.slug}
      active="channels"
      kpis={[
        {
          label: "Canales conectados",
          value: String(data.channels.length),
          icon: <Share2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Productos publicables",
          value: String(data.activeProductsCount),
          icon: <Layers className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Storefronts activos",
          value: String(data.storefronts.filter((s) => s.isActive).length),
          icon: <Store className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "API Keys activas",
          value: String(data.activeApiKeysCount),
          icon: <KeyRound className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleConnect}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          <select
            value={channelCode}
            onChange={(e) => setChannelCode(e.target.value as SalesChannelCode)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            {SALES_CHANNELS_CATALOG.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.category})
              </option>
            ))}
          </select>
          <input
            value={accountHandle}
            onChange={(e) => setAccountHandle(e.target.value)}
            placeholder="@cuenta o Merchant ID"
            required
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as SalesChannelStatus)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="CONNECTED">CONNECTED</option>
            <option value="PAUSED">PAUSED</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
          >
            Conectar canal
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.channels.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-[var(--text-muted)]">
              Conecta un canal social o marketplace para iniciar la sincronización automática.
            </p>
          ) : (
            data.channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[15px] font-bold text-[var(--text-primary)]">
                    {ch.channelName} ·{" "}
                    <span className="font-mono text-[12px] text-[#0787A4]">
                      {ch.accountHandle}
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    Estado: <strong>{ch.status}</strong> ·{" "}
                    {ch.lastSyncSummary || "Pendiente de primera sincronización"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSync(ch.channelCode)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0787A4] px-4 py-1.5 text-[12.5px] font-semibold text-white"
                >
                  <RefreshCw className="size-3.5" />
                  Sincronizar ahora
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianMultichannelFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* MCH-02: Multi-Storefront por comercio (/channels/storefronts)              */
/* -------------------------------------------------------------------------- */
export function StoreMultiStorefrontsView({
  initialData,
}: {
  initialData: MultichannelWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [localeCode, setLocaleCode] = useState<SupportedPanelLocale>("es-419");
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(
    data.store.currencyCode,
  );
  const [customHostname, setCustomHostname] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postMultichannelAction(data.store.slug, {
        action: "CREATE_STOREFRONT",
        name,
        handle,
        localeCode,
        currencyCode,
        customHostname: customHostname || null,
      });
      setData(next);
      setName("");
      setHandle("");
      setCustomHostname("");
      toast.success("Storefront regional creado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear storefront.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianMultichannelFrame
      eyebrow="Arquitectura Multi-Región · Multi-storefront"
      title="Escaparates y multi-storefront"
      subtitle="Despliega escaparates regionales o headless independientes por idioma, moneda y dominio."
      storeSlug={data.store.slug}
      active="storefronts"
      kpis={[
        {
          label: "Storefronts creados",
          value: String(data.storefronts.length),
          icon: <Store className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Activos",
          value: String(data.storefronts.filter((s) => s.isActive).length),
          icon: <Globe className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Catálogo maestro",
          value: `${data.activeProductsCount} piezas`,
          icon: <Layers className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tienda raíz",
          value: data.store.slug,
          icon: <Share2 className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleCreate}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre (ej. México Retail)"
            required
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          />
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Handle (ej. mx-retail)"
            required
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <select
            value={localeCode}
            onChange={(e) => setLocaleCode(e.target.value as SupportedPanelLocale)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="es-419">es-419</option>
            <option value="es-ES">es-ES</option>
            <option value="pt-BR">pt-BR</option>
            <option value="en-US">en-US</option>
          </select>
          <select
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          >
            {Object.keys(CURRENCY_CATALOG).map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <input
            value={customHostname}
            onChange={(e) => setCustomHostname(e.target.value)}
            placeholder="Host opcional (mx.tienda.com)"
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
          >
            Crear escaparate
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.storefronts.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-[var(--text-muted)]">
              Aún no has creado escaparates adicionales para este comercio.
            </p>
          ) : (
            data.storefronts.map((sf) => (
              <div
                key={sf.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[15px] font-bold text-[var(--text-primary)]">
                    {sf.name}{" "}
                    <span className="font-mono text-[12px] text-[#0787A4]">
                      /{sf.handle}
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {sf.localeCode} · {sf.currencyCode}
                    {sf.customHostname ? ` · ${sf.customHostname}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={sf.previewPath}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[12px] font-semibold"
                  >
                    Abrir
                    <ExternalLink className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const next = await postMultichannelAction(data.store.slug, {
                        action: "TOGGLE_STOREFRONT",
                        storefrontId: sf.id,
                        isActive: !sf.isActive,
                      });
                      setData(next);
                    }}
                    className="rounded-xl bg-[#E5F4F6] px-3 py-1.5 text-[12px] font-semibold text-[#0787A4]"
                  >
                    {sf.isActive ? "Pausar" : "Activar"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianMultichannelFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* MCH-03: Ecosistema Public API v1 & OpenAPI 3.1 (/channels/developers)      */
/* -------------------------------------------------------------------------- */
export function StoreDeveloperApiView({
  initialData,
}: {
  initialData: MultichannelWorkspaceView;
}) {
  return (
    <ObsidianMultichannelFrame
      eyebrow="Ecosistema Developer · OpenAPI 3.1"
      title="Public API v1 y documentación OpenAPI"
      subtitle="Consume catálogo y pedidos de forma headless mediante Bearer API Keys SHA-256 con scopes."
      storeSlug={initialData.store.slug}
      active="developers"
      kpis={[
        {
          label: "API Keys activas",
          value: String(initialData.activeApiKeysCount),
          icon: <KeyRound className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Endpoints v1",
          value: "3",
          icon: <Code2 className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Especificación",
          value: "OpenAPI 3.1",
          icon: <Layers className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Autenticación",
          value: "Bearer SHA-256",
          icon: <Share2 className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Endpoints públicos v1 disponibles
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Usa la cabecera <code className="font-mono">Authorization: Bearer obs_live_...</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/stores/${initialData.store.slug}/settings/webhooks`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#161A1C] px-4 py-2 text-[12.5px] font-semibold text-white"
              >
                Gestionar API Keys
                <ArrowRight className="size-3.5" />
              </Link>
              <a
                href={`${initialData.openApiUrl}?store=${initialData.store.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-[12.5px] font-semibold"
              >
                JSON OpenAPI 3.1
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] pt-2 font-mono text-[12.5px]">
            <div className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <strong className="text-[#0787A4]">GET</strong> /api/v1/catalog
              </span>
              <span className="text-[var(--text-muted)]">Scope: read:catalog</span>
            </div>
            <div className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <strong className="text-[#0787A4]">GET</strong> /api/v1/orders
              </span>
              <span className="text-[var(--text-muted)]">Scope: read:orders</span>
            </div>
            <div className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <strong className="text-[#0787A4]">GET</strong> /api/v1/openapi
              </span>
              <span className="text-[var(--text-muted)]">Esquema OpenAPI 3.1.0</span>
            </div>
          </div>
        </div>

        <div className="rounded-[16px] bg-[#161A1C] p-5 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7FE0F5]">
            Ejemplo rápido cURL
          </p>
          <pre className="mt-2 overflow-x-auto font-mono text-[12px] text-[#E5F4F6]">
{`curl -s http://localhost:3000/api/v1/catalog \\
  -H "Authorization: Bearer obs_live_tu_clave_privada"`}
          </pre>
        </div>
      </div>
    </ObsidianMultichannelFrame>
  );
}
