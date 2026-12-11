import React, { useId } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type HorizonTone = "turquoise" | "amber";

export interface TonalMetricMonolithProps {
  title: string;
  value: string;
  delta: string;
  tone?: HorizonTone;
  icon: React.ReactNode;
  points?: number[];
  className?: string;
}

function buildSmoothWave(points: number[]): { stroke: string; fill: string } {
  const w = 240;
  const h = 44;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;

  const pts = points.map((val, i) => ({
    x: (i / Math.max(points.length - 1, 1)) * w,
    y: h - 6 - ((val - min) / span) * (h - 14),
  }));

  const stroke = pts.reduce((acc, p, idx, arr) => {
    if (idx === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = arr[idx - 1];
    const cx = ((prev.x + p.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, "");

  const fill = `${stroke} L ${w} ${h} L 0 ${h} Z`;
  return { stroke, fill };
}

/**
 * Matte graphite metric monolith with a fine bottom-bleed horizon wave
 * using semantic OBSIDIAN tokens (zero neon glow).
 */
export function TonalMetricMonolith({
  title,
  value,
  delta,
  tone = "turquoise",
  icon,
  points = [18, 26, 22, 31, 27, 36, 33, 44],
  className,
}: TonalMetricMonolithProps) {
  const uid = useId().replace(/:/g, "");
  const strokeColor = tone === "turquoise" ? "var(--obsidian-turquoise)" : "var(--obsidian-amber)";
  const { stroke, fill } = buildSmoothWave(points);

  return (
    <article
      data-monolith-tone={tone}
      className={cn(
        "obsidian-monolith relative flex flex-col justify-between overflow-hidden rounded-[16px] pt-5 px-5 pb-0 min-h-[184px]",
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="text-obsidian-turquoise opacity-90" aria-hidden="true">
          {icon}
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-normal text-obsidian-secondary tracking-wide">
            {title}
          </span>
          <p className="text-[28px] font-light tracking-[-0.03em] text-obsidian-smoke tabular-nums leading-tight">
            {value}
          </p>
        </div>

        <div className="flex items-center gap-1 text-xs text-obsidian-turquoise tabular-nums">
          <ArrowUp className="size-3 stroke-[1.75]" aria-hidden="true" />
          <span>{delta}</span>
        </div>
      </div>

      <svg
        viewBox="0 0 240 44"
        preserveAspectRatio="none"
        className="-mx-5 mt-2 h-11 w-[calc(100%+40px)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`wave-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.16" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={fill} fill={`url(#wave-${uid})`} />
        <path
          d={stroke}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>
    </article>
  );
}
