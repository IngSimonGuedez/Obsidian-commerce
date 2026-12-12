# Especificación: 004 — Panel del Comerciante: Core, Configuración, Seguridad y Soporte
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-11
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-11

---

## 1. Contexto y Motivación

Establece el contenedor operativo (*workspace shell*) del **Panel del Propietario de la Tienda (`/stores/[storeSlug]/*`)**, su barra lateral jerárquica agrupada en **10 secciones profesionales**, el **Dashboard de métricas ejecutivas**, la bandeja cronológica de **notificaciones operativas**, la **configuración comercial/fiscal e impuestos jurisdiccionales LATAM/Global**, la gestión de **perfil y sesiones activas**, y el canal directo de **tickets de soporte** hacia el equipo SaaS, concebidos íntegramente bajo **OBSIDIAN — Dark Cinematic Art Direction** (cero plantillas genéricas de IA).

**Páginas del Catálogo Maestro cubiertas en MVP (7 pantallas core + menú de 10 secciones):**
- `#028` Panel principal (`/stores/[storeSlug]` y `/stores/[storeSlug]/dashboard`)
- `#029` Notificaciones (`/stores/[storeSlug]/notifications`)
- `#063` Configuración general y fiscal (`/stores/[storeSlug]/settings/general`)
- `#067` Impuestos jurisdiccionales (`/stores/[storeSlug]/settings/taxes`)
- `#090` Mis solicitudes de soporte (`/stores/[storeSlug]/support/tickets`)
- `#091` Perfil de usuario (`/stores/[storeSlug]/account/profile`)
- `#092` Seguridad y sesiones (`/stores/[storeSlug]/account/security`)

---

## 2. Decisiones Cerradas por el Tech Lead

1. **Inmutabilidad de moneda base tras el primer pedido real (`CB-01`):** El comerciante puede cambiar libremente la moneda principal (`default_currency_code` ISO 4217) de su tienda en `#063` mientras la tienda no registre pedidos pagados (`paid_orders_count === 0`). Una vez exista al menos un pedido real pagado, el backend rechaza el cambio directo con `StoreCurrencyLockedError` (`409`) hasta habilitar multimoneda en Fase 2 (`012`).
2. **Precisión aritmética tributaria sin flotantes:** La tasa impositiva de `#067` se persiste en puntos básicos enteros (`tax_rate_basis_points`, ej. `1900` = `19.00%`, `1600` = `16.00%`, `700` = `7.00%`) junto con la modalidad `tax_inclusive` (`true` incluido en precio vs `false` adicionado en checkout), integrándose con `Money.calculateTax()`.

---

## 3. Objetivos

- [x] Implementar el *App Shell* multi-tenant del comerciante con navegación jerárquica de las 10 secciones del catálogo, conmutador rápido de tienda (`/stores`), indicador de plan (`FREE`/`STARTER`/`PROFESSIONAL`/`ENTERPRISE`), paleta de comandos `Ctrl + K` contextualizada por `storeSlug` y contador de notificaciones sin leer.
- [x] Mostrar en el Dashboard (`#028`): ventas brutas, ingresos netos, pedidos pendientes, nuevos clientes, tasa de conversión, serie temporal comparativa (`today`, `7d`, `30d`, `month`) frente al período inmediato anterior y lista guiada de activación cuando la tienda aún no tiene ventas (cero errores `NaN%`).
- [x] Permitir configurar datos comerciales/fiscales (`#063`: razón social, NIT/RFC/RUC/RUT, contacto, dirección fiscal, zona horaria y moneda base con bloqueo post-pedido) e impuestos jurisdiccionales (`#067`: etiqueta IVA/IGV/ITBMS/ITBIS, tasa exacta y previsualización viva con `Money`).
- [x] Proveer bandeja de notificaciones (`#029`), edición de perfil e idioma preferido (`#091`), rotación de contraseña + revocación individual/masiva de sesiones remotas (`#092`) y mesa de tickets de soporte con hilo de respuestas aislada por `store_id` (`#090`).

---

## 4. Fuera de Alcance (Diferido a Fase 2)

- Bitácora extendida de actividad reciente (`#030`), monedas múltiples simultáneas (`#068`), dominios DNS/SSL propios (`#070`), centro de ayuda documental (`#089`) y preferencias granulares multicanal (`#093`).

---

## 5. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario / Admin de Tienda (`OWNER` / `ADMIN`) | Titular o administrador con membresía activa en `store_memberships` | Lectura de KPIs, gestión completa de ajustes `#063`/`#067`, notificaciones `#029`, soporte `#090` y cuenta personal `#091`/`#092` |
| Colaborador (`STAFF`) | Miembro operativo del comercio | Lectura de Dashboard `#028`, notificaciones `#029`, soporte `#090` y gestión de su propio perfil/sesiones `#091`/`#092` (sin mutar moneda ni datos fiscales de `#063`/`#067`) |

---

## 6. Requisitos Funcionales (Notación EARS)

### RF-01: Visualización de KPIs comparativos y estado vacío guiado en Dashboard (`#028`)
> **Cuando** un miembro autorizado accede a `/stores/{storeSlug}` (o `/stores/{storeSlug}/dashboard`) y selecciona un rango temporal (`today`, `7d`, `30d`, `month`), **el sistema debe** calcular ventas brutas, ingresos netos, pedidos pendientes, clientes nuevos, tasa de conversión y variación porcentual frente al período equivalente anterior exclusivamente para su `store_id`.

**Criterios de aceptación:**
- [x] Una tienda recién creada sin pedidos devuelve métricas en `0` formateadas en su moneda ISO 4217, variación `0.0%` (nunca `NaN%` ni `Infinity%`) y despliega la guía interactiva de activación comercial.
- [x] Un usuario autenticado sin membresía en `storeSlug` recibe `404` / rechazo de aislamiento sin filtrar metadatos del comercio ajeno.

### RF-02: Bandeja cronológica de notificaciones operativas (`#029`)
> **Cuando** el comerciante consulta `/stores/{storeSlug}/notifications`, **el sistema debe** listar las notificaciones de su `store_id` filtrables por categoría (`ALL`, `UNREAD`, `ORDERS`, `INVENTORY`, `ACCOUNT`) y permitir marcar ítems individuales o toda la bandeja como leídos.

**Criterios de aceptación:**
- [x] Marcar notificaciones de otra tienda mediante manipulación de `notificationId` es rechazado por aislamiento multi-tenant (`store_id`).

### RF-03: Configuración general, fiscal e impuestos jurisdiccionales (`#063`, `#067`)
> **Cuando** un `OWNER` o `ADMIN` actualiza los datos comerciales/fiscales en `#063` o la regla tributaria en `#067`, **el sistema debe** validar el esquema tipado, verificar el candado de moneda (`paid_orders_count === 0` si cambia `defaultCurrencyCode`), persistir los cambios transaccionalmente y registrar `store.settings_updated` / `store.taxes_updated` en `audit_logs`.

**Criterios de aceptación:**
- [x] Intentar cambiar `defaultCurrencyCode` cuando `paid_orders_count > 0` lanza `StoreCurrencyLockedError` (`409`).
- [x] `#067` calcula en tiempo real el desglose `net + tax === gross` mediante `Money.calculateTax()` respetando monedas con `0` decimales (`CLP`) y `2` decimales (`USD`, `MXN`, `COP`, `PEN`, `ARS`, `BRL`, `DOP`, `EUR`).

### RF-04: Mesa de solicitudes de soporte con hilo de mensajes (`#090`)
> **Cuando** el comerciante crea un ticket o responde en `/stores/{storeSlug}/support/tickets`, **el sistema debe** generar un código legible único (`TKT-YYYY-XXXX`), vincular `store_id` y `created_by_user_id`, asignar estado `OPEN`, persistir el mensaje inicial o respuesta y registrar `support.ticket_created` en `audit_logs`.

**Criterios de aceptación:**
- [x] Un comercio `Tenant A` jamás puede listar, leer ni responder tickets pertenecientes a `Tenant B`.

### RF-05: Gestión de perfil, cambio de contraseña y control de sesiones (`#091`, `#092`)
> **Cuando** el usuario actualiza su perfil en `#091`, rota su contraseña en `#092` o revoca sesiones activas, **el sistema debe** validar la contraseña actual con `scrypt` antes de cambiarla y, al revocar sesiones remotas, invalidar todas las filas activas de `auth_sessions` del usuario **excepto** el `token_hash` de la sesión actual activa.

**Criterios de aceptación:**
- [x] Tras ejecutar "Cerrar todas las demás sesiones", la sesión actual permanece autenticada mientras cualquier cookie de otro navegador/dispositivo queda revocada inmediatamente (`revoked_at IS NOT NULL`).

---

## 7. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Rendimiento Dashboard | Agregación SQL de KPIs en `< 400ms` mediante índice compuesto `(store_id, metric_date)` |
| RNF-02 | Originalidad Visual | **ORIGINALIDAD SIEMPRE (Principio 2.8):** 7 composiciones espaciales distintas bajo `obsidian-art-direction` + `impeccable` (`craft-floor`), contraste WCAG AA ≥ 4.5:1 |
| RNF-03 | Cobertura y Aislamiento | ≥ 90% de pruebas de integración SQL sobre PostgreSQL real (`PGlite`), incluyendo pruebas negativas cruzadas *Tenant A vs Tenant B* |

---

## 8. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Intento de cambiar la moneda base de una tienda con `paid_orders_count > 0` | Bloqueado con HTTP `409` (`STORE_CURRENCY_LOCKED`) preservando la integridad contable |
| CB-02 | Revocación masiva de sesiones en `#092` | Invalida todas las sesiones remotas del usuario preservando intacta la sesión actual |
| CB-03 | Miembro con rol `STAFF` intenta modificar configuración fiscal `#063` o impuestos `#067` | Bloqueado con HTTP `403` (`INSUFFICIENT_STORE_ROLE`) |

---

## 9. Dependencias con otras Features

- **Depende de:** `000-universal-design-system`, `001-platform-foundation` y `003-auth-and-onboarding`.
- **Es prerrequisito directo de:** `005-catalog-and-inventory`, `006-storefront-and-theme-editor`, `007-checkout-orders-and-customers`, `008-saas-subscriptions-and-billing` y `009-superadmin-control-center`.
