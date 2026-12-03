# 📋 IMPLEMENTATION ROADMAP - Frontend Web Admin

> **Nota (diciembre 2026):** este documento es el roadmap original de marzo y no se actualizó feature por feature. El estado vigente está en `docs/PLAN_MEJORAS.md` (fases) y `docs/TECH_DEBT.md` (pendientes y métricas). Las notificaciones y los reportes ya tienen interfaz; la auditoría sigue sin implementar.


**Documento Maestro de Funcionalidades**  
**Versión**: 1.0  
**Fecha**: 25 de Marzo de 2026  
**Status**: 🟢 En Ejecución

---

## 📊 Resumen Ejecutivo

| Métrica | Valor |
|---------|-------|
| **Cobertura Actual** | 75% (8 de 11 features con UI) |
| **Features Críticas Faltantes** | 3 (Notificaciones, Reportes, Auditoría) |
| **Timeline Estimado** | 2-3 semanas |
| **Backend Ready** | 90%+ endpoints documentados y funcionales |
| **Frontend Ready** | 7 features completas, 1 incompleta (payments) |

---

## 🗺️ Estado Actual: Backend vs Frontend

### Matriz de Cobertura

| Módulo | Backend<br/>Endpoints | Status | Frontend<br/>Feature | Progress | Est.<br/>Horas | Notas |
|--------|--------|--------|------|----------|--------|-------|
| **auth** | 3 (login, profile, refresh) | ✅ | `features/auth` | 75% | 4 | JWT + NextAuth |
| **products** | 5 (CRUD + barcode) | ✅ | `features/products` | 85% | 6 | Cloudflare R2 integrado |
| **categories** | 5 (CRUD) | ✅ | `features/categories` | 80% | 5 | Anidadas, tree view |
| **customers** | 6 (CRUD + statement) | ✅ | `features/customers` | 80% | 6 | Saldo persistido |
| **users** | 5 (CRUD + roles) | ✅ | `features/users` | 75% | 5 | Roles ADMIN/SELLER |
| **sellers** | 8+ (CRUD + comisiones) | ✅ | `features/sellers` | 70% | 8 | Comisiones dinámicas |
| **sales/transactions** | 8 (orders, sales, payments, void, list) | ✅ | `features/sales` | 80% | 10 | Doble partida contable |
| **accounting** | 6 (chart, ledger, reports) | ✅ | `features/accounting` | 85% | 12 | 5 tabs complejos |
| **payments (A/P)** | 4 (CRUD) | ✅ | `features/payments` | 60% | 6 | 🗑️ **ELIMINAR** |
| **notifications** | 5 (REST + WebSocket) | ✅ | ❌ | 0% | 12 | 🔔 **CRÍTICA** |
| **regions** | 2 (GET) | ✅ | inline | 50% | 0 | Read-only |

**Totales:**
- Backend: 56+ endpoints implementados, documentados, probados
- Frontend: 8 features operacionales, 1 parcial, 3 críticas faltantes
- Estimación total faltante: **38 horas** (2-3 semanas @ 15 hrs/semana)

---

## ❌ 🟡 ✅ CAMBIOS DE NAVEGACIÓN (FASE 1)

### Item a ELIMINAR: "Pagos a Proveedores"

**Por qué:**
- Módulo A/P (Cuentas por Pagar a proveedores)
- Este proyecto es A/R (Cuentas por Cobrar a clientes)
- Genera confusión en menú
- No corresponde al flujo de negocio

**Qué eliminar:**
- Ubicación actual: [web-admin/src/app/admin/layout.tsx](web-admin/src/app/admin/layout.tsx) - línea ~32
- Feature: `web-admin/src/features/payments/` (archivar, no eliminar)
- Ruta: `/admin/payments` (quedará 404)

**Confirmado:** ✅ Usuario aprobó eliminación

---

### Item a AGREGAR: "Auditoría"

**Ubicación en menú:** Entre "Contabilidad" y "Transacciones de Ventas"

**Configuración:**
```javascript
{
  label: 'Auditoría',
  url: '/admin/audit',
  icon: 'history'  // o audit
}
```

**Ruta:** `/admin/audit/page.tsx` (placeholder)

**UI:** "PRÓXIMAMENTE" + descripción de qué será (Log de auditoría)

**Backend:** ❌ No implementado aún (Fase 4)

**Archivos a crear:**
- `web-admin/src/app/admin/audit/page.tsx`

---

### Items a AGREGAR: "Reportes" (3 Sub-items)

**Ubicación en menú:** Antes de finales del menú (antes de settings si existe)

**Configuración (nuevo tipo: MenuGroup):**
```javascript
{
  label: 'Reportes',
  type: 'group',  // NEW
  items: [
    {
      label: 'Resumen de Ventas',
      url: '/admin/reports/sales-summary'
    },
    {
      label: 'Pagos Pendientes',
      url: '/admin/reports/pending-payments'
    },
    {
      label: 'Movimiento de Caja',
      url: '/admin/reports/cash-flow'
    },
    {
      label: 'Análisis por Vendedor',
      url: '/admin/reports/salesperson-analytics'
    }
  ]
}
```

**Rutas a crear:**
- `web-admin/src/app/admin/reports/sales-summary/page.tsx`
- `web-admin/src/app/admin/reports/pending-payments/page.tsx`
- `web-admin/src/app/admin/reports/cash-flow/page.tsx`
- `web-admin/src/app/admin/reports/salesperson-analytics/page.tsx`

**Backend endpoints listos:**
- ✅ `GET /transactions/sales-summary?from=YYYY-MM-DD&to=YYYY-MM-DD`
- ✅ `GET /transactions/pending-payments-summary`

---

## 🔔 NOTIFICACIONES (FASE 2) - CRÍTICA

### Estado Backend: ✅ 100% Listo

**Ubicación:** `backend/src/modules/notification/`

**Capacidades:**
- WebSocket: Socket.io namespace `/notifications`
- REST: `GET /notifications`, `POST /notifications/:id/read`
- Event listeners: Automáticos en transacciones, pagos
- Tipos: 15+ enums (TRANSACTION_CONFIRMED, PAYMENT_APPROVED, etc)
- Características: Timestamps, read/unread state, user filter

**Documentación:** [doc/BACKEND_SERVICES.md](doc/BACKEND_SERVICES.md#notifications)

### Estado Frontend: ❌ NO IMPLEMENTADO

**Necesario:**

#### 1. Feature `features/notifications/`
```
notifications/
├── hooks/
│   ├── useNotificationsSocket.ts     (WebSocket listener + state)
│   ├── useNotificationsQuery.ts      (React Query para fetch REST)
│   └── useNotificationsCount.ts      (Apenas unread count)
├── services/
│   └── notifications.service.ts      (API calls)
├── components/
│   ├── NotificationBell.tsx          (Icon + badge)
│   ├── NotificationDropdown.tsx      (Popup 5-10 últimas)
│   └── NotificationList.tsx          (Page completa)
├── types/
│   └── notification.types.ts
└── utils/
    └── notificationHelpers.ts        (Formatear tipo → label, color, icon)
```

#### 2. Integración UI

**TopBar:**
- Agregar `<NotificationBell />` junto a user menu button
- Badge rojo con número unread (solo si > 0)
- Click abre `<NotificationDropdown />`

**Full Page:**
- Ruta: `/admin/notifications`
- Lista completa con filtros (tipo, fecha, leído/no leído)
- Sorting: Más reciente primero
- Pagination: 10-20 por página

#### 3. WebSocket Listener

**Global (en MainLayout o providers):**
```typescript
const socket = io('http://localhost:3020/notifications', {
  auth: { token: session.accessToken }
});

socket.on('notification:new', (notification) => {
  // Update React Query cache
  // Show toast (optional)
});
```

**Estimación:** 12 horas (Fase 2 - 1 semana)

---

## 📊 REPORTES (FASE 3) - 4 Sub-Reportes

### Estado Backend: ✅ Parcialmente Listo

**Endpoints disponibles:**
- ✅ `GET /transactions/sales-summary?from=YYYY-MM-DD&to=YYYY-MM-DD`
- ✅ `GET /transactions/pending-payments-summary`
- ⚠️ Otros: Filtrar por transactions genérico (GET /transactions)

### Sub-Reporte 1: Sales Summary

**Ruta:** `/admin/reports/sales-summary`

**Datos backend:**
```
GET /transactions/sales-summary?from=2026-01-01&to=2026-03-31
```

**Respuesta esperada:**
```json
{
  "totalSales": 150000,
  "transactionCount": 45,
  "averageTransaction": 3333.33,
  "dateBreakdown": [
    { "date": "2026-03-25", "sales": 10000, "transactions": 5 },
    ...
  ]
}
```

**Frontend:**
- Filtro: DateRange picker (desde-hasta)
- KPI cards: Total | Transacciones | Promedio
- Gráfico: Recharts LineChart (ventas por día)
- Tabla: Detalles por fecha con totales
- Botón: Exportar CSV

**Estimación:** 6 horas

### Sub-Reporte 2: Pending Payments

**Ruta:** `/admin/reports/pending-payments`

**Datos backend:**
```
GET /transactions/pending-payments-summary
```

**Respuesta esperada:**
```json
{
  "totalPending": 85000,
  "totalDue": 32000,      // Vencidas
  "customerCount": 8,
  "customers": [
    {
      "id": "uuid",
      "name": "Cliente X",
      "dni": "11.111.111-1",
      "amount": 15000,
      "dueDate": "2026-03-20",
      "daysOverdue": 5
    },
    ...
  ]
}
```

**Frontend:**
- KPI cards: Total | Vencidas | Clientes
- Filtros: Por estado (vencidas/próximas)
- Tabla: Cliente | DNI | Monto | Vencimiento | Días Atraso | Acción
- Acción: Ver detalle de transacciones del cliente
- Botón: Exportar CSV

**Estimación:** 5 horas

### Sub-Reporte 3: Cash Flow

**Ruta:** `/admin/reports/cash-flow`

**Datos backend:**
- Filtrar transacciones por tipo (sale, payment, adjustment)
- Sumar ingresos vs egresos por período

**Frontend:**
- KPI cards: Ingresos | Egresos | Neto | Balance
- Gráfico: Recharts BarChart apilado (ingresos vs egresos)
- Filtro: DateRange picker
- Tabla: Movimientos detallados (Fecha | Tipo | Monto | Balance Acumulado)
- Botón: Exportar CSV

**Estimación:** 6 horas

### Sub-Reporte 4: Salesperson Analytics

**Ruta:** `/admin/reports/salesperson-analytics`

**Datos backend:**
- Filtrar transacciones por seller_id
- Sumar montos, contar transacciones, calcular comisiones (si está en transaction)

**Frontend:**
- Tabla ranking:
  - Vendedor | Ventas Total | Transacciones | Promedio/Venta | Comisión | Recaudado | Pendiente | % Cumplimiento
- Gráfico: Recharts BarChart top 5 vendedores por monto
- Filtro: DateRange picker
- Sorting: Por monto (descendente)
- Botón: Exportar CSV

**Estimación:** 6 horas

**Total Reportes:** ~23 horas (Fase 3 - 1.5 semanas)

---

## 📋 AUDITORÍA (FASE 4) - PostPoned

**Estado:** ❌ No implementado (backend ni frontend)

**Alcance futuro:**
1. Backend: Módulo `audit` con EventEmitter listeners en create/update/delete
2. Backend: Tabla `audit_logs` (user_id, table_name, action, old_values, new_values, timestamp)
3. Frontend: `features/audit` con AuditLogPage
4. UI: Filtros por tabla, usuario, fecha, tipo de acción

**Estimación:** 10 horas (planificada para Sprint siguiente)

**No iniciar hasta completar Fases 1-3.**

---

## ⏱️ PLAN DE IMPLEMENTACIÓN POR FASE

### Fase 1: Refactor Navegación (1 semana - 8 horas)
**Responsable:** Frontend  
**Bloqueadores:** Ninguno

- [ ] Modificar `layout.tsx`: eliminar "Pagos Proveedores"
- [ ] Crear item "Auditoría" (en menú, ruta vacía)
- [ ] Crear MenuGroup "Reportes" con 4 subitems
- [ ] Crear ruta `/admin/audit/page.tsx` (placeholder)
- [ ] Crear 4 rutas reportes (4x `/admin/reports/{type}/page.tsx`)
- [ ] Test: Verificar menú funciona, rutas no rompen
- [ ] PR & Merge

**Archivos modificar:** 1 (`layout.tsx`)  
**Archivos crear:** 5 (audit page + 4 report pages)

---

### Fase 2: Notificaciones (1 semana - 12 horas) ⭐
**Responsable:** Frontend  
**Bloqueadores:** Ninguno (backend ready)  
**Prioridad:** 🔴 ALTA

- [ ] Crear `features/notifications/` con estructura
- [ ] Implementar `useNotificationsSocket()` hook
- [ ] Implementar `useNotificationsQuery()` hook
- [ ] Crear componentes: `NotificationBell`, `NotificationDropdown`
- [ ] Crear página `/admin/notifications` con `NotificationList`
- [ ] Integrar `<NotificationBell />` en TopBar
- [ ] Test: WebSocket conecta, recibe notificaciones, UI actualiza
- [ ] PR & Merge

**Archivos crear:** 8-10 (feature structure + components + page)

---

### Fase 3: Reportes (1.5 semanas - 23 horas)
**Responsable:** Frontend  
**Bloqueadores:** Fase 1 (rutas deben existir)  
**Prioridad:** 🟡 MEDIA

- [ ] Crear `features/reports/` con services, hooks, types
- [ ] Implementar `ReportService` que consume endpoints
- [ ] Implementar 4 report pages:
  - [ ] `sales-summary/page.tsx` + gráfico
  - [ ] `pending-payments/page.tsx` + tabla
  - [ ] `cash-flow/page.tsx` + dashboard
  - [ ] `salesperson-analytics/page.tsx` + ranking
- [ ] Agregar gráficos (Recharts)
- [ ] Agregar filtros (DateRange) en cada reporte
- [ ] Agregar botones exportar CSV
- [ ] Test: Todos los reportes cargan datos, filtros funcionan
- [ ] PR & Merge

**Archivos crear:** 10-12 (feature structure + 4 pages + components)

---

### Fase 4: Auditoría (Later Sprint)
**Responsable:** Backend + Frontend  
**Bloqueadores:** Fases 1-3 deben estar merged  
**Prioridad:** 🔵 BAJA

- [ ] Backend: Crear módulo audit
- [ ] Backend: Crear EventEmitter listeners
- [ ] Backend: Crear tabla audit_logs
- [ ] Frontend: Implementar `features/audit`
- [ ] Frontend: Crear AuditLogPage con filtros
- [ ] Test: Logs se registran, se muestran en UI
- [ ] PR & Merge

**Timeline:** Próximas 2 semanas (después de Fases 1-3)

---

## 📁 Estructura de Carpetas a Crear

```
web-admin/src/
├── features/
│   ├── notifications/              ← NEW (Fase 2)
│   │   ├── hooks/
│   │   │   ├── useNotificationsSocket.ts
│   │   │   ├── useNotificationsQuery.ts
│   │   │   └── useNotificationsCount.ts
│   │   ├── services/
│   │   │   └── notifications.service.ts
│   │   ├── components/
│   │   │   ├── NotificationBell.tsx
│   │   │   ├── NotificationDropdown.tsx
│   │   │   ├── NotificationItem.tsx
│   │   │   └── NotificationList.tsx
│   │   ├── types/
│   │   │   └── notification.types.ts
│   │   └── utils/
│   │       └── notificationHelpers.ts
│   ├── reports/                    ← NEW (Fase 3)
│   │   ├── hooks/
│   │   │   ├── useSalesSummary.ts
│   │   │   ├── usePendingPayments.ts
│   │   │   ├── useCashFlow.ts
│   │   │   └── useSalespersonAnalytics.ts
│   │   ├── services/
│   │   │   └── reports.service.ts
│   │   ├── components/
│   │   │   ├── ReportFilters.tsx
│   │   │   ├── ReportKPIs.tsx
│   │   │   └── ExportButton.tsx
│   │   ├── types/
│   │   │   └── report.types.ts
│   │   └── utils/
│   │       └── reportHelpers.ts
│   └── audit/                      ← NEW (Fase 4, placeholder)
│       └── ...
└── app/
    └── admin/
        ├── layout.tsx              ← MODIFY (Fase 1)
        ├── audit/                  ← NEW (Fase 1)
        │   └── page.tsx
        └── reports/                ← NEW (Fase 1)
            ├── sales-summary/
            │   └── page.tsx
            ├── pending-payments/
            │   └── page.tsx
            ├── cash-flow/
            │   └── page.tsx
            └── salesperson-analytics/
                └── page.tsx
```

---

## 📊 Métricas de Éxito

| Fase | Métrica | Target | URL/Archivo |
|------|---------|--------|-------------|
| **1** | Menú items | 10 (sin Payments) | layout.tsx |
| **1** | Rutas nuevas | 5 sin errores | /audit, /reports/* |
| **1** | PR merged | Sí | GitHub |
| **2** | WebSocket | Conecta sin errores | Browser DevTools |
| **2** | Bell icon | Visible en TopBar | /admin (cualquier page) |
| **2** | Notificaciones recibidas | Se muestran en UI | /admin/notifications |
| **3** | Reportes cargan | 4/4 sin errores | /admin/reports/* |
| **3** | Gráficos | Visibles + datos | Cada página de reporte |
| **3** | Filtros | Funcionan | DateRange en reportes |
| **4** | Logs registrados | Aparecen en BD | Backend audit table |

---

## 🔗 Referencias Importantes

**Backend Endpoints:** [doc/BACKEND_SERVICES.md](doc/BACKEND_SERVICES.md)  
**Entidades DB:** [doc/ENTITIES.md](doc/ENTITIES.md)  
**Design System:** [.github/instructions/frontend-design-system.instructions.md](.github/instructions/frontend-design-system.instructions.md)  
**Frontend Instructions:** [.github/copilot-instructions.md](.github/copilot-instructions.md)

---

## ✅ Validación Pre-Implementación

- ✅ Plan revisado y aprobado por usuario
- ✅ Backend endpoints verificados y documentados
- ✅ Design system ready
- ✅ Estructura carpetas definida
- ✅ Dependencias (Recharts, socket.io-client) disponibles
- ✅ No hay bloqueadores técnicos

---

## 📝 Historial de Cambios

| Fecha | Versión | Cambio |
|-------|---------|--------|
| 2026-03-25 | 1.0 | Documento inicial creado |

---

**Última actualización:** 25 de Marzo de 2026  
**Próximo review:** Después de Fase 1 (28 de Marzo)  
**Mantenedor:** Frontend Team  

