"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Languages,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
} from "lucide-react";
import { toast } from "sonner";
import {
  SUPPORTED_STORE_LOCALES,
  type StoreInternationalizationWorkspace,
} from "@/modules/tenants/internationalization.service";
import type {
  CurrencyRoundingMode,
  MediaBannerPlacement,
  SupportedPanelLocale,
} from "@/shared/db/schema";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

async function postI18nAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<StoreInternationalizationWorkspace> {
  const res = await fetch(
    `/api/stores/${storeSlug}/internationalization/actions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(
      payload?.error?.message ?? "No fue posible guardar la configuración.",
    );
  }
  return payload as StoreInternationalizationWorkspace;
}

/**
 * `#070` Custom Domains & Automated SSL Provisioning (`/stores/[storeSlug]/settings/domains`).
 */
export function StoreDomainsSettingsView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [hostname, setHostname] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !hostname.trim()) return;
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "ADD_CUSTOM_DOMAIN",
        hostname,
      });
      setData(next);
      setHostname("");
      toast.success("Dominio registrado. Configura los registros DNS indicados.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al registrar dominio.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifySsl(domainId: string) {
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "VERIFY_DOMAIN_SSL",
        domainId,
        makePrimary: true,
      });
      setData(next);
      toast.success("Certificado TLS/SSL activado y dominio marcado como principal.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al verificar SSL.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Dominios personalizados y certificados SSL
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Conecta tu propio dominio comercial con TLS 1.3 automático y conserva tu subdominio gratuito activo.
            </p>
          </div>
          <Link
            href={`/s/${data.store.slug}`}
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D]"
          >
            <span>Abrir escaparate público</span>
            <ExternalLink className="size-3.5 text-[#0787A4]" />
          </Link>
        </div>
      }
      overlapContent={
        <div className="split-card-floating flex flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <Globe className="size-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Subdominio gratuito de plataforma
              </p>
              <p className="font-mono-tech text-[14.5px] font-bold text-[var(--text-primary)]">
                {data.store.freeSubdomainHost}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11.5px] font-semibold text-[var(--accent-teal-text)]">
            <ShieldCheck className="size-3.5" />
            SSL Activo
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-5 flex flex-col gap-4">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Conectar dominio propio
          </h2>

          {!data.store.customDomainAllowed ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-peach-soft)] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--text-primary)]">
                <Lock className="size-4 text-[var(--accent-coral)]" />
                <span>Disponible desde el plan Starter</span>
              </div>
              <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                Tu comercio opera actualmente en el plan{" "}
                <strong>{data.store.planTier}</strong>. Actualiza tu suscripción para vincular dominios propios con certificado SSL automatizado.
              </p>
              <Link
                href={`/stores/${data.store.slug}/billing/plans`}
                className="obsidian-pressable inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#161A1C] px-4 text-[12px] font-semibold text-white"
              >
                <span>Actualizar plan comercial</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleAddDomain} className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                <span>Hostname completo (FQDN)</span>
                <input
                  required
                  value={hostname}
                  onChange={(e) => setHostname(e.target.value)}
                  placeholder="tienda.tumarca.co"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[13px]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="obsidian-pressable inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
              >
                <Plus className="size-4" />
                <span>Generar desafío DNS</span>
              </button>
            </form>
          )}
        </section>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Dominios conectados ({data.domains.length})
          </h2>

          {data.domains.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 text-[13px] text-[var(--text-secondary)]">
              Aún no has vinculado dominios personalizados a {data.store.name}.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3.5">
              {data.domains.map((dom) => (
                <li
                  key={dom.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[14.5px] font-bold text-[var(--text-primary)]">
                        {dom.hostname}
                      </span>
                      {dom.isPrimary ? (
                        <span className="rounded-full bg-[#161A1C] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                          Primario
                        </span>
                      ) : null}
                    </div>

                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        dom.sslStatus === "ACTIVE_SSL"
                          ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                          : "bg-[var(--accent-peach-soft)] text-[var(--text-primary)]",
                      )}
                    >
                      {dom.sslStatus === "ACTIVE_SSL"
                        ? "TLS 1.3 · SSL Activo"
                        : "Pendiente verificación DNS"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-[11.5px] font-mono-tech text-[var(--text-secondary)] sm:grid-cols-2">
                    <div className="rounded-lg bg-[var(--bg-card)] p-2.5">
                      <strong className="text-[var(--text-primary)]">CNAME:</strong>{" "}
                      {dom.dnsTarget}
                    </div>
                    <div className="rounded-lg bg-[var(--bg-card)] p-2.5 truncate">
                      <strong className="text-[var(--text-primary)]">TXT:</strong>{" "}
                      {dom.verificationToken}
                    </div>
                  </div>

                  {dom.sslStatus !== "ACTIVE_SSL" ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleVerifySsl(dom.id)}
                        className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>Verificar DNS y emitir SSL</span>
                      </button>
                    </div>
                  ) : null}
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
 * `#068` Multi-Currency & Integer FX Conversion (`/stores/[storeSlug]/settings/currencies`).
 */
export function StoreCurrenciesSettingsView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const availableCodes = (Object.keys(CURRENCY_CATALOG) as CurrencyCode[]).filter(
    (c) => c !== data.store.baseCurrencyCode,
  );
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(
    availableCodes[0] ?? "MXN",
  );
  const [majorRate, setMajorRate] = useState("20.50");
  const [roundingMode, setRoundingMode] =
    useState<CurrencyRoundingMode>("EXACT");
  const [busy, setBusy] = useState(false);

  async function handleSaveCurrency(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(majorRate);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      toast.error("Ingresa una tasa positiva válida.");
      return;
    }
    setBusy(true);
    try {
      const rateMicros = Math.round(numeric * 1_000_000);
      const next = await postI18nAction(data.store.slug, {
        action: "UPSERT_CURRENCY",
        currencyCode,
        rateMicros,
        roundingMode,
        isEnabled: true,
      });
      setData(next);
      toast.success(`Moneda secundaria ${currencyCode} actualizada.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar moneda.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Multimoneda activa y tasas de conversión
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Habilita monedas regionales ISO 4217 mediante aritmética entera escalada sin alterar tu libro contable base en {data.store.baseCurrencyCode}.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveCurrency}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Coins className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Habilitar o actualizar divisa
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Divisa secundaria ISO 4217</span>
            <select
              aria-label="Divisa secundaria ISO 4217"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              {availableCodes.map((code) => (
                <option key={code} value={code}>
                  {code} — {CURRENCY_CATALOG[code].name} ({CURRENCY_CATALOG[code].minorUnits} dec.)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>
              Equivalencia por 1 {data.store.baseCurrencyCode}
            </span>
            <input
              required
              value={majorRate}
              onChange={(e) => setMajorRate(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[13px] tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Política de redondeo visual</span>
            <select
              value={roundingMode}
              onChange={(e) =>
                setRoundingMode(e.target.value as CurrencyRoundingMode)
              }
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              <option value="EXACT">Exacto a la unidad mínima</option>
              <option value="NEAREST_UNIT">Redondear a unidad entera cerrada</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Guardar tasa multimoneda
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Monedas configuradas ({data.currencies.length + 1})
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Divisa base contable: <strong>{data.store.baseCurrencyCode}</strong> (tasa 1.0000).
          </p>

          {data.currencies.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Actualmente exhibes precios únicamente en {data.store.baseCurrencyCode}.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <th className="pb-2.5 pr-3">Moneda</th>
                    <th className="pb-2.5 px-2 text-right">Tasa</th>
                    <th className="pb-2.5 pl-2 text-right">Muestra de conversión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {data.currencies.map((cur) => (
                    <tr key={cur.id}>
                      <td className="py-3 pr-3">
                        <span className="font-mono-tech font-bold text-[var(--text-primary)]">
                          {cur.currencyCode}
                        </span>{" "}
                        <span className="text-[12px] text-[var(--text-secondary)]">
                          ({cur.currencyName})
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tech tabular-nums">
                        {cur.rateDisplay}
                      </td>
                      <td className="py-3 pl-2 text-right font-semibold text-[var(--accent-teal-text)] tabular-nums">
                        {cur.sampleBaseFormatted} → {cur.sampleConvertedFormatted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#069` Languages & Storefront Translations (`/stores/[storeSlug]/settings/languages`).
 */
export function StoreLanguagesSettingsView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [localeCode, setLocaleCode] = useState<SupportedPanelLocale>("pt-BR");
  const [navCatalog, setNavCatalog] = useState("Catálogo");
  const [ctaCart, setCtaCart] = useState("Adicionar à sacola");
  const [busy, setBusy] = useState(false);

  async function handleSaveLocale(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "UPSERT_LANGUAGE",
        localeCode,
        isPublished: true,
        translationsJson: {
          "nav.catalog": navCatalog,
          "cta.add_to_cart": ctaCart,
        },
      });
      setData(next);
      toast.success(`Idioma ${localeCode} publicado en la tienda.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar idioma.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Idiomas publicados y traducciones
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Localiza la interfaz de compra y etiquetas clave del escaparate en español, portugués e inglés.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveLocale}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Languages className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Publicar idioma y glosario
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Idioma destino</span>
            <select
              aria-label="Idioma destino"
              value={localeCode}
              onChange={(e) =>
                setLocaleCode(e.target.value as SupportedPanelLocale)
              }
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              {SUPPORTED_STORE_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.label} ({loc.code})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Etiqueta menú catálogo (nav.catalog)</span>
            <input
              required
              value={navCatalog}
              onChange={(e) => setNavCatalog(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Botón compra (cta.add_to_cart)</span>
            <input
              required
              value={ctaCart}
              onChange={(e) => setCtaCart(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-[13px]"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Publicar traducción
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Idiomas activos en {data.store.name}
          </h2>
          <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-[13px]">
            {data.languages.map((lang) => (
              <li
                key={lang.localeCode}
                className="flex items-center justify-between py-3.5"
              >
                <div>
                  <p className="font-bold text-[var(--text-primary)]">
                    {lang.label}{" "}
                    <span className="font-mono-tech text-[11.5px] text-[var(--text-muted)]">
                      ({lang.localeCode})
                    </span>
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {lang.keysCount} cadenas personalizadas
                  </p>
                </div>
                <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-0.5 text-[11px] font-semibold text-[var(--accent-teal-text)]">
                  {lang.isDefault ? "Predeterminado" : "Publicado"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#066` Geographic Shipping Zones (`/stores/[storeSlug]/settings/shipping-zones`).
 */
export function StoreShippingZonesView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [countriesCsv, setCountriesCsv] = useState("CO, MX, CL");
  const [baseRateMinor, setBaseRateMinor] = useState("1500");
  const [busy, setBusy] = useState(false);

  async function handleCreateZone(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const countryCodes = countriesCsv
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
      const next = await postI18nAction(data.store.slug, {
        action: "CREATE_SHIPPING_ZONE",
        name,
        countryCodes,
        baseRateMinor: Number(baseRateMinor),
      });
      setData(next);
      setName("");
      toast.success("Zona geográfica de envío registrada.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear zona.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Zonas geográficas de envío
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Define cobertura nacional e internacional por país y tarifa base en {data.store.baseCurrencyCode}.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateZone}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Nueva zona de cobertura
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Nombre de la zona</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Alianza del Pacífico Express"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Países ISO separados por coma</span>
            <input
              required
              value={countriesCsv}
              onChange={(e) => setCountriesCsv(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Tarifa base (unidad menor {data.store.baseCurrencyCode})</span>
            <input
              required
              type="number"
              min={0}
              value={baseRateMinor}
              onChange={(e) => setBaseRateMinor(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[13px] tabular-nums"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Guardar zona de envío
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Zonas activas ({data.shippingZones.length})
          </h2>
          {data.shippingZones.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Opera con la tarifa nacional base configurada en Métodos de envío (#065) o añade zonas internacionales aquí.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-[13px]">
              {data.shippingZones.map((zone) => (
                <li
                  key={zone.id}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      {zone.name}
                    </p>
                    <p className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
                      {zone.countryCodes.join(" · ")} ({zone.estimatedMinDays}–{zone.estimatedMaxDays} días)
                    </p>
                  </div>
                  <span className="font-bold text-[var(--accent-teal-text)] tabular-nums">
                    {zone.baseRateFormatted}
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

/**
 * `#035` Store Catalog Brands Directory (`/stores/[storeSlug]/brands`).
 */
export function StoreCatalogBrandsView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [name, setName] = useState("");
  const [originCountry, setOriginCountry] = useState(data.store.countryCode);
  const [storyExcerpt, setStoryExcerpt] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "CREATE_BRAND",
        name,
        originCountry,
        storyExcerpt,
        isFeatured: true,
      });
      setData(next);
      setName("");
      setStoryExcerpt("");
      toast.success("Marca añadida al directorio del catálogo.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear marca.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Marcas y talleres del catálogo
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Organiza fabricantes, estudios asociados y sellos propios vinculados a tus piezas.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateBrand}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Award className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Registrar marca
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Nombre oficial</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Taller Volcánico"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>País de origen (ISO)</span>
            <input
              maxLength={2}
              value={originCountry}
              onChange={(e) => setOriginCountry(e.target.value.toUpperCase())}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Reseña editorial</span>
            <textarea
              rows={3}
              value={storyExcerpt}
              onChange={(e) => setStoryExcerpt(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[13px]"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Guardar marca
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Directorio de marcas ({data.brands.length})
          </h2>
          {data.brands.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Registra tu primera marca o fabricante para agrupar colecciones.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-[13px]">
              {data.brands.map((b) => (
                <li key={b.id} className="py-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--text-primary)]">
                      {b.name}
                    </span>
                    <span className="font-mono-tech text-[11.5px] text-[var(--accent-teal-text)]">
                      {b.originCountry} · /{b.slug}
                    </span>
                  </div>
                  {b.storyExcerpt ? (
                    <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                      {b.storyExcerpt}
                    </p>
                  ) : null}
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
 * `#061` Promotional Banners & Media Library (`/stores/[storeSlug]/storefront/media`).
 */
export function StoreMediaBannersView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("/demo-catalog/piece-04.png");
  const [placement, setPlacement] =
    useState<MediaBannerPlacement>("HERO_PRIMARY");
  const [busy, setBusy] = useState(false);

  async function handleAddBanner(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "CREATE_MEDIA_BANNER",
        title,
        subtitle,
        imageUrl,
        placement,
      });
      setData(next);
      setTitle("");
      setSubtitle("");
      toast.success("Banner añadido a la biblioteca multimedia.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear banner.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Banners promocionales y biblioteca multimedia
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Administra láminas de portada, cintillos de temporada y activos visuales del escaparate.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddBanner}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <ImageIcon className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Nuevo banner visual
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Titular promocional</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Colección Solsticio 2027"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Subtítulo</span>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-[13px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Ruta o URL de fotografía</span>
            <input
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono-tech text-[12px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Ubicación en escaparate</span>
            <select
              value={placement}
              onChange={(e) =>
                setPlacement(e.target.value as MediaBannerPlacement)
              }
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              <option value="HERO_PRIMARY">Portada principal (Hero)</option>
              <option value="COLLECTION_STRIP">Franja de colección</option>
              <option value="ANNOUNCEMENT_PROMO">Cintillo promocional</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Publicar banner
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Activos publicados ({data.mediaBanners.length})
          </h2>
          {data.mediaBanners.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Añade banners para rotar campañas visuales en la portada de tu tienda.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {data.mediaBanners.map((ban) => (
                <article
                  key={ban.id}
                  className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                >
                  <img
                    src={ban.imageUrl}
                    alt={ban.title}
                    className="h-36 w-full object-cover"
                  />
                  <div className="p-3.5">
                    <span className="font-mono-tech text-[10.5px] font-semibold text-[var(--accent-teal-text)]">
                      {ban.placement}
                    </span>
                    <p className="mt-0.5 text-[14px] font-bold text-[var(--text-primary)]">
                      {ban.title}
                    </p>
                    {ban.subtitle ? (
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {ban.subtitle}
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#077` Advanced SEO Metadata & URL Templates (`/stores/[storeSlug]/seo/metadata`).
 */
export function StoreSeoMetadataView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [productTpl, setProductTpl] = useState(
    initialData.seoSettings.productTitleTemplate,
  );
  const [categoryTpl, setCategoryTpl] = useState(
    initialData.seoSettings.categoryTitleTemplate,
  );
  const [robotsPolicy, setRobotsPolicy] = useState(
    initialData.seoSettings.robotsPolicy,
  );
  const [structuredData, setStructuredData] = useState(
    initialData.seoSettings.structuredDataEnabled,
  );
  const [busy, setBusy] = useState(false);

  const previewTitle = productTpl
    .replace("{{product_title}}", "Lámpara Akari 04")
    .replace("{{store_name}}", data.store.name);

  async function handleSaveSeo(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "UPDATE_SEO_SETTINGS",
        productTitleTemplate: productTpl,
        categoryTitleTemplate: categoryTpl,
        canonicalDomainPreference:
          data.seoSettings.canonicalDomainPreference,
        robotsPolicy,
        structuredDataEnabled: structuredData,
      });
      setData(next);
      toast.success("Plantillas de metadatos SEO actualizadas.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar SEO.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Metadatos SEO y plantillas de URLs
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Estandariza títulos dinámicos en buscadores, política de robots y marcado JSON-LD de producto.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveSeo}
          className="split-card p-6 lg:col-span-7 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Search className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Reglas de títulos e indexación
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Plantilla para fichas de producto</span>
            <input
              required
              value={productTpl}
              onChange={(e) => setProductTpl(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Plantilla para colecciones y categorías</span>
            <input
              required
              value={categoryTpl}
              onChange={(e) => setCategoryTpl(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Directiva Robots</span>
            <select
              value={robotsPolicy}
              onChange={(e) => setRobotsPolicy(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              <option value="INDEX_FOLLOW">index, follow (Recomendado)</option>
              <option value="NOINDEX_NOFOLLOW">noindex, nofollow</option>
            </select>
          </label>

          <label className="flex items-center gap-2.5 text-[13px] text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={structuredData}
              onChange={(e) => setStructuredData(e.target.checked)}
            />
            <span>Emitir esquema JSON-LD Product / Offer automático</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Guardar configuración SEO
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Vista previa en buscadores (SERP)
            </h2>
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <p className="font-mono-tech text-[11.5px] text-[var(--text-muted)]">
                https://{data.store.freeSubdomainHost}/products/lampara-akari-04
              </p>
              <p className="mt-1 text-[16px] font-bold text-[#0787A4]">
                {previewTitle}
              </p>
              <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                Pieza disponible con despacho verificado y precios expresados en{" "}
                {data.store.baseCurrencyCode}.
              </p>
            </div>
          </div>

          <Link
            href={`/stores/${data.store.slug}/seo/redirects`}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)]"
          >
            <span>Gestionar redirecciones 301/302</span>
            <ArrowRight className="size-4 text-[var(--accent-teal)]" />
          </Link>
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#078` HTTP 301/302 URL Redirects & Sitemap Diagnostics (`/stores/[storeSlug]/seo/redirects`).
 */
export function StoreSeoRedirectsView({
  initialData,
}: {
  initialData: StoreInternationalizationWorkspace;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [sourcePath, setSourcePath] = useState("");
  const [targetPath, setTargetPath] = useState("/catalog");
  const [httpCode, setHttpCode] = useState<301 | 302>(301);
  const [busy, setBusy] = useState(false);

  async function handleCreateRedirect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postI18nAction(data.store.slug, {
        action: "CREATE_SEO_REDIRECT",
        sourcePath,
        targetPath,
        httpCode,
      });
      setData(next);
      setSourcePath("");
      toast.success(`Redirección ${httpCode} registrada sin ciclos.`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al crear redirección.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Redirecciones 301/302 y estado del Sitemap
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Preserva posicionamiento ante cambios de slugs con detección automática de bucles circulares.
            </p>
          </div>
          <a
            href={`/s/${data.store.slug}/sitemap.xml`}
            target="_blank"
            rel="noreferrer"
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D]"
          >
            <span>Inspeccionar sitemap.xml</span>
            <ExternalLink className="size-3.5 text-[#0787A4]" />
          </a>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateRedirect}
          className="split-card p-6 lg:col-span-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Shuffle className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
              Nueva regla de redirección
            </h2>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Ruta antigua (origen)</span>
            <input
              required
              value={sourcePath}
              onChange={(e) => setSourcePath(e.target.value)}
              placeholder="/coleccion-2025"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Ruta destino</span>
            <input
              required
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="/catalog"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Código HTTP</span>
            <select
              value={httpCode}
              onChange={(e) =>
                setHttpCode(Number(e.target.value) === 302 ? 302 : 301)
              }
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[13px]"
            >
              <option value={301}>301 — Permanente (Transfiere autoridad SEO)</option>
              <option value={302}>302 — Temporal (Campaña estacional)</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
          >
            Activar redirección
          </button>
        </form>

        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Reglas activas ({data.seoRedirects.length})
          </h2>
          {data.seoRedirects.length === 0 ? (
            <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-[13px] text-[var(--text-secondary)]">
              Sin redirecciones registradas. Tu sitemap.xml y robots.txt se generan automáticamente.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-[13px]">
              {data.seoRedirects.map((rule) => (
                <li
                  key={rule.id}
                  className="flex items-center justify-between py-3 font-mono-tech"
                >
                  <span className="text-[var(--text-primary)]">
                    {rule.sourcePath} →{" "}
                    <strong className="text-[var(--accent-teal-text)]">
                      {rule.targetPath}
                    </strong>
                  </span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                    HTTP {rule.httpCode}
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
