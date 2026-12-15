"use client";

import React, { useState } from "react";
import {
  Activity,
  FileText,
  Layers,
  Lock,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { PlatformSecurityOpsWorkspaceView } from "@/modules/superadmin/platform-security-ops.service";
import type {
  AnnouncementSeverity,
  MarketplaceAppApprovalStatus,
  PlatformRole,
  SecurityBlockSeverity,
} from "@/shared/db/schema";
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
  kpis,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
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
      {children}
    </SplitPageFrame>
  );
}

async function postPlatformOps(
  body: Record<string, unknown>,
): Promise<PlatformSecurityOpsWorkspaceView> {
  const res = await fetch("/api/admin/platform-ops", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error al ejecutar operación.");
  }
  return json.workspace;
}

/* -------------------------------------------------------------------------- */
/* #126 — Aplicaciones globales                                               */
/* -------------------------------------------------------------------------- */
export function SuperadminAppsView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  async function handleStatus(
    appSlug: string,
    approvalStatus: MarketplaceAppApprovalStatus,
  ) {
    setBusySlug(appSlug);
    try {
      const next = await postPlatformOps({
        action: "UPDATE_APP_STATUS",
        appSlug,
        approvalStatus,
      });
      setData(next);
      toast.success(`Aplicación ${appSlug} actualizada a ${approvalStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Ecosistema SaaS · #126"
      title="Aplicaciones globales del marketplace"
      subtitle="Aprueba, destaca o suspende integraciones visibles en /integrations y en las tiendas."
      kpis={[
        {
          label: "Total apps",
          value: String(data.apps.length),
          icon: <Layers className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Aprobadas",
          value: String(data.apps.filter((a) => a.approvalStatus === "APPROVED").length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Suspendidas",
          value: String(data.apps.filter((a) => a.approvalStatus === "SUSPENDED").length),
          icon: <ShieldAlert className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Tiendas activas",
          value: String(data.metrics.totalStores),
          icon: <Activity className="size-4" />,
          iconTone: "peach",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {data.apps.map((app) => (
          <div
            key={app.appSlug}
            className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-[15px] font-bold text-[var(--text-primary)]">
                {app.name}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {app.category} · {app.developer} ·{" "}
                <span className="font-mono">{app.appSlug}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={app.approvalStatus}
                disabled={busySlug === app.appSlug}
                onChange={(e) =>
                  handleStatus(
                    app.appSlug,
                    e.target.value as MarketplaceAppApprovalStatus,
                  )
                }
                className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12.5px] font-semibold"
              >
                <option value="APPROVED">APPROVED</option>
                <option value="PENDING">PENDING</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #128 — Personal y administradores                                          */
/* -------------------------------------------------------------------------- */
export function SuperadminStaffView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleRole(targetUserId: string, platformRole: PlatformRole) {
    setBusyId(targetUserId);
    try {
      const next = await postPlatformOps({
        action: "UPDATE_STAFF_ROLE",
        targetUserId,
        platformRole,
      });
      setData(next);
      toast.success("Rol de plataforma actualizado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar rol.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Gobierno Interno · #128"
      title="Personal y administradores"
      subtitle="Asigna o revoca privilegios SUPERADMIN con protección anti-lockout."
      kpis={[
        {
          label: "Cuentas listadas",
          value: String(data.staff.length),
          icon: <Users className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Superadmins",
          value: String(data.staff.filter((s) => s.platformRole === "PLATFORM_SUPERADMIN").length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Bloqueos activos",
          value: String(data.metrics.activeBlocks),
          icon: <Lock className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Latencia BD",
          value: `${data.metrics.databaseLatencyMs} ms`,
          icon: <Activity className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {data.staff.map((member) => (
          <div
            key={member.id}
            className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                {member.fullName}
              </p>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {member.email}
              </p>
            </div>
            <select
              value={member.platformRole}
              disabled={busyId === member.id}
              onChange={(e) =>
                handleRole(member.id, e.target.value as PlatformRole)
              }
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12.5px] font-semibold"
            >
              <option value="PLATFORM_SUPERADMIN">PLATFORM_SUPERADMIN</option>
              <option value="USER">USER</option>
            </select>
          </div>
        ))}
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #129 — Roles internos                                                      */
/* -------------------------------------------------------------------------- */
export function SuperadminRolesView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  return (
    <ObsidianSplitLayout
      eyebrow="Control de Acceso Interno · #129"
      title="Roles y permisos de plataforma"
      subtitle="Definición normativa de capacidades operativas para el equipo operador del SaaS."
      kpis={[
        {
          label: "Roles internos",
          value: String(initialData.internalRoles.length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Superadmins activos",
          value: String(
            initialData.staff.filter((s) => s.platformRole === "PLATFORM_SUPERADMIN").length,
          ),
          icon: <Users className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Auditoría",
          value: "Inmutable",
          icon: <FileText className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Anti-lockout",
          value: "Activo",
          icon: <Lock className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {initialData.internalRoles.map((role) => (
          <article
            key={role.role}
            className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <span className="rounded-full bg-[#E5F4F6] px-3 py-1 font-mono text-[11.5px] font-semibold text-[#0787A4]">
              {role.role}
            </span>
            <h2 className="mt-3 text-[17px] font-bold text-[var(--text-primary)]">
              {role.title}
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)]">
              {role.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {role.capabilities.map((cap) => (
                <code
                  key={cap}
                  className="rounded-md bg-[var(--bg-main)] px-2.5 py-1 font-mono text-[11.5px] text-[var(--text-primary)]"
                >
                  {cap}
                </code>
              ))}
            </div>
          </article>
        ))}
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #131 — Anuncios globales                                                   */
/* -------------------------------------------------------------------------- */
export function SuperadminAnnouncementsView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [severity, setSeverity] = useState<AnnouncementSeverity>("INFO");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postPlatformOps({
        action: "CREATE_ANNOUNCEMENT",
        title,
        body,
        severity,
      });
      setData(next);
      setTitle("");
      setBody("");
      toast.success("Anuncio global publicado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al publicar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Comunicación SaaS · #131"
      title="Anuncios globales"
      subtitle="Publica avisos de mantenimiento, lanzamientos o alertas operativas para todos los comercios."
      kpis={[
        {
          label: "Total anuncios",
          value: String(data.announcements.length),
          icon: <Megaphone className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Activos",
          value: String(data.announcements.filter((a) => a.isActive).length),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Críticos",
          value: String(
            data.announcements.filter((a) => a.severity === "CRITICAL").length,
          ),
          icon: <ShieldAlert className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Comercios destino",
          value: String(data.metrics.totalStores),
          icon: <Activity className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-5">
        <form
          onSubmit={handleCreate}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del anuncio"
              required
              className="sm:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as AnnouncementSeverity)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="INFO">INFO</option>
              <option value="WARNING">WARNING</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Mensaje detallado para los comerciantes..."
            rows={2}
            required
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3 text-[13px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#161A1C] px-5 py-2 text-[13px] font-semibold text-white"
          >
            Publicar anuncio
          </button>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.announcements.map((a) => (
            <div
              key={a.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                  [{a.severity}] {a.title}
                </p>
                <p className="text-[13px] text-[var(--text-secondary)]">{a.body}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const next = await postPlatformOps({
                    action: "TOGGLE_ANNOUNCEMENT",
                    announcementId: a.id,
                    isActive: !a.isActive,
                  });
                  setData(next);
                }}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[12px] font-semibold"
              >
                {a.isActive ? "Desactivar" : "Activar"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #135 — Registros y auditoría inmutable                                     */
/* -------------------------------------------------------------------------- */
export function SuperadminAuditLogsView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  const [filter, setFilter] = useState("");
  const logs = initialData.auditLogs.filter(
    (l) =>
      !filter ||
      l.action.toLowerCase().includes(filter.toLowerCase()) ||
      (l.actorEmail ?? "").toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <ObsidianSplitLayout
      eyebrow="Trazabilidad Inmutable · #135"
      title="Registros y auditoría"
      subtitle="Bitácora global de acciones críticas ejecutadas en toda la plataforma."
      kpis={[
        {
          label: "Registros recientes",
          value: String(initialData.auditLogs.length),
          icon: <FileText className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tiendas monitoreadas",
          value: String(initialData.metrics.totalStores),
          icon: <Activity className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Webhooks activos",
          value: String(initialData.metrics.activeWebhooks),
          icon: <Layers className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Integridad",
          value: "Append-only",
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Buscar por acción o correo del actor..."
          className="mb-4 h-9 w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
        />
        <div className="divide-y divide-[var(--border-subtle)]">
          {logs.map((l) => (
            <div
              key={l.id}
              className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                  {l.action}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {l.entityType} · {l.entityId}
                  {l.actorEmail ? ` · ${l.actorEmail}` : ""}
                </p>
              </div>
              <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                {new Date(l.createdAt).toLocaleString("es-CO")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #136 — Seguridad y accesos                                                 */
/* -------------------------------------------------------------------------- */
export function SuperadminSecurityView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [ipOrCidr, setIpOrCidr] = useState("");
  const [reason, setReason] = useState("");
  const [severity, setSeverity] = useState<SecurityBlockSeverity>("HIGH");
  const [busy, setBusy] = useState(false);

  async function handleBlock(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postPlatformOps({
        action: "CREATE_SECURITY_BLOCK",
        ipOrCidr,
        reason,
        severity,
      });
      setData(next);
      setIpOrCidr("");
      setReason("");
      toast.success("Regla de bloqueo de seguridad registrada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo bloquear IP.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianSplitLayout
      eyebrow="Defensa Perimetral · #136"
      title="Seguridad y accesos"
      subtitle="Administra bloqueos de IP/CIDR por abuso con protección de loopback administrativo."
      kpis={[
        {
          label: "Bloqueos activos",
          value: String(data.securityBlocks.filter((b) => b.isActive).length),
          icon: <Lock className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Total reglas",
          value: String(data.securityBlocks.length),
          icon: <ShieldAlert className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "TOTP RFC 6238",
          value: "Disponible",
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Anti-lockout",
          value: "Activo",
          icon: <Activity className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-5">
        <form
          onSubmit={handleBlock}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          <input
            value={ipOrCidr}
            onChange={(e) => setIpOrCidr(e.target.value)}
            placeholder="IP o CIDR (ej. 198.51.100.42)"
            required
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 font-mono text-[13px]"
          />
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motivo del bloqueo"
            required
            className="sm:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          />
          <div className="flex gap-2">
            <select
              value={severity}
              onChange={(e) =>
                setSeverity(e.target.value as SecurityBlockSeverity)
              }
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12.5px]"
            >
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="h-10 flex-1 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
            >
              Bloquear
            </button>
          </div>
        </form>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
          {data.securityBlocks.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[var(--text-muted)]">
              No hay direcciones IP bloqueadas actualmente.
            </p>
          ) : (
            data.securityBlocks.map((b) => (
              <div
                key={b.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-mono text-[14px] font-bold text-[var(--text-primary)]">
                    {b.ipOrCidr} · {b.severity}
                  </p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {b.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const next = await postPlatformOps({
                      action: "TOGGLE_SECURITY_BLOCK",
                      blockId: b.id,
                      isActive: !b.isActive,
                    });
                    setData(next);
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[12px] font-semibold"
                >
                  {b.isActive ? "Levantar bloqueo" : "Reactivar"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </ObsidianSplitLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* #138 — Estado de la plataforma                                             */
/* -------------------------------------------------------------------------- */
export function SuperadminSystemStatusView({
  initialData,
}: {
  initialData: PlatformSecurityOpsWorkspaceView;
}) {
  return (
    <ObsidianSplitLayout
      eyebrow="Telemetría de Servicios · #138"
      title="Estado de la plataforma"
      subtitle="Sondas en vivo de PostgreSQL multi-tenant, motor de webhooks, autenticación y proveedores."
      kpis={[
        {
          label: "Latencia PostgreSQL",
          value: `${initialData.metrics.databaseLatencyMs} ms`,
          icon: <Activity className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Tiendas activas",
          value: String(initialData.metrics.totalStores),
          icon: <Layers className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Webhooks suscritos",
          value: String(initialData.metrics.activeWebhooks),
          icon: <ShieldCheck className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Bloqueos activos",
          value: String(initialData.metrics.activeBlocks),
          icon: <Lock className="size-4" />,
          iconTone: "coral",
        },
      ]}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {initialData.systemServices.map((svc) => (
          <article
            key={svc.service}
            className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
                {svc.service}
              </h2>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                  svc.status === "OPERATIONAL"
                    ? "bg-[#E5F4F6] text-[#0787A4]"
                    : "bg-[#FCECEB] text-[#E97870]",
                )}
              >
                {svc.status}
              </span>
            </div>
            <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
              {svc.detail}
            </p>
            <p className="mt-3 font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
              Latencia medida: {svc.latencyMs} ms
            </p>
          </article>
        ))}
      </div>
    </ObsidianSplitLayout>
  );
}
