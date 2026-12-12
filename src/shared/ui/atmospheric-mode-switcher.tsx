"use client";

import React, { useRef } from "react";
import { Eye, Moon, Sun } from "lucide-react";
import {
  VISUAL_ATMOSPHERE_CATALOG,
  VISUAL_MODE_ORDER,
  type VisualAtmosphereMode,
  useVisualAtmosphere,
} from "@/shared/theme/theme-provider";
import { cn } from "@/shared/lib/cn";

const MODE_ICONS: Record<
  VisualAtmosphereMode,
  React.ComponentType<{ className?: string }>
> = {
  obsidian: Moon,
  light: Sun,
  eyecare: Eye,
};

export interface AtmosphericModeSwitcherProps {
  variant?: "rail" | "compact";
  className?: string;
}

/**
 * Architectural 3-Stop Optical Aperture Rail (`Oscuro` · `Claro` · `Protector de Vista`).
 * Accessible `radiogroup` with roving keyboard navigation (`ArrowLeft` / `ArrowRight`)
 * and zero layout shift across all SaaS environments.
 */
export function AtmosphericModeSwitcher({
  variant = "rail",
  className,
}: AtmosphericModeSwitcherProps) {
  const { mode, setMode } = useVisualAtmosphere();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % VISUAL_MODE_ORDER.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex =
        (index - 1 + VISUAL_MODE_ORDER.length) % VISUAL_MODE_ORDER.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = VISUAL_MODE_ORDER.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetMode = VISUAL_MODE_ORDER[nextIndex];
      setMode(targetMode);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Atmósfera visual del sistema"
      className={cn(
        "inline-flex items-center border border-[var(--hairline-strong)] bg-obsidian-deep/85 p-0.5",
        className,
      )}
    >
      {VISUAL_MODE_ORDER.map((itemMode, index) => {
        const spec = VISUAL_ATMOSPHERE_CATALOG[itemMode];
        const Icon = MODE_ICONS[itemMode];
        const active = mode === itemMode;

        return (
          <button
            key={itemMode}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${spec.fullLabel}: ${spec.description}`}
            title={`${spec.fullLabel} — ${spec.description}`}
            tabIndex={active ? 0 : -1}
            onClick={() => setMode(itemMode)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "obsidian-pressable inline-flex min-h-8 items-center justify-center gap-1.5 px-2.5 text-[11px] tracking-[-0.01em] cursor-pointer border transition-colors",
              active
                ? itemMode === "eyecare"
                  ? "border-[var(--frame-amber)] bg-obsidian-graphite text-obsidian-smoke font-medium"
                  : "border-obsidian-blue-gray bg-obsidian-graphite text-obsidian-smoke font-medium"
                : "border-transparent text-obsidian-muted hover:text-obsidian-smoke",
            )}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0 stroke-[1.6]",
                active
                  ? itemMode === "eyecare"
                    ? "text-obsidian-amber"
                    : "text-obsidian-turquoise"
                  : "text-obsidian-muted",
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                variant === "compact" ? "hidden md:inline" : "hidden sm:inline",
              )}
            >
              {spec.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
