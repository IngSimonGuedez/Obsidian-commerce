# Especificación: 008 — Planes Comerciales, Suscripciones y Facturación SaaS
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Convierte la plataforma en un verdadero negocio SaaS de ingresos recurrentes (MRR/ARR). Gestiona los planes comerciales (`Free`, `Starter`, `Professional`, `Enterprise`), los ciclos mensuales y anuales, los períodos de prueba, la aplicación automática de límites por plan (`PlanEntitlements`) y el portal de facturación del comerciante.

**Páginas del Catálogo Maestro cubiertas en MVP:**
- `#085` Mi plan · `#086` Cambiar de plan · `#087` Historial de facturación · `#088` Métodos de pago de la suscripción.

---

## 2. Objetivos

- [ ] Definir el motor central `PlanEntitlements` que controla límites cuantitativos (máx. productos, miembros, plantillas) y módulos habilitados según el plan de cada tienda.
- [ ] Permitir al comerciante contratar, mejorar (*upgrade*), reducir (*downgrade*) o cancelar su suscripción mensual o anual desde `#085`–`#086`.
- [ ] Automatizar la renovación, manejo de fallos de cobro (*grace period* / *past due*), recibos descargables (`#087`) y actualización de tarjetas (`#088`).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Cupones promocionales complejos para suscripciones SaaS (`#124` — Fase 2) y facturación empresarial a medida con orden de compra manual.

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario de Tienda (`StoreOwner`) | Responsable financiero del comercio ante el SaaS | Ver consumo de plan, cambiar plan, gestionar medio de pago y descargar facturas SaaS |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Cumplimiento transversal de límites de plan (`PlanEntitlements`)
> **El sistema debe** verificar en backend los derechos y límites del plan activo de la tienda antes de ejecutar acciones restringidas (ej. publicar más productos del límite permitido).

**Criterios de aceptación:**
- [ ] Si un comercio hace *downgrade* a un plan inferior con menos cupo del que ya usa, sus datos existentes no se destruyen, pero no puede crear nuevos recursos por encima del nuevo tope hasta liberar cupo o subir de plan.

### RF-02: Ciclo de cobro recurrente y período de gracia (`#085`–`#088`)
> **Cuando** falla el cobro recurrente de una suscripción activa, **el sistema debe** marcar la suscripción como `PAST_DUE`, notificar al propietario manteniendo la tienda operativa durante un período de gracia configurable y restringirla solo si vence dicho plazo sin pago.

**Criterios de aceptación:**
- [ ] Los webhooks de renovación/cancelación del proveedor de facturación SaaS se procesan de forma idempotente y auditable.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Confiabilidad de webhooks | Procesamiento idempotente al 100% con registro de firma criptográfica verificada |
| RNF-02 | Cobertura de tests | ≥ 90% en reglas de `PlanEntitlements`, transiciones de estado de suscripción y prorrateos |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Doble clic o reintento al cambiar de plan en `#086` | Clave de idempotencia evita generar dos suscripciones activas para la misma tienda |
| CB-02 | Cancelación de suscripción pagada a mitad de mes/año | La suscripción queda marcada `CANCEL_AT_PERIOD_END` respetando los días ya pagados |

---

## 8. Dependencias con otras Features

- **Depende de:** `003-auth-and-onboarding` y `004-merchant-core-and-settings`.
- **Conecta directamente con:** `009-superadmin-control-center`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [x] **Resuelto (`2026-12-13`, `A5`):** Matriz oficial en **USD** (`Free $0` · `Starter $19` · `Professional $49` · `Enterprise $149`/mes, **20% dto. anual** y **14 días de prueba gratis sin exigir tarjeta**).
- [ ] ¿Qué pasarela procesará el **cobro recurrente de suscripciones SaaS** en Latinoamérica (ej. **Stripe Billing** + **Mercado Pago Suscripciones**)?
