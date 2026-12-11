# Plan Técnico: 001 — Fundación Multi-tenant y Arquitectura Base
> **Estado:** PENDIENTE DE APROBACIÓN DE SPEC
> **Versión:** 0.1.0 | **Fecha:** 2026-12-06
> **Spec de referencia:** [`specs/001-platform-foundation/spec.md`](spec.md)
> **Aprobado por:** —

---

> ⚠️ **Regla SDD (`.agents/02-architect-agent.md`):** Este plan técnico **no debe redactarse ni aprobarse** hasta que `spec.md` cambie a estado `[APROBADO]` por el Tech Lead.

## Secciones a completar por el Architect Agent tras aprobar `spec.md`

1. **Resumen de la Solución** (organización modular Next.js/Node, estrategia multi-tenant en PostgreSQL).
2. **Arquitectura General** (middleware de resolución de host/subdominio, inyección de `TenantContext`).
3. **Decisiones Técnicas** (Prisma vs Drizzle, monorepo vs app modular, librería de validación Zod, logger).
4. **Estructura de Módulos y Archivos** (`src/shared/`, `src/modules/tenants/`, `src/modules/identity/`, `tests/`).
5. **Modelos de Datos Iniciales** (`users`, `stores`, `store_memberships`, `audit_logs`).
6. **Contratos Públicos Internos** (`TenantResolver`, `Money`, `AuditService`).
7. **Estrategia de Testing** (Vitest unitario + integración con BD de pruebas para aislamiento multi-tenant).
8. **Riesgos Técnicos y Dependencias Externas**.
