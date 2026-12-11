"use client";

import React from "react";
import { cn } from "@/shared/lib/cn";

export interface EditorialStep {
  id: string;
  code: string;
  label: string;
  editorialHint: string;
}

export interface EditorialStepperProps {
  steps: EditorialStep[];
  activeIndex: number;
  onStepChange: (index: number) => void;
  className?: string;
}

/**
 * Architectural Coordinate Progress Rail for Onboarding (`#027`) and Checkout (`#101`).
 * Rejects cliché numbered circles in favor of a continuous 1px mineral progress thread
 * and editorial chapter typography.
 */
export function EditorialStepper({
  steps,
  activeIndex,
  onStepChange,
  className,
}: EditorialStepperProps) {
  const progressPct =
    steps.length > 1 ? (activeIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {/* Continuous 1px Architectural Progress Thread */}
      <div className="relative h-[2px] w-full bg-obsidian-slate overflow-hidden">
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full bg-obsidian-turquoise transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        />
      </div>

      {/* Chapter Triggers */}
      <div
        role="tablist"
        aria-label="Pasos del flujo progresivo"
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {steps.map((step, index) => {
          const isActive = index === activeIndex;
          const isCompleted = index < activeIndex;

          return (
            <button
              key={step.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onStepChange(index)}
              className={cn(
                "group flex flex-col items-start gap-1.5 py-2 text-left transition-colors cursor-pointer border-b",
                isActive
                  ? "border-obsidian-turquoise"
                  : isCompleted
                    ? "border-obsidian-amber/55"
                    : "border-transparent hover:border-obsidian-blue-gray",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono-tech text-xs tabular-nums",
                    isActive
                      ? "text-obsidian-turquoise"
                      : isCompleted
                        ? "text-obsidian-amber"
                        : "text-obsidian-muted",
                  )}
                >
                  {step.code}
                </span>
                {isCompleted && (
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-obsidian-amber">
                    Completado
                  </span>
                )}
              </div>

              <span
                className={cn(
                  "text-sm transition-colors",
                  isActive
                    ? "font-medium text-obsidian-smoke"
                    : "font-normal text-obsidian-secondary group-hover:text-obsidian-smoke",
                )}
              >
                {step.label}
              </span>

              <span
                className={cn(
                  "text-xs transition-opacity",
                  isActive
                    ? "font-editorial italic text-base text-obsidian-amber"
                    : "text-obsidian-muted",
                )}
              >
                {step.editorialHint}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
