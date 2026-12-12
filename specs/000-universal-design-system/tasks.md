# Tareas: 000 — Sistema de Diseño y Frontend Universal
> **Plan de referencia:** [`specs/000-universal-design-system/plan.md`](plan.md)
> **Inicio:** 2026-12-06 | **Estado:** COMPLETADO Y AUDITADO (5/5)

---

## Progreso General

```text
Total:       5 tareas
Completadas: 5
En curso:    0
Pendientes:  0
```

---

## Bloque 1: Infraestructura Frontend y Tokens CSS

- [x] **T-01** — Configurar Next.js (App Router), TypeScript estricto, Tailwind CSS v4, Vitest y sistema de tokens `Obsidian Cobalt & Solar Gold` (Dark default + Light Mode)
  - **Archivos creados:** `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `src/app/globals.css`, `src/shared/lib/cn.ts`, `src/shared/theme/theme-provider.tsx`

---

## Bloque 2: Kit Universal de Componentes UI

- [x] **T-02** — Implementar primitivos y componentes compuestos (`Button`, `StatusBadge`, `KpiGlowCard`, `SlidingTabs`, `FormControls`, `Charts`, `OrdersTable`, `CommandPalette`)
  - **Archivos creados:** `src/shared/ui/*.tsx`

---

## Bloque 3: App Shell y Página Interactiva de Prueba UI

- [x] **T-03** — Construir `MerchantShell` (Sidebar de 10 secciones + Topbar `Ctrl+K` + Sol/Luna) y el Laboratorio Interactivo (`Kit de Componentes UI` + simuladores vivos de `Dashboard`, `Pedidos` y `Nuevo Producto`)
  - **Archivos creados:** `src/shared/layout/merchant-shell.tsx`, `src/shared/showcase/design-system-showcase.tsx`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/design-system/page.tsx`

---

## Bloque 4: Validación, Tests Automatizados y Auditoría

- [x] **T-04** — Ejecutar tests unitarios/integración UI en Vitest (`4/4 passed`) y validar `tsc --noEmit` (`0 errors`)
  - **Archivos creados:** `tests/unit/universal-ui.test.tsx`, `tests/setup.ts`

---

## Bloque 5: Motor Global de 3 Atmósferas Visuales (`obsidian`, `light`, `eyecare`)

- [x] **T-05** — Implementar tokens semánticos `@theme inline` WCAG AA para Modo Oscuro OBSIDIAN, Modo Claro Arquitectónico y Modo Protector de Vista (pergamino cálido sin luz azul), hidratación sin parpadeo SSR, control `AtmosphericModeSwitcher` con teclado (`radiogroup`), integración en las 14+1 vistas del sistema + `Ctrl + K` + `Toaster`, limpieza de colores fijos y suite de tests automatizados
  - **Archivos afectados:** `src/app/globals.css`, `src/app/layout.tsx`, `src/shared/theme/theme-provider.tsx`, `src/shared/ui/atmospheric-mode-switcher.tsx`, `src/modules/merchant-admin/ui/*`, `src/modules/identity/ui/auth-monolith-stage.tsx`, `src/modules/tenants/ui/*`, `src/shared/layout/merchant-shell.tsx`, `src/shared/showcase/design-system-showcase.tsx`, `src/shared/ui/{charts,command-palette,form-controls,architectural-drawer,split-confirm-dialog}.tsx`, `tests/unit/visual-modes.test.tsx`
