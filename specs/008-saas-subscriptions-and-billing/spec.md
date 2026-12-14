# Especificación: 008 — Planes Comerciales, Suscripciones y Facturación SaaS
> **Estado:** APROBADO
> **Versión:** 2.0.0 | **Fecha:** 2026-12-13
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-13 (Decisión `A5` + `A2`)

---

## 1. Contexto y Motivación

Convierte la plataforma en un negocio SaaS completo de ingresos recurrentes (MRR/ARR). Gestiona la matriz oficial de planes comerciales (`Free`, `Starter`, `Professional`, `Enterprise`) en USD con ciclo mensual o anual (`20%` de ahorro), período de prueba gratuita de **14 días sin tarjeta**, cumplimiento transversal de cupos (`PlanEntitlements` sin destrucción de datos en downgrades), manejo de cobros vencidos (`PAST_DUE` con 7 días de gracia) y el portal financiero completo del comerciante.

**Páginas del Catálogo Maestro cubiertas en esta épica (4 páginas — activa `.10 Mi suscripción`):**
- `#085` Mi plan (`/stores/[storeSlug]/billing`)
- `#086` Cambiar de plan (`/stores/[storeSlug]/billing/plans`)
- `#087` Historial de facturación (`/stores/[storeSlug]/billing/invoices`)
- `#088` Métodos de pago de la suscripción (`/stores/[storeSlug]/billing/payment-methods`)

---

## 2. Decisiones Aprobadas por el Tech Lead

1. **Matriz Oficial de Planes en USD (`A5`):**
   - `FREE`: `US$ 0/mes` · Hasta `25` productos, `2` tiendas, `1` miembro, `3` plantillas y `0%` comisión SaaS.
   - `STARTER`: `US$ 19/mes` (`US$ 15/mes` facturado anual = `US$ 180/año`, `20%` dto.) · Hasta `250` productos, `3` miembros.
   - `PROFESSIONAL`: `US$ 49/mes` (`US$ 39/mes` facturado anual = `US$ 468/año`, `20%` dto.) · Hasta `2,500` productos, `10` miembros.
   - `ENTERPRISE`: `US$ 149/mes` (`US$ 119/mes` facturado anual = `US$ 1,428/año`, `20%` dto.) · Productos ilimitados, `50` miembros y SLA prioritario.
2. **Prueba Gratuita sin Fricción (`A5`):**
   - **14 días de prueba gratuita sin exigir tarjeta** al activar por primera vez un plan pago (`TRIALING`), permitiendo asociar medio de pago tokenizado antes o durante el período de prueba.
3. **Proveedores Recurrentes Desacoplados (`A2`):**
   - Soporte Sandbox local 100% funcional para **Stripe Billing** y **Mercado Pago Suscripciones**, con bóveda PCI-safe que almacena únicamente tokens opacos y últimos 4 dígitos (`last4`).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Cupones promocionales de adquisición SaaS (`#124` — Fase 2 `010`) y facturación corporativa mediante orden de compra manual offline.

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario (`OWNER`) | Titular financiero de la tienda | Cambiar de plan, iniciar trial, cancelar/reactivar suscripción, gestionar medios de pago y descargar facturas SaaS |
| Administrador / Staff (`ADMIN` / `STAFF`) | Equipo operativo de la tienda | Consultar plan activo y consumo de cupos (`#085`); mutaciones de suscripción restringidas a `OWNER` |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Cumplimiento transversal no destructivo de `PlanEntitlements` (`#085`, `#086`)
> **Cuando** una tienda cambia de plan comercial (`upgrade` o `downgrade`), **el sistema debe** sincronizar inmediatamente `stores.plan_tier`, registrar la factura o período `TRIALING` correspondiente y escribir en `audit_logs`, preservando intactos todos los productos existentes aunque superen el tope del nuevo plan inferior (bloqueando únicamente nuevas altas hasta liberar cupo o subir de plan).

### RF-02: Ciclo recurrente, período de gracia `PAST_DUE` y webhooks idempotentes (`#085`, `#087`)
> **Cuando** falla un cobro de renovación recurrente, **el sistema debe** marcar la suscripción como `PAST_DUE` con una ventana de gracia de **7 días**, notificar al comerciante en `#029`/`#085` manteniendo su tienda operativa y permitir reintentar/regularizar la factura pendiente desde `#087`.

### RF-03: Cancelación a fin de período y bóveda tokenizada (`#085`, `#088`)
> **Cuando** el propietario solicita cancelar su suscripción pagada a mitad de ciclo (`CB-02`), **el sistema debe** marcar `cancel_at_period_end = true` conservando los beneficios contratados hasta `current_period_end`, permitiendo reactivarla con un clic antes del vencimiento.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Idempotencia financiera | 100% de cambios de plan (`CB-01`) y webhooks recurrentes protegidos por clave única de idempotencia |
| RNF-02 | Seguridad PCI-DSS | Cero almacenamiento de números completos de tarjeta o CVV; solo tokens opacos + `brand`/`last4`/`exp` |
| RNF-03 | Cobertura de tests | ≥ 90% en reglas de `PlanEntitlements`, transiciones `TRIALING`/`ACTIVE`/`PAST_DUE`/`CANCEL_AT_PERIOD_END` y webhooks |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado |
|----|-----------|-------------------------|
| CB-01 | Doble clic o reintento con misma `idempotencyKey` en `#086` | Devuelve la suscripción resultante sin duplicar facturas SaaS ni reiniciar el período dos veces |
| CB-02 | Cancelación a mitad de mes o año pagado | Queda en `cancel_at_period_end = true` respetando los días ya pagados |
| CB-03 | Downgrade a `FREE` teniendo 30 productos activos (límite Free = 25) | No elimina ni archiva ningún producto; muestra aviso de exceso de cupo (`30 / 25`) e impide crear el producto 31 |
| CB-04 | Intento de eliminar el único método de pago teniendo suscripción `ACTIVE` sin prueba | Permite agregar uno nuevo como predeterminado primero o advierte antes de remover |

---

## 8. Dependencias

- **Depende de:** `003-auth-and-onboarding`, `004-merchant-core-and-settings`, `005-catalog-and-inventory`.
- **Habilita:** `002-commercial-website` (catálogo compartido de precios USD) y `009-superadmin-control-center` (métricas MRR/ARR globales).
