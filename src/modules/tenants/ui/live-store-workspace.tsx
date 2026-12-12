"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Globe, Layers } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonClassName } from "@/shared/ui/button";
import { StatusBadge } from "@/shared/ui/status-badge";

/**
 * Live contextual Merchant Workspace (`/stores/[storeSlug]`) confirming real PostgreSQL
 * tenant isolation, onboarding attributes, and verified-email publication gating.
 */
export function LiveStoreWorkspace({
  userFullName,
  userEmail,
  emailVerified,
  store,
  role,
  profile,
}: {
  userFullName: string;
  userEmail: string;
  emailVerified: boolean;
  store: {
    id: string;
    slug: string;
    name: string;
    status: "DRAFT" | "ACTIVE" | "SUSPENDED";
    planTier: string;
    countryCode: string;
    defaultCurrencyCode: string;
    timezone: string;
  };
  role: string;
  profile: {
    companyName: string;
    businessType: string;
    commercialCategory: string;
    productFocus: string;
    themeTemplateId: string;
    paymentMethods: string[];
    shippingMethods: string[];
  } | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(store.status);
  const [publishing, setPublishing] = useState(false);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch(`/api/stores/${store.slug}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo publicar la tienda.");
        return;
      }
      setStatus("ACTIVE");
      toast.success(`Tienda "${store.name}" publicada y abierta al público.`);
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };

  const handleQuickVerify = async () => {
    const res = await fetch("/api/auth/me", { method: "POST" });
    const data = await res.json();
    if (data.devVerificationUrl) {
      router.push(data.devVerificationUrl);
      return;
    }
    toast.success("Enlace de verificación enviado a tu correo.");
  };

  return (
    <div className="min-h-screen px-6 py-9 sm:px-14 sm:py-12 flex flex-col gap-12">
      {/* Top Contextual Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-6">
        <div className="flex items-center gap-4">
          <Link href="/stores" className="inline-flex items-center gap-3">
            <svg viewBox="0 0 36 36" className="size-7 shrink-0" aria-hidden="true">
              <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
              <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
              <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
            </svg>
            <span className="text-sm font-medium text-obsidian-smoke">
              {store.name}
            </span>
          </Link>
          <span className="font-mono-tech text-xs text-obsidian-muted">
            /stores/{store.slug}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link href="/stores" className="text-obsidian-secondary hover:text-obsidian-smoke">
            Cambiar de tienda
          </Link>
          <Link
            href="/design-system"
            className="inline-flex items-center gap-1.5 text-obsidian-turquoise hover:underline"
          >
            <Layers className="size-3.5" aria-hidden="true" />
            <span>Taller UI</span>
          </Link>
        </div>
      </header>

      {/* Asymmetrical Store Command Hero */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        <div className="xl:col-span-7 flex flex-col gap-5">
          <span className="inline-block h-[1.5px] w-7 bg-obsidian-turquoise" aria-hidden="true" />
          <div className="flex items-center gap-3">
            <StatusBadge
              status={status === "ACTIVE" ? "delivered" : "pending"}
              label={status === "ACTIVE" ? "Tienda publicada (ACTIVE)" : "Borrador privado (DRAFT)"}
            />
            <span className="font-mono-tech text-xs text-obsidian-muted">
              Plan {store.planTier} · Rol {role}
            </span>
          </div>

          <h1 className="text-4xl sm:text-[48px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke">
            {store.name}
            <span className="block font-editorial italic text-obsidian-amber font-normal mt-1">
              {profile?.commercialCategory ?? "Arquitectura lista para operar."}
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-obsidian-secondary">
            Comercio real persistido en PostgreSQL para <strong>{userFullName}</strong> ({userEmail}) bajo aislamiento multi-tenant <code className="font-mono-tech text-xs text-obsidian-smoke">{store.id}</code>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {status !== "ACTIVE" ? (
              emailVerified ? (
                <Button
                  variant="turquoise"
                  disabled={publishing}
                  onClick={() => void handlePublish()}
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  <span>{publishing ? "Publicando..." : "Publicar tienda ahora"}</span>
                </Button>
              ) : (
                <Button variant="amber-line" onClick={() => void handleQuickVerify()}>
                  <span>Verificar correo para publicar tienda</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              )
            ) : (
              <div className="inline-flex items-center gap-2 text-xs text-obsidian-turquoise">
                <Globe className="size-4" aria-hidden="true" />
                <span>Escaparate habilitado en {store.slug}.localhost:3000</span>
              </div>
            )}

            <Link
              href="/onboarding"
              className={buttonClassName({ variant: "architectural" })}
            >
              Abrir otra tienda
            </Link>
          </div>
        </div>

        {/* Right 5-Col Onboarding Specification Dossier */}
        <aside className="xl:col-span-5 border border-[var(--frame-amber)] bg-obsidian-graphite/80 p-7 flex flex-col gap-6">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-obsidian-amber">
              Ficha Técnica del Tenant
            </span>
            <p className="mt-1 text-lg font-light text-obsidian-smoke">
              {profile?.companyName ?? store.name}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-[var(--hairline-subtle)] pt-5 text-xs">
            <div>
              <dt className="text-obsidian-muted uppercase text-[10px] tracking-[0.12em]">
                País &amp; Moneda
              </dt>
              <dd className="mt-1 font-mono-tech text-obsidian-smoke">
                {store.countryCode} · {store.defaultCurrencyCode}
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase text-[10px] tracking-[0.12em]">
                Huso Horario
              </dt>
              <dd className="mt-1 font-mono-tech text-obsidian-smoke">
                {store.timezone}
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase text-[10px] tracking-[0.12em]">
                Tipo de Productos
              </dt>
              <dd className="mt-1 text-obsidian-secondary">
                {profile?.productFocus ?? "PHYSICAL"} ({profile?.businessType ?? "D2C"})
              </dd>
            </div>
            <div>
              <dt className="text-obsidian-muted uppercase text-[10px] tracking-[0.12em]">
                Plantilla Base
              </dt>
              <dd className="mt-1 text-obsidian-secondary">
                {profile?.themeTemplateId ?? "obsidian-monolith"}
              </dd>
            </div>
          </dl>

          {profile && (
            <div className="border-t border-[var(--hairline-subtle)] pt-4 flex flex-col gap-2 text-xs text-obsidian-secondary">
              <p>
                <span className="text-obsidian-muted">Pagos preconfigurados:</span>{" "}
                {profile.paymentMethods.join(", ")}
              </p>
              <p>
                <span className="text-obsidian-muted">Logística inicial:</span>{" "}
                {profile.shippingMethods.join(", ")}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
