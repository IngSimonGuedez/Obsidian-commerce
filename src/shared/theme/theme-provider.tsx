"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

export type VisualAtmosphereMode = "light" | "obsidian" | "eyecare";

export const VISUAL_MODE_STORAGE_KEY = "obsidian_visual_mode";

export interface MineralSwatchSpec {
  name: string;
  hex: string;
  role: string;
}

export interface VisualAtmosphereDefinition {
  id: VisualAtmosphereMode;
  shortLabel: string;
  fullLabel: string;
  description: string;
  colorScheme: "dark" | "light";
  swatches: readonly MineralSwatchSpec[];
}

export const VISUAL_ATMOSPHERE_CATALOG: Record<
  VisualAtmosphereMode,
  VisualAtmosphereDefinition
> = {
  light: {
    id: "light",
    shortLabel: "Split",
    fullLabel: "Split Estándar",
    description: "Cabecera carbón (#161A1C) y área de trabajo blanca limpia (#FFFFFF).",
    colorScheme: "light",
    swatches: [
      { name: "Cabecera Carbón", hex: "#161A1C", role: "Navegación y resumen financiero" },
      { name: "Superficie Header", hex: "#202526", role: "Pestaña activa y selectores oscuros" },
      { name: "Lienzo Blanco", hex: "#FFFFFF", role: "Área principal y tarjetas KPI" },
      { name: "Marco Exterior", hex: "#D8DADD", role: "Contraste perimetral discreto" },
      { name: "Borde Suave", hex: "#ECEEEF", role: "Divisores de tarjetas y tablas" },
      { name: "Tinta Primaria", hex: "#171B1D", role: "Titulares y cifras en negrita" },
      { name: "Texto Secundario", hex: "#5C6569", role: "Etiquetas y subtítulos WCAG AA" },
      { name: "Teal Analítico", hex: "#0787A4", role: "Datos positivos, toggles y línea 1" },
      { name: "Coral Señal", hex: "#E97870", role: "Devoluciones, alertas y línea 2" },
    ],
  },
  obsidian: {
    id: "obsidian",
    shortLabel: "Oscuro",
    fullLabel: "Oscuro Completo",
    description: "Entorno nocturno carbón (#161A1C) con tarjetas oscuras (#1C2124) y teal calibrado.",
    colorScheme: "dark",
    swatches: [
      { name: "Cabecera Profunda", hex: "#101315", role: "Barra superior de navegación" },
      { name: "Lienzo Carbón", hex: "#161A1C", role: "Base operativa nocturna" },
      { name: "Tarjeta Oscura", hex: "#1C2124", role: "KPIs, gráficas y paneles" },
      { name: "Superficie Sutil", hex: "#22282C", role: "Encabezados de tabla y filtros" },
      { name: "Borde Carbón", hex: "#293034", role: "Divisores limpios de 1px" },
      { name: "Tinta Blanca", hex: "#F1F4F5", role: "Titulares y montos clave" },
      { name: "Gris Neutro", hex: "#9EA8AC", role: "Lectura secundaria WCAG AA" },
      { name: "Teal Nocturno", hex: "#1DA9C9", role: "Datos positivos de alto contraste" },
      { name: "Coral Nocturno", hex: "#F08880", role: "Alertas y línea secundaria" },
    ],
  },
  eyecare: {
    id: "eyecare",
    shortLabel: "Protector",
    fullLabel: "Protector de Vista",
    description: "Split cálido con cabecera espresso (#23201C) y papel lino sin luz azul (#F4EFE4).",
    colorScheme: "light",
    swatches: [
      { name: "Cabecera Espresso", hex: "#23201C", role: "Barra superior cálida" },
      { name: "Pergamino Lino", hex: "#F4EFE4", role: "Lienzo cálido sin brillo azul" },
      { name: "Vitela Natural", hex: "#FAF7F0", role: "Tarjetas KPI de lectura larga" },
      { name: "Arena Sutil", hex: "#ECE5D8", role: "Cabeceras de tabla y cajas" },
      { name: "Borde Arcilla", hex: "#E3DACB", role: "Líneas estructurales suaves" },
      { name: "Tinta Sombra", hex: "#24201A", role: "Lectura de alto confort visual" },
      { name: "Nogal Suave", hex: "#595044", role: "Subtítulos teñidos al matiz" },
      { name: "Teal Calmado", hex: "#0B7489", role: "Señal positiva sin pico azul" },
      { name: "Coral Terracota", hex: "#CF635B", role: "Alertas y línea comparativa" },
    ],
  },
};

export const VISUAL_MODE_ORDER: readonly VisualAtmosphereMode[] = [
  "light",
  "obsidian",
  "eyecare",
];

export function isVisualAtmosphereMode(value: unknown): value is VisualAtmosphereMode {
  return value === "light" || value === "obsidian" || value === "eyecare";
}

/**
 * Synchronous pre-hydration script injected into `<head>` so SSR pages never flash
 * wrong colors before switching to `light` (default Split), `obsidian`, or `eyecare`.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${VISUAL_MODE_STORAGE_KEY}";var v=localStorage.getItem(k);var m=(v==="light"||v==="eyecare"||v==="obsidian")?v:"light";var r=document.documentElement;r.setAttribute("data-theme",m);r.style.colorScheme=(m==="obsidian"?"dark":"light");}catch(e){}})();`;

function applyAtmosphereToDom(
  mode: VisualAtmosphereMode,
  suppressTransitions = false,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (suppressTransitions) {
    root.setAttribute("data-switching-theme", "true");
  }
  root.setAttribute("data-theme", mode);
  root.style.colorScheme = VISUAL_ATMOSPHERE_CATALOG[mode].colorScheme;
  if (suppressTransitions && typeof window !== "undefined") {
    void root.offsetHeight;
    window.requestAnimationFrame(() => {
      root.removeAttribute("data-switching-theme");
    });
  }
}

interface VisualAtmosphereContextValue {
  mode: VisualAtmosphereMode;
  definition: VisualAtmosphereDefinition;
  setMode: (next: VisualAtmosphereMode) => void;
  cycleMode: () => void;
}

const VisualAtmosphereContext = createContext<VisualAtmosphereContextValue | null>(
  null,
);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<VisualAtmosphereMode>(() => {
    if (typeof document !== "undefined") {
      const attr = document.documentElement.getAttribute("data-theme");
      if (isVisualAtmosphereMode(attr)) return attr;
    }
    return "light";
  });

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY);
      const resolved: VisualAtmosphereMode = isVisualAtmosphereMode(stored)
        ? stored
        : "light";
      setModeState(resolved);
      applyAtmosphereToDom(resolved);
    } catch {
      applyAtmosphereToDom("light");
    }

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === VISUAL_MODE_STORAGE_KEY &&
        isVisualAtmosphereMode(event.newValue)
      ) {
        setModeState(event.newValue);
        applyAtmosphereToDom(event.newValue);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setMode = useCallback((next: VisualAtmosphereMode) => {
    setModeState(next);
    applyAtmosphereToDom(next, true);
    try {
      window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore restricted storage environments
    }
  }, []);

  const cycleMode = useCallback(() => {
    setModeState((current) => {
      const idx = VISUAL_MODE_ORDER.indexOf(current);
      const next = VISUAL_MODE_ORDER[(idx + 1) % VISUAL_MODE_ORDER.length];
      applyAtmosphereToDom(next, true);
      try {
        window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore restricted storage environments
      }
      return next;
    });
  }, []);

  const value = useMemo<VisualAtmosphereContextValue>(
    () => ({
      mode,
      definition: VISUAL_ATMOSPHERE_CATALOG[mode],
      setMode,
      cycleMode,
    }),
    [mode, setMode, cycleMode],
  );

  return (
    <VisualAtmosphereContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </VisualAtmosphereContext.Provider>
  );
}

export function useVisualAtmosphere(): VisualAtmosphereContextValue {
  const ctx = useContext(VisualAtmosphereContext);
  const [fallbackMode, setFallbackMode] = useState<VisualAtmosphereMode>("light");

  const setFallback = useCallback((next: VisualAtmosphereMode) => {
    setFallbackMode(next);
    applyAtmosphereToDom(next);
    try {
      window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const cycleFallback = useCallback(() => {
    setFallbackMode((curr) => {
      const idx = VISUAL_MODE_ORDER.indexOf(curr);
      const next = VISUAL_MODE_ORDER[(idx + 1) % VISUAL_MODE_ORDER.length];
      applyAtmosphereToDom(next);
      try {
        window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  if (ctx) return ctx;

  return {
    mode: fallbackMode,
    definition: VISUAL_ATMOSPHERE_CATALOG[fallbackMode],
    setMode: setFallback,
    cycleMode: cycleFallback,
  };
}

/**
 * Architectural Top-Center Notification System (`Notifications alt+T`):
 * Positioned at the upper command sightline (`top-center`) with calibrated dark-slate
 * contrast against light/linen workspaces and semantic 3.5px left accent indicators —
 * clearly noticeable at a glance without neon or exaggerated effects.
 */
export function ObsidianToaster() {
  return (
    <Toaster
      theme="dark"
      position="top-center"
      offset={16}
      gap={10}
      visibleToasts={3}
      closeButton
      toastOptions={{
        className: "obsidian-toast",
        descriptionClassName: "obsidian-toast-description",
      }}
    />
  );
}
