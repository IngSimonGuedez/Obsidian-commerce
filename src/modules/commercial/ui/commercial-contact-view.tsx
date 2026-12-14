"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Globe2,
  Mail,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";

interface CommercialContactViewProps {
  viewer: CommercialViewerSession;
}

export function CommercialContactView({ viewer }: CommercialContactViewProps) {
  const [fullName, setFullName] = useState(viewer.userFullName ?? "");
  const [workEmail, setWorkEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [countryCode, setCountryCode] = useState("CO");
  const [monthlyVolumeBand, setMonthlyVolumeBand] = useState("NEW_LAUNCH");
  const [topic, setTopic] = useState("SALES_INQUIRY");
  const [message, setMessage] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/commercial/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          workEmail,
          companyName,
          countryCode,
          monthlyVolumeBand,
          topic,
          message,
        }),
      });

      const payload = await res.json();

      if (!res.ok) {
        if (payload?.error?.fieldErrors) {
          setFieldErrors(payload.error.fieldErrors);
        }
        const msg =
          payload?.error?.message ??
          "No pudimos registrar tu consulta en este momento.";
        setFormError(msg);
        toast.error(msg);
        return;
      }

      setSubmittedRef(payload.lead.referenceCode);
      setMessage("");
      toast.success("Consulta comercial registrada", {
        description: `Código de seguimiento: ${payload.lead.referenceCode}`,
      });
    } catch {
      const msg = "Error de conexión al enviar el formulario.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CommercialSiteShell activeNav="contact" viewer={viewer}>
      {/* Dark Command Header */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-16">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <h1 className="text-[30px] sm:text-[42px] font-bold leading-tight tracking-[-0.03em] text-white">
              Contacto comercial y arquitectura Enterprise
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
              ¿Planeas migrar un catálogo amplio, operar múltiples tiendas regionales o resolver dudas de contratación? Nuestro equipo responde con criterio técnico directo.
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric 5 / 7 Split Workspace */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20">
        <div className="-mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Col 5: Direct Channels & Operational Commitments */}
          <aside className="split-card-floating lg:col-span-5 divide-y divide-[var(--border-color)] h-fit">
            <div className="p-6 flex items-start gap-3.5">
              <Clock className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
                  Tiempos de respuesta verificables
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Consultas comerciales y migraciones: respuesta en menos de 12 horas hábiles para toda Latinoamérica, España y Estados Unidos.
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-3.5">
              <Mail className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
                  Canales directos por área
                </h2>
                <dl className="mt-2 flex flex-col gap-1.5 text-[12.5px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-secondary)]">
                      Ventas y planes:
                    </dt>
                    <dd className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      ventas@obsidian.commerce
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-secondary)]">
                      Privacidad y cumplimiento:
                    </dt>
                    <dd className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      legal@obsidian.commerce
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="p-6 flex items-start gap-3.5">
              <Globe2 className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
              <div>
                <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
                  Cobertura regional nativa
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Acompañamos marcas en Colombia, México, Chile, Perú, Argentina, Brasil y operaciones globales en USD.
                </p>
              </div>
            </div>
          </aside>

          {/* Col 7: Validated Lead Form (`RF-02` / `CB-01`) */}
          <div className="split-card-floating lg:col-span-7 p-6 sm:p-8">
            {submittedRef ? (
              <div className="flex flex-col gap-4 py-6">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]">
                  <CheckCircle2 className="size-6" />
                </div>
                <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Recibimos tu solicitud comercial
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  Hemos asignado el expediente{" "}
                  <strong className="font-mono-tech font-bold text-[var(--text-primary)] tabular-nums">
                    {submittedRef}
                  </strong>
                  . Te escribiremos a{" "}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {workEmail}
                  </strong>{" "}
                  con una respuesta concreta para {companyName}.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="obsidian-pressable rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-[12.5px] font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Enviar otra consulta
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
                <div className="border-b border-[var(--border-color)] pb-4">
                  <h2 className="text-[19px] font-bold text-[var(--text-primary)]">
                    Cuéntanos sobre tu operación comercial
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                    Todos los campos marcados son validados antes de asignar especialista.
                  </p>
                </div>

                {formError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[var(--accent-coral)]/45 bg-[var(--accent-coral-soft)] px-4 py-3 text-[12.5px] font-medium text-[var(--accent-coral-text)]"
                  >
                    {formError}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-name"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      Nombre y apellido *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Valentina Rojas"
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    />
                    {fieldErrors.fullName ? (
                      <span className="text-[11.5px] font-medium text-[var(--accent-coral-text)]">
                        {fieldErrors.fullName}
                      </span>
                    ) : null}
                  </div>

                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-email"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      Correo corporativo o comercial *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      placeholder="valentina@marca.com"
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    />
                    {fieldErrors.workEmail ? (
                      <span className="text-[11.5px] font-medium text-[var(--accent-coral-text)]">
                        {fieldErrors.workEmail}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-company"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      Marca o empresa *
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ej. Casa Andina Studio"
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    />
                    {fieldErrors.companyName ? (
                      <span className="text-[11.5px] font-medium text-[var(--accent-coral-text)]">
                        {fieldErrors.companyName}
                      </span>
                    ) : null}
                  </div>

                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-country"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      País principal
                    </label>
                    <select
                      id="contact-country"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    >
                      <option value="CO">Colombia</option>
                      <option value="MX">México</option>
                      <option value="CL">Chile</option>
                      <option value="PE">Perú</option>
                      <option value="AR">Argentina</option>
                      <option value="BR">Brasil</option>
                      <option value="US">Estados Unidos / Global</option>
                      <option value="ES">España</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-topic"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      Motivo de la consulta
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    >
                      <option value="SALES_INQUIRY">
                        Evaluación comercial de planes
                      </option>
                      <option value="ENTERPRISE_MIGRATION">
                        Migración Enterprise / Multi-tienda
                      </option>
                      <option value="PARTNERSHIPS">
                        Alianzas y agencias
                      </option>
                      <option value="COMPLIANCE_LEGAL">
                        Privacidad y cumplimiento legal
                      </option>
                    </select>
                  </div>

                  <div className="studio-field flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-volume"
                      className="text-[12px] font-semibold text-[var(--text-primary)]"
                    >
                      Volumen mensual estimado (USD)
                    </label>
                    <select
                      id="contact-volume"
                      value={monthlyVolumeBand}
                      onChange={(e) => setMonthlyVolumeBand(e.target.value)}
                      className="studio-control h-11 w-full rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
                    >
                      <option value="NEW_LAUNCH">
                        Lanzamiento / Nueva tienda
                      </option>
                      <option value="UP_TO_10K">Hasta US$ 10,000 / mes</option>
                      <option value="10K_TO_100K">
                        US$ 10,000 – US$ 100,000 / mes
                      </option>
                      <option value="OVER_100K">Más de US$ 100,000 / mes</option>
                    </select>
                  </div>
                </div>

                <div className="studio-field flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-message"
                    className="text-[12px] font-semibold text-[var(--text-primary)]"
                  >
                    Detalles de tu proyecto o consulta *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Indica cantidad aproximada de productos, países donde vendes o integraciones requeridas..."
                    className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--text-primary)]"
                  />
                  {fieldErrors.message ? (
                    <span className="text-[11.5px] font-medium text-[var(--accent-coral-text)]">
                      {fieldErrors.message}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                    <ShieldCheck className="size-3.5 text-[var(--accent-teal)]" />
                    <span>Protegido con validación anti-spam y cifrado.</span>
                  </span>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13px] font-semibold text-[var(--btn-teal-text)] hover:brightness-110 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="size-3.5" />
                    <span>
                      {submitting ? "Enviando solicitud..." : "Enviar consulta"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
