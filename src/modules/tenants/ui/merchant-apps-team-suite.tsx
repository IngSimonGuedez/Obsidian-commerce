"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Layers,
  MailPlus,
  Plug,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Webhook,
} from "lucide-react";
import { toast } from "sonner";
import type { AppsAndWebhooksWorkspaceView } from "@/modules/tenants/apps-webhooks.service";
import {
  RBAC_PERMISSION_MODULES,
  type TeamRbacWorkspaceView,
} from "@/modules/tenants/team-rbac.service";
import type { StoreMemberRole } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

function ObsidianSplitLayout({
  eyebrow,
  title,
  subtitle,
  headerAction,
  kpis,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  headerAction?: React.ReactNode;
  kpis: readonly SplitKpiCardProps[];
  children: React.ReactNode;
}) {
  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
          {headerAction}
        </div>
      }
      kpiCards={kpis.map((k) => (
        <SplitKpiCard key={k.label} {...k} />
      ))}
    >
      {children}
    </SplitPageFrame>
  );
}

async function postAppsAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<AppsAndWebhooksWorkspaceView & { rawSecretKey?: string; signingSecret?: string }> {
  const res = await fetch(`/api/stores/${storeSlug}/apps-webhooks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error al operar aplicaciones/webhooks.");
  }
  return {
    ...json.workspace,
    rawSecretKey: json.rawSecretKey,
    signingSecret: json.signingSecret,
  };
}

async function postTeamAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<TeamRbacWorkspaceView & { inviteToken?: string }> {
  const res = await fetch(`/api/stores/${storeSlug}/team-rbac`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error al actualizar equipo/RBAC.");
  }
  return { ...json.workspace, inviteToken: json.inviteToken };
}

/* -------------------------------------------------------------------------- */
/* #030 — Actividad reciente                                                  */
/* -------------------------------------------------------------------------- */
export function StoreActivityView({
  initialData,
}: {
  initialData: TeamRbacWorkspaceView;
}) {
  const [filter, setFilter] = useState("");
  const logs = initialData.activityLogs.filter(
    (l) =>
      !filter ||
      l.action.toLowerCase().includes(filter.toLowerCase()) ||
      l.entityType.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <ObsidianSplitLayout
      eyebrow="Bitácora Operativa · #030"
      title="Actividad reciente del comercio"
      subtitle="Registro cronológico inmutable de cambios en catálogo, equipo, apps, webhooks y ajustes."
      kpis={[
        {
          label: "Eventos auditados",
          value: String(initialData.activityLogs.length),
          icon: <Activity className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Miembros activos",
          value: String(initialData.members.length),
          icon: <Users className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Invitaciones abiertas",
          value: String(
            initialData.invitations.filter((i) => i.status === "PENDING").length,
          ),
          icon: <MailPlus className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tu rol en tienda",
          value: initialData.actorRole,
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            Eventos recientes ({logs.length})
          </h2>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por acción o entidad..."
            className="h-9 w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          />
        </div>

        <div className="mt-4 divide-y divide-[var(--border-subtle)]">
          {logs.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[var(--text-muted)]">
              No hay eventos que coincidan con el filtro.
            </p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                    {log.action}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {log.entityType} · {log.entityId}
                    {log.actorName ? ` · Por ${log.actorName}` : ""}
                  </p>
                </div>
                <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                  {new Date(log.createdAt).toLocaleString("es-CO")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #079 — Marketplace de aplicaciones                                         */
/* -------------------------------------------------------------------------- */
export function StoreAppsMarketplaceView({
  initialData,
}: {
  initialData: AppsAndWebhooksWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const installedSet = new Set(data.installedApps.map((a) => a.appSlug));

  async function handleInstall(appSlug: string) {
    setBusySlug(appSlug);
    try {
      const updated = await postAppsAction(data.store.slug, {
        action: "INSTALL_APP",
        appSlug,
      });
      setData(updated);
      toast.success("Aplicación instalada en tu tienda.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al instalar.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Ecosistema · #079"
      title="Marketplace de aplicaciones"
      subtitle="Extiende tu tienda con conectores certificados de analítica, mensajería y facturación."
      headerAction={
        <Link
          href={`/stores/${data.store.slug}/apps/installed`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-semibold text-[#171B1D]"
        >
          Ver instaladas ({data.installedApps.length})
        </Link>
      }
      kpis={[
        {
          label: "Apps verificadas",
          value: String(data.catalogApps.length),
          icon: <Layers className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Instaladas",
          value: String(data.installedApps.length),
          icon: <Plug className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "API Keys activas",
          value: String(data.apiKeys.filter((k) => !k.revokedAt).length),
          icon: <KeyRound className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Webhooks activos",
          value: String(data.webhooks.filter((w) => w.isActive).length),
          icon: <Webhook className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.catalogApps.map((app) => {
          const isInstalled = installedSet.has(app.appSlug);
          return (
            <article
              key={app.appSlug}
              className="flex flex-col justify-between rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E5F4F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#0787A4]">
                    {app.category}
                  </span>
                  <span className="text-[11.5px] text-[var(--text-muted)]">
                    {app.developer}
                  </span>
                </div>
                <h2 className="mt-3 text-[16px] font-bold text-[var(--text-primary)]">
                  {app.name}
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {app.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {app.scopes.length} permisos
                </span>
                {isInstalled ? (
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0787A4]">
                    <CheckCircle2 className="size-4" />
                    Instalada
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busySlug === app.appSlug}
                    onClick={() => handleInstall(app.appSlug)}
                    className="rounded-full bg-[#161A1C] px-4 py-1.5 text-[12.5px] font-semibold text-white transition-transform active:scale-[0.98]"
                  >
                    Instalar
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #080 — Mis aplicaciones e integraciones                                    */
/* -------------------------------------------------------------------------- */
export function StoreInstalledAppsView({
  initialData,
}: {
  initialData: AppsAndWebhooksWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  async function handleToggle(appSlug: string, nextStatus: "ACTIVE" | "PAUSED") {
    setBusySlug(appSlug);
    try {
      const updated = await postAppsAction(data.store.slug, {
        action: "TOGGLE_APP",
        appSlug,
        status: nextStatus,
      });
      setData(updated);
      toast.success(`Aplicación ${nextStatus === "ACTIVE" ? "activada" : "pausada"}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusySlug(null);
    }
  }

  async function handleUninstall(appSlug: string) {
    setBusySlug(appSlug);
    try {
      const updated = await postAppsAction(data.store.slug, {
        action: "UNINSTALL_APP",
        appSlug,
      });
      setData(updated);
      toast.success("Aplicación desinstalada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al desinstalar.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Integraciones Conectadas · #080"
      title="Mis aplicaciones instaladas"
      subtitle="Pausa, reactiva o desinstala las integraciones vinculadas a este comercio."
      headerAction={
        <Link
          href={`/stores/${data.store.slug}/apps`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-semibold text-[#171B1D]"
        >
          Explorar marketplace
        </Link>
      }
      kpis={[
        {
          label: "Total instaladas",
          value: String(data.installedApps.length),
          icon: <Plug className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Activas",
          value: String(data.installedApps.filter((a) => a.status === "ACTIVE").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Pausadas",
          value: String(data.installedApps.filter((a) => a.status === "PAUSED").length),
          icon: <Layers className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Catálogo disponible",
          value: String(data.catalogApps.length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "peach",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        {data.installedApps.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            Aún no has instalado aplicaciones en esta tienda.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {data.installedApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[15px] font-bold text-[var(--text-primary)]">
                    {app.name}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {app.category} · Estado:{" "}
                    <strong
                      className={
                        app.status === "ACTIVE" ? "text-[#0787A4]" : "text-[#E97870]"
                      }
                    >
                      {app.status}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busySlug === app.appSlug}
                    onClick={() =>
                      handleToggle(
                        app.appSlug,
                        app.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                      )
                    }
                    className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 text-[12.5px] font-semibold"
                  >
                    {app.status === "ACTIVE" ? "Pausar" : "Reactivar"}
                  </button>
                  <button
                    type="button"
                    disabled={busySlug === app.appSlug}
                    onClick={() => handleUninstall(app.appSlug)}
                    className="rounded-xl bg-[#FCECEB] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#E97870]"
                  >
                    Desinstalar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #081 — API Keys privadas y Webhooks HMAC-SHA256                            */
/* -------------------------------------------------------------------------- */
export function StoreWebhooksApiView({
  initialData,
}: {
  initialData: AppsAndWebhooksWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [keyLabel, setKeyLabel] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [whLabel, setWhLabel] = useState("");
  const [whUrl, setWhUrl] = useState("");
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await postAppsAction(data.store.slug, {
        action: "CREATE_API_KEY",
        label: keyLabel,
      });
      setData(res);
      setRevealedKey(res.rawSecretKey ?? null);
      setKeyLabel("");
      toast.success("API Key generada. Cópiala ahora.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear API Key.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateWebhook(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await postAppsAction(data.store.slug, {
        action: "CREATE_WEBHOOK",
        label: whLabel,
        targetUrl: whUrl,
        events: ["order.created", "order.paid", "inventory.updated"],
      });
      setData(res);
      setRevealedSecret(res.signingSecret ?? null);
      setWhLabel("");
      setWhUrl("");
      toast.success("Webhook registrado con firma HMAC-SHA256.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear webhook.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDispatchTest(webhookId: string) {
    setBusy(true);
    try {
      const res = await postAppsAction(data.store.slug, {
        action: "DISPATCH_TEST_WEBHOOK",
        webhookId,
        eventName: "order.paid",
      });
      setData(res);
      toast.success("Evento de prueba firmado y registrado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error en prueba.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Desarrolladores · #081"
      title="API Keys y Webhooks"
      subtitle="Emite credenciales privadas SHA-256 y suscribe endpoints HTTPS con firma HMAC-SHA256."
      kpis={[
        {
          label: "API Keys activas",
          value: String(data.apiKeys.filter((k) => !k.revokedAt).length),
          icon: <KeyRound className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Webhooks activos",
          value: String(data.webhooks.filter((w) => w.isActive).length),
          icon: <Webhook className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Entregas registradas",
          value: String(data.deliveries.length),
          icon: <Send className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Firma criptográfica",
          value: "HMAC-SHA256",
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* API Keys */}
        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
            Credenciales API privadas
          </h2>
          <form onSubmit={handleCreateKey} className="flex gap-2">
            <input
              value={keyLabel}
              onChange={(e) => setKeyLabel(e.target.value)}
              placeholder="Etiqueta (ej. ERP Producción)"
              required
              className="h-10 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
            >
              Generar
            </button>
          </form>
          {revealedKey && (
            <div className="rounded-xl border border-[#0787A4]/30 bg-[#E5F4F6]/50 p-3 text-[12px]">
              <p className="font-semibold text-[#0787A4]">
                Clave secreta (se muestra una sola vez):
              </p>
              <code className="mt-1 block break-all font-mono">{revealedKey}</code>
            </div>
          )}
          <div className="divide-y divide-[var(--border-subtle)]">
            {data.apiKeys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between py-2.5 text-[13px]"
              >
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">{k.label}</p>
                  <p className="font-mono text-[11.5px] text-[var(--text-muted)]">
                    {k.keyPrefix}•••• {k.revokedAt ? "· REVOCADA" : ""}
                  </p>
                </div>
                {!k.revokedAt && (
                  <button
                    type="button"
                    onClick={async () => {
                      const updated = await postAppsAction(data.store.slug, {
                        action: "REVOKE_API_KEY",
                        keyId: k.id,
                      });
                      setData(updated);
                      toast.success("API Key revocada.");
                    }}
                    className="rounded-lg bg-[#FCECEB] px-2.5 py-1 text-[11.5px] font-semibold text-[#E97870]"
                  >
                    Revocar
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Webhooks */}
        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
            Endpoints Webhook salientes
          </h2>
          <form onSubmit={handleCreateWebhook} className="space-y-2.5">
            <input
              value={whLabel}
              onChange={(e) => setWhLabel(e.target.value)}
              placeholder="Nombre del endpoint"
              required
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <div className="flex gap-2">
              <input
                value={whUrl}
                onChange={(e) => setWhUrl(e.target.value)}
                placeholder="https://api.tuempresa.com/webhooks/obsidian"
                required
                className="h-10 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
              >
                Registrar
              </button>
            </div>
          </form>
          {revealedSecret && (
            <div className="rounded-xl border border-[#0787A4]/30 bg-[#E5F4F6]/50 p-3 text-[12px]">
              <p className="font-semibold text-[#0787A4]">
                Secreto de firma HMAC:
              </p>
              <code className="mt-1 block break-all font-mono">{revealedSecret}</code>
            </div>
          )}
          <div className="divide-y divide-[var(--border-subtle)]">
            {data.webhooks.map((w) => (
              <div
                key={w.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text-primary)]">{w.label}</p>
                  <p className="truncate font-mono text-[11.5px] text-[var(--text-muted)]">
                    {w.targetUrl}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDispatchTest(w.id)}
                  className="shrink-0 rounded-lg bg-[#E5F4F6] px-3 py-1.5 text-[12px] font-semibold text-[#0787A4]"
                >
                  Probar envío
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #082 — Miembros del equipo                                                 */
/* -------------------------------------------------------------------------- */
export function StoreTeamMembersView({
  initialData,
}: {
  initialData: TeamRbacWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleRoleChange(targetUserId: string, role: StoreMemberRole) {
    setBusyId(targetUserId);
    try {
      const updated = await postTeamAction(data.store.slug, {
        action: "UPDATE_MEMBER_ROLE",
        targetUserId,
        role,
      });
      setData(updated);
      toast.success("Rol actualizado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo cambiar el rol.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(targetUserId: string) {
    setBusyId(targetUserId);
    try {
      const updated = await postTeamAction(data.store.slug, {
        action: "REMOVE_MEMBER",
        targetUserId,
      });
      setData(updated);
      toast.success("Colaborador removido de la tienda.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo remover.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Equipo y Accesos · #082"
      title="Miembros del equipo"
      subtitle="Administra los colaboradores con acceso a este comercio y protege siempre al titular (OWNER)."
      headerAction={
        <Link
          href={`/stores/${data.store.slug}/settings/invitations`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-semibold text-[#171B1D]"
        >
          Gestionar invitaciones
        </Link>
      }
      kpis={[
        {
          label: "Miembros activos",
          value: String(data.members.length),
          icon: <Users className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Titulares (OWNER)",
          value: String(data.members.filter((m) => m.role === "OWNER").length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Invitaciones pendientes",
          value: String(data.invitations.filter((i) => i.status === "PENDING").length),
          icon: <MailPlus className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tu rol",
          value: data.actorRole,
          icon: <UserCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="divide-y divide-[var(--border-subtle)]">
          {data.members.map((m) => (
            <div
              key={m.userId}
              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                  {m.fullName}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  {m.email}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <select
                  value={m.role}
                  disabled={busyId === m.userId}
                  onChange={(e) =>
                    handleRoleChange(m.userId, e.target.value as StoreMemberRole)
                  }
                  className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12.5px] font-semibold"
                >
                  <option value="OWNER">OWNER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="STAFF">STAFF</option>
                </select>
                <button
                  type="button"
                  disabled={busyId === m.userId}
                  onClick={() => handleRemove(m.userId)}
                  aria-label={`Remover a ${m.fullName}`}
                  className="inline-flex size-9 items-center justify-center rounded-xl bg-[#FCECEB] text-[#E97870]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #083 — Roles y permisos granulares                                         */
/* -------------------------------------------------------------------------- */
export function StoreRolesPermissionsView({
  initialData,
}: {
  initialData: TeamRbacWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const roles: StoreMemberRole[] = ["OWNER", "ADMIN", "STAFF"];

  async function togglePermission(role: StoreMemberRole, mod: string) {
    if (role === "OWNER") {
      toast.info("El rol OWNER conserva todos los permisos activos.");
      return;
    }
    const next = {
      ...data.roleMatrix[role],
      [mod]: !data.roleMatrix[role][mod as keyof (typeof data.roleMatrix)["OWNER"]],
    };
    setBusyRole(role);
    try {
      const updated = await postTeamAction(data.store.slug, {
        action: "UPDATE_ROLE_PERMISSIONS",
        role,
        permissions: next,
      });
      setData(updated);
      toast.success(`Permisos de ${role} actualizados.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar matriz.");
    } finally {
      setBusyRole(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Matriz RBAC · #083"
      title="Roles y permisos granulares"
      subtitle="Define qué módulos puede operar cada rol dentro de esta tienda."
      kpis={[
        {
          label: "Roles configurados",
          value: "4",
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Módulos protegidos",
          value: String(RBAC_PERMISSION_MODULES.length),
          icon: <Layers className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Miembros totales",
          value: String(data.members.length),
          icon: <Users className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tu rol actual",
          value: data.actorRole,
          icon: <UserCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="overflow-x-auto rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[11.5px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              <th className="py-2.5 pr-4">Módulo</th>
              {roles.map((r) => (
                <th key={r} className="py-2.5 px-3 text-center">
                  {r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {RBAC_PERMISSION_MODULES.map((mod) => (
              <tr key={mod}>
                <td className="py-3 pr-4 font-mono font-semibold text-[var(--text-primary)]">
                  {mod}
                </td>
                {roles.map((role) => {
                  const allowed = data.roleMatrix[role][mod];
                  return (
                    <td key={role} className="py-3 px-3 text-center">
                      <button
                        type="button"
                        disabled={busyRole === role}
                        onClick={() => togglePermission(role, mod)}
                        className={cn(
                          "rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors",
                          allowed
                            ? "bg-[#E5F4F6] text-[#0787A4]"
                            : "bg-[var(--bg-main)] text-[var(--text-muted)]",
                        )}
                      >
                        {allowed ? "Permitido" : "Restringido"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #084 — Invitaciones y accesos                                              */
/* -------------------------------------------------------------------------- */
export function StoreInvitationsView({
  initialData,
}: {
  initialData: TeamRbacWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await postTeamAction(data.store.slug, {
        action: "INVITE_MEMBER",
        email,
        role,
      });
      setData(res);
      setInviteLink(`/auth/accept-invite?token=${res.inviteToken}`);
      setEmail("");
      toast.success("Invitación creada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al invitar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(invitationId: string) {
    setBusy(true);
    try {
      const res = await postTeamAction(data.store.slug, {
        action: "REVOKE_INVITATION",
        invitationId,
      });
      setData(res);
      toast.success("Invitación revocada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al revocar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Accesos Pendientes · #084"
      title="Invitaciones y accesos"
      subtitle="Envía invitaciones con expiración de 7 días o revoca enlaces pendientes antes de su aceptación."
      kpis={[
        {
          label: "Pendientes",
          value: String(data.invitations.filter((i) => i.status === "PENDING").length),
          icon: <MailPlus className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Aceptadas",
          value: String(data.invitations.filter((i) => i.status === "ACCEPTED").length),
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Revocadas",
          value: String(data.invitations.filter((i) => i.status === "REVOKED").length),
          icon: <Trash2 className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Equipo activo",
          value: String(data.members.length),
          icon: <Users className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-5">
        <form
          onSubmit={handleInvite}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="text-[12px] font-semibold text-[var(--text-secondary)]">
              Correo del colaborador
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="equipo@tienda.com"
              required
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-[var(--text-secondary)]">
              Rol
            </label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "ADMIN" | "STAFF")
              }
              className="mt-1 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="STAFF">STAFF</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-xl bg-[#161A1C] px-5 text-[13px] font-semibold text-white"
          >
            Enviar invitación
          </button>
        </form>

        {inviteLink && (
          <div className="rounded-xl border border-[#0787A4]/30 bg-[#E5F4F6]/50 p-4 text-[12.5px]">
            <p className="font-semibold text-[#0787A4]">
              Enlace listo para compartir:
            </p>
            <code className="mt-1 block break-all font-mono">{inviteLink}</code>
          </div>
        )}

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.invitations.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[var(--text-muted)]">
              No hay invitaciones registradas aún.
            </p>
          ) : (
            data.invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {inv.email} · <span className="font-mono">{inv.role}</span>
                  </p>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Estado: {inv.status}
                  </p>
                </div>
                {inv.status === "PENDING" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRevoke(inv.id)}
                    className="rounded-xl bg-[#FCECEB] px-3 py-1.5 text-[12px] font-semibold text-[#E97870]"
                  >
                    Revocar
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}
