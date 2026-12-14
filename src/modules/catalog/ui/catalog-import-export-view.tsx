"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  parseCatalogCsvRows,
  type CatalogImportExportWorkspace,
} from "@/modules/catalog/catalog-csv.service";
import type { CatalogCsvDuplicateStrategy } from "@/shared/db/schema";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

/**
 * `#038` Bulk CSV Catalog Import & Export Workbench (`/stores/[storeSlug]/products/import-export`).
 */
export function CatalogImportExportView({
  initialWorkspace,
}: {
  initialWorkspace: CatalogImportExportWorkspace;
}) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [filename, setFilename] = useState("lote-catalogo.csv");
  const [csvContent, setCsvContent] = useState(
    initialWorkspace.sampleTemplateCsv,
  );
  const [duplicateStrategy, setDuplicateStrategy] =
    useState<CatalogCsvDuplicateStrategy>("REJECT_DUPLICATES");
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => parseCatalogCsvRows(csvContent), [csvContent]);

  function handleDownloadTemplate() {
    const blob = new Blob([workspace.sampleTemplateCsv], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plantilla-catalogo-${workspace.store.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileSelection(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    const text = await file.text();
    setCsvContent(text);
  }

  async function handleConfirmImport(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (preview.errors.length > 0 || preview.rows.length === 0) {
      toast.error("Corrige las filas con errores antes de importar el lote.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/stores/${workspace.store.slug}/catalog/csv`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename,
            csvContent,
            duplicateStrategy,
          }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo importar el archivo CSV.",
        );
      }

      setWorkspace(payload.workspace);
      toast.success(
        `Lote importado: ${payload.job.importedCount} productos creados (${payload.job.skippedCount} omitidos)`,
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error durante la importación CSV.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const quotaLabel =
    workspace.quota.maxProducts === null
      ? `${workspace.quota.activeOrDraftProductsCount} productos activos · Plan ${workspace.store.planTier} ilimitado`
      : `${workspace.quota.activeOrDraftProductsCount} / ${workspace.quota.maxProducts} productos usados · ${workspace.quota.remainingSlots} cupos disponibles (${workspace.store.planTier})`;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/stores/${workspace.store.slug}/products`}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-header-muted)] hover:text-white"
            >
              <ArrowLeft className="size-3.5" />
              <span>Volver al catálogo de productos</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-4 text-[12px] font-semibold text-white cursor-pointer"
              >
                <FileSpreadsheet className="size-3.5 text-[#7FE0F5]" />
                <span>Descargar plantilla CSV</span>
              </button>

              <a
                href={`/api/stores/${workspace.store.slug}/catalog/csv`}
                className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D] hover:bg-[#F1F4F5]"
              >
                <Download className="size-3.5 text-[#0787A4]" />
                <span>
                  Exportar catálogo ({workspace.totalExportableVariantsCount} SKUs)
                </span>
              </a>
            </div>
          </div>

          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Importar y exportar productos por CSV
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Operación masiva transaccional con validación RFC-4180, control de cupos por plan y asiento automático en Kardex.
            </p>
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating flex flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Capacidad del catálogo y moneda base
            </p>
            <p className="mt-1 text-[14.5px] font-bold text-[var(--text-primary)] tabular-nums">
              {quotaLabel} · Precios en unidad menor ({workspace.store.currencyCode})
            </p>
          </div>
          <Link
            href={`/stores/${workspace.store.slug}/billing/plans`}
            className="text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline"
          >
            Ampliar límite de plan
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleConfirmImport}
          className="split-card p-6 lg:col-span-6 flex flex-col gap-5"
        >
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              1. Cargar archivo o editar lote CSV
            </h2>
            <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
              Columnas obligatorias:{" "}
              <code className="font-mono-tech text-[11.5px]">
                sku, title, price_minor
              </code>
              .
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="csv-file-upload"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Seleccionar archivo .csv desde tu equipo
            </label>
            <input
              id="csv-file-upload"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileSelection}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[12.5px] text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="csv-raw-editor"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Contenido CSV ({filename})
            </label>
            <textarea
              id="csv-raw-editor"
              rows={9}
              value={csvContent}
              onChange={(e) => setCsvContent(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 font-mono-tech text-[11.5px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-[12px] font-semibold text-[var(--text-primary)]">
              Política ante SKUs existentes en la tienda
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[12.5px] cursor-pointer">
                <input
                  type="radio"
                  name="duplicateStrategy"
                  checked={duplicateStrategy === "REJECT_DUPLICATES"}
                  onChange={() => setDuplicateStrategy("REJECT_DUPLICATES")}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-[var(--text-primary)]">
                    Rechazar si hay duplicados
                  </strong>
                  <span className="text-[11.5px] text-[var(--text-secondary)]">
                    Aborta todo el lote si un SKU ya existe.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[12.5px] cursor-pointer">
                <input
                  type="radio"
                  name="duplicateStrategy"
                  checked={duplicateStrategy === "SKIP_EXISTING"}
                  onChange={() => setDuplicateStrategy("SKIP_EXISTING")}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-[var(--text-primary)]">
                    Omitir SKUs existentes
                  </strong>
                  <span className="text-[11.5px] text-[var(--text-secondary)]">
                    Importa únicamente las filas con SKU nuevo.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={
              submitting || preview.rows.length === 0 || preview.errors.length > 0
            }
            className="obsidian-pressable inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Upload className="size-4" />
            <span>
              {submitting
                ? "Ejecutando importación ACID..."
                : `Confirmar importación (${preview.rows.length} filas válidas)`}
            </span>
          </button>
        </form>

        <div className="lg:col-span-6 flex flex-col gap-6">
          <section className="split-card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                2. Previsualización y diagnóstico fila por fila
              </h2>
              <span className="font-mono-tech text-[11.5px] font-semibold tabular-nums text-[var(--text-secondary)]">
                {preview.rows.length} válidas · {preview.errors.length} errores
              </span>
            </div>

            {preview.errors.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2">
                {preview.errors.map((err) => (
                  <li
                    key={`${err.rowNumber}-${err.sku}`}
                    className="flex items-start gap-2 rounded-xl bg-[var(--accent-coral-soft)] p-3 text-[12.5px] text-[var(--accent-coral-text)]"
                  >
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Fila {err.rowNumber} ({err.sku}):</strong>{" "}
                      {err.message}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            {preview.rows.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                      <th className="pb-2.5 pr-3">SKU</th>
                      <th className="pb-2.5 px-2">Título</th>
                      <th className="pb-2.5 px-2 text-right">Precio (minor)</th>
                      <th className="pb-2.5 pl-2 text-right">Stock Kardex</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {preview.rows.slice(0, 8).map((row) => (
                      <tr key={`${row.rowNumber}-${row.sku}`}>
                        <td className="py-2.5 pr-3 font-mono-tech font-semibold text-[var(--text-primary)] tabular-nums">
                          {row.sku}
                        </td>
                        <td className="py-2.5 px-2 text-[var(--text-primary)]">
                          {row.title}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-tech tabular-nums">
                          {row.priceMinor}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono-tech tabular-nums text-[var(--accent-teal-text)]">
                          {row.stockOnHand}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <section className="split-card p-6">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Historial reciente de importaciones
            </h2>
            {workspace.recentJobs.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-[var(--text-secondary)]">
                Aún no se han ejecutado lotes CSV en este comercio.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-[12.5px]">
                {workspace.recentJobs.map((job) => (
                  <li
                    key={job.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="size-4 shrink-0 text-[var(--accent-teal)]" />
                      <span className="truncate font-semibold text-[var(--text-primary)]">
                        {job.filename}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono-tech text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                      +{job.importedCount} creados · {job.skippedCount} omitidos
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </SplitPageFrame>
  );
}
