"use client";

import React, { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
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
  light: Sun,
  obsidian: Moon,
  eyecare: Eye,
};

export interface AtmosphericModeSwitcherProps {
  variant?: "rail" | "compact";
  tone?: "surface" | "dark-header";
  className?: string;
}

/**
 * 3-Atmosphere Optical Switcher (`Split Estándar` · `Oscuro` · `Protector de Vista`).
 * Accessible `radiogroup` with roving arrow-key navigation and native dark-header integration.
 */
export function AtmosphericModeSwitcher({
  variant = "rail",
  tone = "surface",
  className,
}: AtmosphericModeSwitcherProps) {
  const { mode, setMode } = useVisualAtmosphere();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isDarkHeader = tone === "dark-header";

  if (variant === "compact") {
    const currentIndex = VISUAL_MODE_ORDER.indexOf(mode);
    const nextMode =
      VISUAL_MODE_ORDER[(currentIndex + 1) % VISUAL_MODE_ORDER.length];
    const currentSpec = VISUAL_ATMOSPHERE_CATALOG[mode];
    const nextSpec = VISUAL_ATMOSPHERE_CATALOG[nextMode];
    const CurrentIcon = MODE_ICONS[mode];

    const iconTint =
      mode === "eyecare"
        ? "text-[#F6D4B5]"
        : mode === "obsidian"
          ? "text-[#7FE0F5]"
          : isDarkHeader
            ? "text-[#DCE2E5]"
            : "text-[var(--accent-teal)]";

    return (
      <button
        type="button"
        onClick={() => setMode(nextMode)}
        aria-label={`Atmósfera actual: ${currentSpec.fullLabel}. Pulsar para cambiar a ${nextSpec.fullLabel}.`}
        title={`Tema: ${currentSpec.fullLabel} · Clic para cambiar a ${nextSpec.shortLabel}`}
        className={cn(
          "obsidian-pressable relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border cursor-pointer transition-colors",
          isDarkHeader
            ? "border-[var(--border-dark)] bg-[var(--bg-header-secondary)] hover:border-[#495256] hover:text-white"
            : "border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent-teal)]",
          className,
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={mode}
            initial={{ opacity: 0, transform: "scale(0.55) rotate(-26deg)" }}
            animate={{ opacity: 1, transform: "scale(1) rotate(0deg)" }}
            exit={{ opacity: 0, transform: "scale(0.55) rotate(26deg)" }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="inline-flex items-center justify-center"
          >
            <CurrentIcon
              className={cn("size-4 stroke-[1.8]", iconTint)}
              aria-hidden="true"
            />
          </motion.span>
        </AnimatePresence>
      </button>
    );
  }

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
        "inline-flex items-center rounded-full p-0.5 border",
        isDarkHeader
          ? "border-[var(--border-dark)] bg-[var(--bg-header-secondary)]"
          : "border-[var(--border-strong)] bg-[var(--bg-subtle)]",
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
              "obsidian-pressable inline-flex min-h-7 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] tracking-[-0.01em] cursor-pointer transition-colors",
              isDarkHeader
                ? active
                  ? "bg-white text-[#171B1D] font-semibold"
                  : "text-[#98A2A6] hover:text-white"
                : active
                  ? "bg-[var(--bg-card)] text-[var(--text-primary)] font-semibold shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
            )}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0 stroke-[1.75]",
                active
                  ? isDarkHeader
                    ? itemMode === "eyecare"
                      ? "text-[#9A5B1F]"
                      : "text-[#0787A4]"
                    : itemMode === "eyecare"
                      ? "text-[var(--accent-peach-text)]"
                      : "text-[var(--accent-teal)]"
                  : isDarkHeader
                    ? "text-[#98A2A6]"
                    : "text-[var(--text-muted)]",
              )}
              aria-hidden="true"
            />
            <span className="inline">{spec.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
