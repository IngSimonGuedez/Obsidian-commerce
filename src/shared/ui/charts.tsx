"use client";

import React, { useId, useState } from "react";
import { BarChart2 } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type HorizonRange = "7D" | "30D" | "90D" | "1A";

interface HorizonPoint {
  date: string;
  value: number;
  formatted: string;
}

const DATA_BY_RANGE: Record<HorizonRange, HorizonPoint[]> = {
  "7D": [
    { date: "Dic 04", value: 9200, formatted: "$9,200" },
    { date: "Dic 05", value: 11400, formatted: "$11,400" },
    { date: "Dic 06", value: 10800, formatted: "$10,800" },
    { date: "Dic 07", value: 13900, formatted: "$13,900" },
    { date: "Dic 08", value: 15100, formatted: "$15,100" },
    { date: "Dic 09", value: 16400, formatted: "$16,400" },
    { date: "Dic 10", value: 17420, formatted: "$17,420" },
  ],
  "30D": [
    { date: "Dic 02", value: 5100, formatted: "$5,100" },
    { date: "Dic 04", value: 8100, formatted: "$8,100" },
    { date: "Dic 06", value: 6500, formatted: "$6,500" },
    { date: "Dic 08", value: 11800, formatted: "$11,800" },
    { date: "Dic 10", value: 9900, formatted: "$9,900" },
    { date: "Dic 12", value: 12300, formatted: "$12,300" },
    { date: "Dic 14", value: 14900, formatted: "$14,900" },
    { date: "Dic 16", value: 13700, formatted: "$13,700" },
    { date: "Dic 18", value: 17420, formatted: "$17,420" },
    { date: "Dic 20", value: 15800, formatted: "$15,800" },
    { date: "Dic 22", value: 11700, formatted: "$11,700" },
    { date: "Dic 24", value: 10200, formatted: "$10,200" },
    { date: "Dic 26", value: 11900, formatted: "$11,900" },
    { date: "Dic 28", value: 10100, formatted: "$10,100" },
    { date: "Dic 30", value: 14800, formatted: "$14,800" },
  ],
  "90D": [
    { date: "Oct 01", value: 8400, formatted: "$8,400" },
    { date: "Oct 18", value: 11900, formatted: "$11,900" },
    { date: "Nov 04", value: 13400, formatted: "$13,400" },
    { date: "Nov 20", value: 16200, formatted: "$16,200" },
    { date: "Dic 02", value: 15100, formatted: "$15,100" },
    { date: "Dic 10", value: 18940, formatted: "$18,940" },
  ],
  "1A": [
    { date: "Ene", value: 6800, formatted: "$6,800" },
    { date: "Mar", value: 9400, formatted: "$9,400" },
    { date: "May", value: 12100, formatted: "$12,100" },
    { date: "Jul", value: 14500, formatted: "$14,500" },
    { date: "Sep", value: 16300, formatted: "$16,300" },
    { date: "Dic", value: 19650, formatted: "$19,650" },
  ],
};

/**
 * Editorial analytical horizon curve (`Rendimiento General`) with mouse, touch,
 * and keyboard-accessible data points and a 2px turquoise underline selector.
 */
export function PerformanceHorizonChart({ className }: { className?: string }) {
  const [range, setRange] = useState<HorizonRange>("30D");
  const points = DATA_BY_RANGE[range];
  const defaultFocus = range === "30D" ? 8 : points.length - 1;
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const gradId = `obsidian-horizon-${useId().replace(/:/g, "")}`;

  const activeIdx = focusIdx !== null && focusIdx < points.length ? focusIdx : defaultFocus;
  const w = 640;
  const h = 195;
  const padL = 38;
  const padR = 16;
  const padT = 30;
  const padB = 28;
  const maxVal = 20000;

  const coords = points.map((p, i) => ({
    ...p,
    x: padL + (i / Math.max(points.length - 1, 1)) * (w - padL - padR),
    y: padT + (1 - Math.min(p.value / maxVal, 1)) * (h - padT - padB),
  }));

  const spline = coords.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const area = `${spline} L ${coords[coords.length - 1].x} ${h - padB} L ${coords[0].x} ${
    h - padB
  } Z`;

  const current = coords[activeIdx];

  return (
    <section
      className={cn(
        "obsidian-monolith rounded-[16px] p-6 flex flex-col justify-between gap-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BarChart2 className="size-4 text-obsidian-muted stroke-[1.5]" aria-hidden="true" />
          <h2 className="text-[15px] font-medium tracking-[-0.01em] text-obsidian-smoke">
            Rendimiento General
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Intervalo temporal de rendimiento"
          className="flex items-center gap-5"
        >
          {(["7D", "30D", "90D", "1A"] as HorizonRange[]).map((item) => {
            const active = item === range;
            return (
              <button
                key={item}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setRange(item);
                  setFocusIdx(null);
                }}
                className={cn(
                  "relative min-h-8 pb-1.5 text-xs tracking-wider cursor-pointer transition-colors font-mono-tech tabular-nums",
                  active ? "text-obsidian-smoke" : "text-obsidian-muted hover:text-obsidian-secondary",
                )}
              >
                {item}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-obsidian-turquoise" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-[205px] overflow-visible"
        role="img"
        aria-label={`Curva de rendimiento general en rango ${range}. Punto activo: ${current?.date} ${current?.formatted}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--obsidian-turquoise)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--obsidian-turquoise)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 5000, 10000, 15000, 20000].map((tick) => {
          const y = padT + (1 - tick / maxVal) * (h - padT - padB);
          const lbl = tick === 0 ? "0" : `${tick / 1000}k`;
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke="var(--hairline-subtle)"
              />
              <text
                x={2}
                y={y + 3.5}
                fill="var(--obsidian-text-muted)"
                fontSize="10.5"
                className="font-mono-tech tabular-nums"
              >
                {lbl}
              </text>
            </g>
          );
        })}

        <path d={area} fill={`url(#${gradId})`} />

        {current && (
          <line
            x1={current.x}
            x2={current.x}
            y1={current.y}
            y2={h - padB}
            stroke="var(--obsidian-turquoise)"
            strokeOpacity="0.34"
            strokeDasharray="2 3"
          />
        )}

        <path
          d={spline}
          fill="none"
          stroke="var(--obsidian-turquoise)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {coords.map((pt, idx) => {
          const selected = idx === activeIdx;
          return (
            <g key={pt.date}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={selected ? 5 : 3.5}
                tabIndex={0}
                role="button"
                aria-label={`${pt.date}: ${pt.formatted}`}
                fill={selected ? "var(--obsidian-turquoise)" : "var(--obsidian-bg)"}
                stroke="var(--obsidian-turquoise)"
                strokeWidth={selected ? 2 : 1.5}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setFocusIdx(idx)}
                onClick={() => setFocusIdx(idx)}
                onFocus={() => setFocusIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setFocusIdx(idx);
                  }
                }}
              />
              <text
                x={pt.x}
                y={h - 6}
                textAnchor="middle"
                fill="var(--obsidian-text-muted)"
                fontSize="9.5"
                className="font-mono-tech"
              >
                {pt.date}
              </text>
            </g>
          );
        })}

        {current && (
          <g
            transform={`translate(${Math.min(
              Math.max(current.x - 38, padL),
              w - 86,
            )}, ${Math.max(current.y - 34, 0)})`}
          >
            <rect
              width="76"
              height="24"
              rx="6"
              fill="var(--obsidian-graphite)"
              stroke="var(--hairline-strong)"
            />
            <text
              x="38"
              y="15.5"
              textAnchor="middle"
              fill="var(--obsidian-smoke)"
              fontSize="11"
              fontWeight="500"
              className="font-mono-tech tabular-nums"
            >
              {current.formatted}
            </text>
          </g>
        )}
      </svg>
    </section>
  );
}

/**
 * Minimalist circular inventory ring gauge (`78%`) using semantic OBSIDIAN tokens.
 */
export function InventoryRingModule({ onInspect }: { onInspect?: () => void }) {
  const percentage = 78;
  const r = 34;
  const c = 2 * Math.PI * r;
  const strokeDash = (percentage / 100) * c;

  return (
    <section className="obsidian-monolith rounded-[16px] p-6 flex flex-col justify-between gap-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-obsidian-smoke">Inventario</span>
        {onInspect && (
          <button
            type="button"
            onClick={onInspect}
            className="text-xs text-obsidian-turquoise hover:opacity-80 cursor-pointer"
          >
            Ver detalle →
          </button>
        )}
      </div>

      <div className="flex items-center gap-6">
        <div className="relative flex size-24 shrink-0 items-center justify-center">
          <svg viewBox="0 0 84 84" className="size-24 -rotate-90" aria-hidden="true">
            <circle
              cx="42"
              cy="42"
              r={r}
              fill="none"
              stroke="var(--obsidian-slate)"
              strokeWidth="5.5"
            />
            <circle
              cx="42"
              cy="42"
              r={r}
              fill="none"
              stroke="var(--obsidian-turquoise)"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={`${strokeDash} ${c - strokeDash}`}
            />
          </svg>
          <span className="absolute text-lg font-light text-obsidian-smoke tabular-nums">
            {percentage}%
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <p className="text-xs text-obsidian-muted">Productos en stock</p>
            <p className="text-base font-normal text-obsidian-smoke tabular-nums">1,240</p>
          </div>
          <div>
            <p className="text-xs text-obsidian-muted">Productos en bajo stock</p>
            <p className="flex items-center gap-1.5 text-sm font-normal text-obsidian-smoke tabular-nums">
              <span className="size-1.5 rounded-full bg-obsidian-amber" aria-hidden="true" />
              120
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
