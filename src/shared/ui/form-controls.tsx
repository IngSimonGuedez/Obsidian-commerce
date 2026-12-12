"use client";

import React from "react";
import { ChevronDown, Upload } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface HairlineFieldProps {
  label: string;
  htmlFor: string;
  index?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Architectural form field wrapper using WCAG AA compliant micro-coordinates (`01`, `02`).
 */
export function HairlineField({
  label,
  htmlFor,
  index,
  error,
  children,
  className,
}: HairlineFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-obsidian-secondary"
      >
        {index && <span className="font-mono-tech text-obsidian-muted">{index}</span>}
        <span>{label}</span>
      </label>
      {children}
      {error && (
        <p role="alert" className="text-xs text-obsidian-amber">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Frameless bottom-hairline input using 16px on mobile (`text-base sm:text-sm`)
 * to prevent iOS Safari auto-zoom.
 */
export const HairlineInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full border-0 border-b border-obsidian-blue-gray bg-transparent px-0 text-base sm:text-sm text-obsidian-smoke placeholder:text-obsidian-muted transition-colors duration-150 focus:border-obsidian-turquoise focus:outline-none",
        className,
      )}
      {...props}
    />
  );
});

HairlineInput.displayName = "HairlineInput";

export interface HairlineSelectOption {
  value: string;
  label: string;
}

export interface HairlineSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: HairlineSelectOption[];
}

/**
 * Bottom-hairline native select using semantic OBSIDIAN tokens.
 */
export function HairlineSelect({
  options,
  className,
  ...props
}: HairlineSelectProps) {
  return (
    <div className="relative flex items-center">
      <select
        className={cn(
          "h-11 w-full appearance-none border-0 border-b border-obsidian-blue-gray bg-transparent pr-7 text-base sm:text-sm text-obsidian-smoke transition-colors duration-150 focus:border-obsidian-turquoise focus:outline-none cursor-pointer",
          className,
        )}
        {...props}
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-obsidian-graphite text-obsidian-smoke"
          >
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-0 size-4 text-obsidian-muted"
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * Bottom-hairline editorial textarea with live character count.
 */
export function HairlineTextarea({
  id,
  value,
  onChange,
  maxLength = 600,
  placeholder,
  disabled = false,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={id}
        rows={3}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-none border-0 border-b border-obsidian-blue-gray bg-transparent py-2 text-base sm:text-sm leading-relaxed text-obsidian-smoke placeholder:text-obsidian-muted transition-colors focus:border-obsidian-turquoise focus:outline-none disabled:opacity-60"
      />
      <div className="flex justify-end">
        <span className="font-mono-tech text-xs text-obsidian-muted tabular-nums">
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}

/**
 * Minimalist architectural toggle switch (`Publicado` / `Edición privada`).
 */
export function ArchitecturalToggle({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className="inline-flex min-h-9 items-center gap-3 text-left cursor-pointer group"
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 items-center rounded-full border transition-colors duration-150",
          checked
            ? "border-obsidian-turquoise/60 bg-obsidian-turquoise/20"
            : "border-obsidian-blue-gray bg-obsidian-bg",
        )}
      >
        <span
          className={cn(
            "inline-block size-3 rounded-full transition-transform duration-150",
            checked
              ? "translate-x-5 bg-obsidian-turquoise"
              : "translate-x-1 bg-obsidian-muted",
          )}
        />
      </span>
      <span className="text-xs tracking-wide text-obsidian-smoke group-hover:text-obsidian-turquoise transition-colors">
        {label}
      </span>
    </button>
  );
}

/**
 * Quiet architectural media frame replacing loud dashed upload boxes.
 */
export function ArchitecturalMediaFrame({
  fileName,
  onAttachSample,
}: {
  fileName: string | null;
  onAttachSample: (name: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border border-obsidian-blue-gray/80 bg-obsidian-bg/75 px-4 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <Upload className="size-4 text-obsidian-amber shrink-0 stroke-[1.5]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs text-obsidian-smoke truncate">
            {fileName ?? "Lámina principal sin adjuntar (WEBP / PNG · máx. 5MB)"}
          </p>
          <p className="text-xs text-obsidian-muted">
            Iluminación editorial recomendada · proporción 4:5
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onAttachSample("monolith-edition-01.webp")}
        className="shrink-0 min-h-9 inline-flex items-center border-b border-obsidian-turquoise pb-0.5 text-xs text-obsidian-turquoise hover:opacity-80 cursor-pointer"
      >
        {fileName ? "Reemplazar" : "Cargar lámina"}
      </button>
    </div>
  );
}
