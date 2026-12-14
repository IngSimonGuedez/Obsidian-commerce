"use client";

import React, { useId } from "react";
import { cn } from "@/shared/lib/cn";

export interface SplitKpiCardProps {
  label: string;
  value: string;
  deltaText?: string;
  trend?: "positive" | "negative" | "neutral";
  icon?: React.ReactNode;
  iconTone?: "teal" | "coral" | "peach";
  sparkline?: readonly number[];
  onClick?: () => void;
}

const ICON_TONE_CLASSES = {
  teal: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]",
  coral: "bg-[var(--accent-coral-soft)] text-[var(--accent-coral)]",
  peach: "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
} as const;

/**
 * Compact smooth SVG sparkline inside Split KPI cards (teal upward or coral downward).
 */
export function MiniSparkline({
  points,
  tone = "positive",
}: {
  points: readonly number[];
  tone?: "positive" | "negative" | "neutral";
}) {
  const gradId = `spark-${useId().replace(/:/g, "")}`;
  const safe = points.length >= 2 ? points : [12, 16, 14, 20, 26];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(1, max - min);
  const w = 68;
  const h = 30;
  const pad = 3;

  const coords = safe.map((v, i) => ({
    x: pad + (i / (safe.length - 1)) * (w - pad * 2),
    y: h - pad - ((v - min) / span) * (h - pad * 2),
  }));

  const path = coords.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = arr[idx - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, "");

  const area = `${path} L ${coords[coords.length - 1].x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`;
  const strokeVar =
    tone === "negative"
      ? "var(--accent-coral)"
      : tone === "neutral"
        ? "var(--text-muted)"
        : "var(--accent-teal)";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-8 w-[72px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeVar} stopOpacity="0.22" />
          <stop offset="100%" stopColor={strokeVar} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} className="motion-spark-area" />
      <path
        d={path}
        fill="none"
        stroke={strokeVar}
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={1}
        className="motion-spark-line"
      />
    </svg>
  );
}

/**
 * Floating KPI card straddling the dark-to-stone transition seam.
 */
export function SplitKpiCard({
  label,
  value,
  deltaText,
  trend = "positive",
  icon,
  iconTone = "teal",
  sparkline,
  onClick,
}: SplitKpiCardProps) {
  const Tag = onClick ? "button" : "article";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "split-card-floating split-card-interactive flex items-center justify-between gap-3 px-5 py-4 text-left",
        onClick
          ? "obsidian-pressable cursor-pointer hover:border-[var(--border-strong)]"
          : "",
      )}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {icon ? (
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-2xl",
              ICON_TONE_CLASSES[iconTone],
            )}
            aria-hidden="true"
          >
            {icon}
          </div>
        ) : null}

        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)] truncate">
            {label}
          </p>
          <p className="mt-1 text-[24px] sm:text-[26px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums truncate">
            {value}
          </p>
          {deltaText ? (
            <p className="mt-1.5 text-[11px] font-medium truncate">
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  trend === "negative"
                    ? "text-[var(--accent-coral-text)]"
                    : trend === "neutral"
                      ? "text-[var(--text-muted)]"
                      : "text-[var(--accent-teal-text)]",
                )}
              >
                {deltaText}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {sparkline ? <MiniSparkline points={sparkline} tone={trend} /> : null}
    </Tag>
  );
}

/**
 * Full-bleed Architectural Split Page Layout:
 * - Upper `#161A1C` Dark Carbon Hero Band with subtle drafting geometry (`headerContent`)
 * - Optional 4-card KPI grid (`kpiCards`) OR bespoke custom overlap slab (`overlapContent`)
 *   so each page can own a distinct architectural silhouette instead of repeating 4 boxes!
 * - Stone-tinted `#F3F5F7` Workspace (`--bg-main`) giving pure `#FFFFFF` surfaces crisp depth
 */
export function SplitPageFrame({
  headerContent,
  kpiCards,
  overlapContent,
  children,
}: {
  headerContent: React.ReactNode;
  kpiCards?: React.ReactNode;
  overlapContent?: React.ReactNode;
  children: React.ReactNode;
}) {
  const hasOverlap = Boolean(kpiCards || overlapContent);

  return (
    <div className="flex flex-col min-h-[calc(100vh-76px)]">
      {/* Unified Header-Matched Upper Hero Band */}
      <section
        className={cn(
          "split-hero-surface text-[var(--text-inverse)] px-5 sm:px-8 lg:px-10 pt-5",
          hasOverlap ? "pb-14" : "pb-6",
        )}
      >
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px]">
          {headerContent}
        </div>
      </section>

      {/* Main Architectural Stone Workspace */}
      <div className="flex-1 bg-[var(--bg-main)] px-5 sm:px-8 lg:px-10 pb-14">
        <div className="mx-auto w-full max-w-[1320px]">
          {kpiCards ? (
            <div className="motion-kpi-wave -mt-9 mb-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 relative z-10">
              {kpiCards}
            </div>
          ) : overlapContent ? (
            <div className="motion-overlap-slab -mt-9 mb-6 relative z-10">
              {overlapContent}
            </div>
          ) : (
            <div className="pt-6" />
          )}

          <div className="motion-stage-enter">{children}</div>
        </div>
      </div>
    </div>
  );
}
