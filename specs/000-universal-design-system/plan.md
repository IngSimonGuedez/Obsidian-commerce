# Plan Técnico: 000 — Sistema de Diseño y Frontend Universal
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Spec de referencia:** [`specs/000-universal-design-system/spec.md`](spec.md)
> **Diseño de referencia:** [`DESIGN.md`](../../DESIGN.md) y [`docs/design-system.md`](../../docs/design-system.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Resumen de la Solución

Se inicializa la base web sobre **Next.js (App Router) + TypeScript estricto + Tailwind CSS v4** integrando Google Fonts gratuitas (`Plus Jakarta Sans` y `JetBrains Mono`), `lucide-react`, `motion` (`motion/react`) y `sonner`. Toda la paleta **Obsidian Cobalt & Solar Gold** (y su contraparte Light Mode) se centraliza en variables CSS semánticas dentro de `src/app/globals.css`, tematizando también superficies nativas del navegador (scrollbars, selección de texto, `:focus-visible` y `@media (prefers-reduced-motion: reduce)`).

Sobre estos tokens se construye el módulo desacoplado `src/shared/ui/` con primitivos reutilizables y tipados, el layout maestro `src/shared/layout/merchant-shell.tsx` (Sidebar de 10 secciones + Topbar con `Ctrl + K` instantáneo + toggle Dark/Light) y un **Laboratorio Interactivo de UI (`UI Playground`)** accesible en `/` y `/design-system` con pestañas para inspeccionar el **Catálogo Atómico de Componentes** y las **3 Vistas Compuestas Reales** (`Dashboard`, `Pedidos` y `Nuevo Producto`).

---

## 2. Decisiones Técnicas

| # | Decisión | Opción Elegida | Alternativas | Justificación |
|---|----------|----------------|--------------|---------------|
| 1 | Framework Web | Next.js 15/16 (App Router) + React 19 | Vite SPA | Requerido por `docs/constitution.md` para soportar SSR en Storefront/Sitio Comercial y paneles en un mismo stack |
| 2 | Motor de Estilos | Tailwind CSS v4 + CSS Custom Properties | CSS-in-JS | Cero costo en runtime, soporte nativo de variables dinámicas para Dark/Light y temas multi-tenant |
| 3 | Animaciones | CSS Transitions (`--ease-out`) + `motion/react` | Keyframes manuales | Sigue la skill `animate` de Emil Kowalski: CSS para press/hover y `Motion` (`layoutId`) para pestañas deslizantes |
| 4 | Gráficos ligeros | Componentes SVG tipados de alta precisión (`AreaChart` & `DonutChart`) | Librerías pesadas sin tematizar | Reproducción exacta 1:1 del resplandor azul `#347FF2`, tooltips oscuros, sparklines de KPIs y dona tricolor con cero parpadeo SSR |
| 5 | Testing | Vitest + React Testing Library + jsdom | Jest | Estándar constitucional rápido con soporte nativo ESM y TypeScript |
| 6 | Motor Global de 3 Atmósferas | `@theme inline` vinculado a variables CSS en `:root`, `:root[data-theme="light"]` y `:root[data-theme="eyecare"]` + script bloqueante inline en `<head>` | `filter: sepia()` o clases duplicadas `dark:` por componente | Actualiza el 100 % de utilidades Tailwind v4 (incluyendo modificadores de opacidad `/75`), gráficos SVG, toasts y scrollbars sin parpadeo inicial ni degradar imágenes |

---

## 3. Estructura de Archivos a Crear

```text
Ecommerce/
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
├── vitest.config.ts
├── src/
│   ├── app/
│   │   ├── globals.css                     # Tokens Obsidian Dark + Clean Light + easings + browser surfaces
│   │   ├── layout.tsx                      # Carga de Plus Jakarta Sans + JetBrains Mono + ThemeProvider + Toaster
│   │   ├── page.tsx                        # Entrada directa al Laboratorio Interactivo del Frontend Universal
│   │   └── design-system/
│   │       └── page.tsx                    # Ruta dedicada /design-system
│   └── shared/
│       ├── lib/
│       │   └── cn.ts                       # Utilidad clsx + tailwind-merge
│       ├── theme/
│       │   └── theme-provider.tsx          # Estado Obsidian Dark (default) / Light Mode persistente
│       ├── ui/
│       │   ├── button.tsx                  # Variantes: gold-cta, cobalt, secondary, ghost, icon
│       │   ├── status-badge.tsx            # Variantes: delivered, shipping, pending, cancelled
│       │   ├── kpi-glow-card.tsx           # 4 variantes radiales (cobalt, gold, ember, slate) + sparkline SVG
│       │   ├── sliding-tabs.tsx            # Tabs horizontales con Motion layoutId
│       │   ├── form-controls.tsx           # Input inset, SelectField, Switch azul, ImageDropzone, RichTextField
│       │   ├── charts.tsx                  # SalesAreaChart interactivo (7D/30D/90D/1A) y SummaryDonutChart
│       │   ├── orders-table.tsx            # Tabla operativa con búsqueda, filtro de estado, checkboxes y paginación
│       │   └── command-palette.tsx         # Modal buscador instantáneo Ctrl+K / Cmd+K
│       ├── layout/
│       │   └── merchant-shell.tsx          # Sidebar de 10 secciones + Topbar + malla facetada superior
│       └── showcase/
│           └── design-system-showcase.tsx  # Laboratorio interactivo: Kit UI + Dashboard + Pedidos + Nuevo Producto
└── tests/
    └── unit/
        └── universal-ui.test.tsx           # Tests automatizados de componentes, filtros, tabs, preview y temas
```
