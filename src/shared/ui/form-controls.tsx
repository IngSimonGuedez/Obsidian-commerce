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
 * Architectural form field wrapper using micro-coordinates (`01`, `02`) and quiet labels.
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
        className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#929CA9]"
      >
        {index && <span className="font-mono-tech text-[#65707D]">{index}</span>}
        <span>{label}</span>
      </label>
      {children}
      {error && (
        <p role="alert" className="text-xs text-[#D6A36F]">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Frameless bottom-hairline input inspired directly by the TRUSDO elevated form slab.
 * Eliminates nested input boxes in favor of clean architectural lines.
 */
export const HairlineInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full border-0 border-b border-[#343D49] bg-transparent px-0 text-sm text-[#D9DEE5] placeholder:text-[#65707D] transition-colors duration-150 focus:border-[#19C8C0] focus:outline-none",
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
 * Bottom-hairline native select keeping dark graphite option menus legible.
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
          "h-10 w-full appearance-none border-0 border-b border-[#343D49] bg-transparent pr-7 text-sm text-[#D9DEE5] transition-colors duration-150 focus:border-[#19C8C0] focus:outline-none cursor-pointer",
          className,
        )}
        {...props}
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-[#20242B] text-[#D9DEE5]"
          >
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-0 size-4 text-[#65707D]"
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
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={id}
        rows={3}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-none border-0 border-b border-[#343D49] bg-transparent py-2 text-sm leading-relaxed text-[#D9DEE5] placeholder:text-[#65707D] transition-colors focus:border-[#19C8C0] focus:outline-none"
      />
      <div className="flex justify-end">
        <span className="font-mono-tech text-[11px] text-[#65707D] tabular-nums">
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
      className="inline-flex items-center gap-3 text-left cursor-pointer group"
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 items-center rounded-full border transition-colors duration-150",
          checked
            ? "border-[#19C8C0]/60 bg-[#19C8C0]/20"
            : "border-[#343D49] bg-[#181B20]",
        )}
      >
        <span
          className={cn(
            "inline-block size-3 rounded-full transition-transform duration-150",
            checked
              ? "translate-x-5 bg-[#19C8C0]"
              : "translate-x-1 bg-[#65707D]",
          )}
        />
      </span>
      <span className="text-xs tracking-wide text-[#D9DEE5] group-hover:text-white">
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
    <div className="flex items-center justify-between gap-4 border border-[#343D49]/80 bg-[#181B20]/70 px-4 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <Upload className="size-4 text-[#D6A36F] shrink-0 stroke-[1.5]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs text-[#D9DEE5] truncate">
            {fileName ?? "Lámina principal sin adjuntar (WEBP / PNG · máx. 5MB)"}
          </p>
          <p className="text-[11px] text-[#65707D]">
            Iluminación editorial recomendada · proporción 4:5
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onAttachSample("monolith-edition-01.webp")}
        className="shrink-0 border-b border-[#19C8C0] pb-0.5 text-xs text-[#19C8C0] hover:opacity-80 cursor-pointer"
      >
        {fileName ? "Reemplazar" : "Cargar lámina"}
      </button>
    </div>
  );
}
