# Deuda técnica

Registro de lo que se sabe que falta, con cifras medidas en el momento de escribir este documento. Actualizar al cerrar cada punto; los ratchets de lint en CI bajan automáticamente cuando se corrige.

## Medidas actuales

| Área | Métrica | Valor | Dónde se controla |
|---|---|---|---|
| Backend | Warnings de ESLint (`any`, variables sin usar) | 56 | `.github/workflows/ci.yml`, `--max-warnings=56` |
| Backend | `any` en código | 31 | — |
| web-admin | Warnings de ESLint | 95 | `--max-warnings=95` |
| web-admin | `any` en código | 37 | — |
| web-seller | Warnings de ESLint | 39 | `--max-warnings=39` |
| web-seller | `any` en código | 13 | — |
| Seeds | Archivos con `console` (aceptable: scripts de terminal) | 6 | — |

Para bajar un ratchet: corregir warnings, medir con `npx eslint src --max-warnings=0` (o el número real) y actualizar el valor en CI.

## Pendientes funcionales (decisión de negocio)

- **Auditoría.** Implementada (ver `SECURITY.md`). Pendiente si hace falta: auditar maestros (clientes, productos, precios) y registrar intentos rechazados; escribir el registro dentro de la transacción de la operación.
- **Balance de comprobación y estado de resultados.** Requiere confirmar el alcance de cuentas con quien lleva la contabilidad.
- **Folio de factura único en la base.** Resuelto con la migración `UniqueSaleInvoiceFolio` (índice parcial sobre ventas). Antes de aplicarla en un entorno con datos, la migración se detiene y lista los folios repetidos si existen.
- **Asientos contables.** Todos se escriben dentro de la transacción de la operación (venta, conversión, cobro, nota de crédito, anulación, liquidación). Ya no hay listener ni servicios paralelos de asientos. `ReverseEntriesService` queda sin llamadores: eliminarlo si nadie lo necesita.
- **Modo sin conexión** para vendedores, **portal de clientes**, **integración con el SII (DTE)**: proyectos aparte.
- **Cobros por sobre el compromiso.** Resuelto: se rechazan (400), sin tolerancia; el saldo del cliente no queda negativo por un cobro. Si un cliente entrega de más, el sobrante no se registra como cobro.
- **Nota de crédito y compromisos de pago.** La nota rebaja los compromisos pendientes de la venta (vencimiento más lejano primero; el que queda en 0 se anula) y se rechaza si excede lo pendiente. Anular la nota los restituye. Límite: una venta ya cobrada por completo no admite notas y no hay devolución de dinero.
- **Refresh token.** Resuelto: access de 15 minutos y refresh de 7 días con rotación y revocación (ver `SECURITY.md`). Pendiente de revisar: el socket de notificaciones verifica el access token al conectar; tras 15 minutos una reconexión necesita el token renovado.

## Pendientes técnicos

- **Libro mayor y estado de cuenta: resueltos.** El saldo corrido y los totales se calculan en SQL (funciones de ventana) y recién después se pagina (`GET /accounting/ledger-entries` y `GET /transactions/customer/:id/statement`, con `page` y `limit`).
- **Listados que cargan todo y paginan en memoria** (los que más crecen con el volumen), en orden de prioridad:
  1. ~~`GET /transactions/sales` y `GET /transactions/sale-orders`~~: resueltos. Búsqueda, filtros por columna, orden y paginación se hacen en SQL (`ListTransactionsPageService`); un test compara 107 consultas contra lo que devolvía la versión en memoria. Siguen en memoria la exportación a Excel de notas de venta (sin paginación a propósito) y las páginas antiguas `/admin/sales/sales` y `/admin/sales/sale-notes`, que piden la lista sin `page` y solo ven las primeras 25: migrarlas a `/admin/transactions/*` o eliminarlas.
  2. ~~`pending-payments-summary`~~: resuelto para la pantalla de cuentas por cobrar (con `page` o `limit` devuelve una página, `total` y `totalPending`). Sin esos parámetros devuelve todo, porque el reporte de pagos pendientes necesita el conjunto completo; ese reporte sigue cargando todo (y envía `from`/`to`, que el servidor ignora).
  3. ~~`received-payments` y `credit-notes`~~: resueltos (paginados en SQL; los comprobantes de los pagos ahora se leen de `metadata.mediaIds`, antes `mediaCount` salía siempre en 0).
  4. ~~`salesperson-cash`~~: resuelto, el vendedor se filtra en la consulta. Sigue devolviendo todo el historial (sin pantalla que lo use hoy).
  5. Listas de rendiciones de caja y de liquidaciones de comisión (acotadas por periodo, menor riesgo).
- **Catálogos acotados, se dejan como están:** unidades, categorías, cuentas, empresas, planes de comisión, metas por periodo.
- **`any` restantes**: sobre todo en DTOs de respuesta, `metadata` JSON y componentes de DataGrid y formularios.
- **Hooks de React marcados por el lint** (`set-state-in-effect`, `exhaustive-deps`) en web-admin y web-seller.
- **Componentes grandes**: `useNotificationsSocket.ts` (440 líneas). Los componentes de UI grandes migraron a `@felipechandiadev/ui`.

## TODO y FIXME en el código

| Archivo | Línea | Nota |
|---|---|---|
| `backend/src/modules/transaction/presentation/sale-orders.controller.ts` | 379 | Comentario sobre la exportación "sin paginación": la exportación a Excel sigue devolviendo todo. |
