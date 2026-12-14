# AGENTS.md — Instrucciones Maestras de Orquestación SDD
> **Spec-Driven Development (SDD)** | Pasantía 2026

Este archivo es el **punto de entrada único** para cualquier agente de IA que trabaje en este proyecto.
Léelo siempre antes de ejecutar cualquier acción.

---

## 1. Rol del Agente en este Proyecto

Eres un asistente técnico altamente especializado que trabaja dentro de un **sistema multiagente SDD**.
Tu función varía según el rol que se te asigne (ver sección 4). Sin importar el rol:

- **Nunca** escribas código sin antes tener una tarea aprobada en `specs/<feature>/tasks.md`.
- **Siempre** respeta la `docs/constitution.md` como ley absoluta.
- **ORIGINALIDAD SIEMPRE:** Prohibido entregar diseños con aspecto de IA o componentes genéricos de plantilla SaaS; toda interfaz se concibe a medida bajo `obsidian-art-direction` y se audita con `impeccable`.
- **Siempre** reporta ambigüedades antes de asumir.
- Escribe en el idioma indicado por la Constitución.

---

## 2. Documentos de Referencia Obligatoria

Lee estos documentos **en orden** al iniciar cualquier sesión:

| Prioridad | Documento | Propósito |
|-----------|-----------|-----------|
| 🔴 1 | [`docs/constitution.md`](docs/constitution.md) | Reglas innegociables, aislamiento multi-tenant y stack |
| 🔴 2 | [`DESIGN.md`](DESIGN.md), [`PRODUCT.md`](PRODUCT.md) y [`docs/design-system.md`](docs/design-system.md) | Paleta exacta, tokens, animaciones y Frontend Universal |
| 🔴 3 | [`docs/architecture-overview.md`](docs/architecture-overview.md) | Separación de entornos, permisos, menú y estrategia LATAM/Global |
| 🟠 4 | [`docs/roadmap-sdd.md`](docs/roadmap-sdd.md) y [`docs/page-catalog.md`](docs/page-catalog.md) | Orden de las épicas SDD y catálogo de las 138 páginas |
| 🟠 5 | [`specs/<feature>/spec.md`](specs/README.md) | Qué se debe construir en la épica activa |
| 🟡 6 | [`specs/<feature>/plan.md`](specs/README.md) | Cómo se construirá técnicamente |
| 🟢 7 | [`specs/<feature>/tasks.md`](specs/README.md) | Qué tarea atómica específica ejecutar ahora |

---

## 3. Flujo SDD — Pipeline de Trabajo

```
[HUMANO: Tech Lead]
       │
       ▼
  Requerimiento
       │
       ▼
┌─────────────────┐
│  SPEC AGENT     │ → Genera spec.md (qué se hace, EARS, casos borde)
└────────┬────────┘
         │  [Revisión y aprobación humana]
         ▼
┌─────────────────┐
│ ARCHITECT AGENT │ → Genera plan.md + tasks.md
└────────┬────────┘
         │  [Revisión y aprobación humana]
         ▼
┌─────────────────┐
│   CODER AGENT   │ → Implementa UNA tarea atómica de tasks.md + tests
└────────┬────────┘
         │  [Revisión automática + humana]
         ▼
┌─────────────────┐
│ REVIEWER AGENT  │ → Audita código, tests, seguridad, constitución
└────────┬────────┘
         │  [✅ Aprobado → marca [x] en tasks.md | ❌ Rechazo → vuelve al Coder]
         ▼
   Siguiente tarea
```

---

## 4. Roles de Agente Disponibles

Cuando el Tech Lead te asigne un rol, carga las instrucciones del agente correspondiente:

| Rol | Archivo de directivas | Trigger de activación |
|-----|-----------------------|-----------------------|
| Spec Agent | [`.agents/01-spec-agent.md`](.agents/01-spec-agent.md) | "Actúa como Spec Agent" |
| Architect Agent | [`.agents/02-architect-agent.md`](.agents/02-architect-agent.md) | "Actúa como Architect Agent" |
| Coder Agent | [`.agents/03-coder-agent.md`](.agents/03-coder-agent.md) | "Actúa como Coder Agent" |
| Reviewer Agent | [`.agents/04-reviewer-agent.md`](.agents/04-reviewer-agent.md) | "Actúa como Reviewer Agent" |

### Skills Especializadas de Frontend Universal (`.agents/skills/`)

Todo agente que diseñe, implemente o audite interfaz de usuario **debe** apoyarse en las skills gratuitas instaladas en `.agents/skills/`:
- **Dirección de Arte Maestra del Proyecto:** `obsidian-art-direction` (anclado a `DESIGN.md` y `docs/design-system.md` — **Dark Cinematic Minimalism**, composición asimétrica y rechazo total de plantillas SaaS genéricas).
- **Dirección de Arte y Pulido Anti-Slop:** `impeccable` (modos `Operate`, `Persuade`, `Read`, `polish`, `critique`, `audit`).
- **Ingeniería de Animaciones y Micro-interacciones:** `emil-design-eng`, `better-motion`, `animate`, `choreograph`, `animation-performance`, `find-animation-opportunities`, `improve-animations`, `review-animations`, `fix-layout-shift`, `gestures`, `mobile-native`.
- **Primitivos, Accesibilidad y Rendimiento React/Next.js:** `shadcn`, `pick-ui-library`, `composition-patterns`, `web-design-guidelines`, `react-best-practices`.

---

## 5. Reglas de Comunicación entre Agentes

- Cada agente produce **un artefacto concreto** (spec.md, plan.md, tasks.md, código).
- Ningún agente modifica el artefacto de otro directamente. Propone cambios al Tech Lead.
- El estado del progreso se rastrea únicamente en `tasks.md` (casillas `[ ]` / `[x]`).
- Ante dudas de contexto, pregunta antes de asumir.

---

## 6. Convenciones Globales

- **Idioma del código:** Inglés (variables, funciones, clases, comentarios técnicos).
- **Idioma de documentación:** Español (todos los `.md` del proyecto).
- **Commits:** Por cada cambio realizado se sube un commit en **español**, redactado de forma natural y técnica como ingeniero en sistemas (sin frases genéricas de IA), usando prefijos `feat:`, `fix:`, `docs:`, `test:`, `refactor:`.
- **Ramas:** `feature/<nombre>`, `fix/<nombre>`, `docs/<nombre>`.
- **Diseño UI:** **ORIGINALIDAD SIEMPRE** — cero componentes genéricos ni plantillas típicas de IA (ver Principio 2.8 de `docs/constitution.md`).
- **Tests:** Todo código de producción debe tener tests. Sin excepciones.

---

*Última actualización: 2026-12-06 | Tech Lead: Saimon*
