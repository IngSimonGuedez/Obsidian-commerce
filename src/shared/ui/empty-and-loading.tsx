import React from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";

export interface EditorialEmptyStateProps {
  coordinate?: string;
  title: string;
  editorialPhrase: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Architectural Empty State using fine 1px wireframe geometry instead of generic clipart.
 */
export function EditorialEmptyState({
  coordinate = ".00",
  title,
  editorialPhrase,
  description,
  actionLabel,
  onAction,
  className,
}: EditorialEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start justify-between gap-6 border border-[var(--hairline-subtle)] bg-obsidian-deep/60 p-8 sm:p-10 md:flex-row md:items-center",
        className,
      )}
    >
      <div className="flex flex-col gap-3 max-w-md">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-muted">
          {coordinate} / Espacio sin registros
        </span>
        <h3 className="text-2xl font-light tracking-[-0.025em] text-obsidian-smoke">
          {title}{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            {editorialPhrase}
          </span>
        </h3>
        <p className="text-sm leading-relaxed text-obsidian-secondary">
          {description}
        </p>
        {actionLabel && onAction && (
          <div className="pt-2">
            <Button variant="turquoise" size="sm" onClick={onAction}>
              <span>{actionLabel}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {/* Crisp Architectural Wireframe Geometry (Impeccable approved geometry, zero doodle SVG) */}
      <svg
        viewBox="0 0 180 120"
        className="h-28 w-44 shrink-0 opacity-75"
        aria-hidden="true"
      >
        <polygon
          points="90,14 156,48 90,82 24,48"
          fill="none"
          stroke="var(--obsidian-blue-gray)"
          strokeWidth="1"
        />
        <polygon
          points="90,34 156,68 90,102 24,68"
          fill="none"
          stroke="var(--obsidian-mid-gray)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <line
          x1="90"
          y1="14"
          x2="90"
          y2="102"
          stroke="var(--obsidian-amber)"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

/**
 * Directional matte studio-light skeleton loader (`CLS = 0`) avoiding generic `animate-pulse`.
 */
export function MonolithSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Cargando datos de la tienda"
      className="flex flex-col gap-5 border border-[var(--hairline-subtle)] bg-obsidian-surface/65 p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="obsidian-skeleton-sweep h-4 w-40" />
        <div className="obsidian-skeleton-sweep h-3 w-20" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((k) => (
          <div key={k} className="obsidian-skeleton-sweep h-24 w-full" />
        ))}
      </div>

      <div className="divide-y divide-[var(--hairline-subtle)]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-3.5">
            <div className="obsidian-skeleton-sweep h-3.5 w-1/3" />
            <div className="obsidian-skeleton-sweep h-3.5 w-1/4" />
            <div className="obsidian-skeleton-sweep h-3.5 w-16" />
          </div>
        ))}
      </div>
      <span className="sr-only">Cargando interfaz...</span>
    </div>
  );
}
