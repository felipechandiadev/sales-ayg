# Deuda técnica

Registro de lo que se sabe que falta, con cifras medidas en el momento de escribir este documento. Actualizar al cerrar cada punto; los ratchets de lint en CI bajan automáticamente cuando se corrige.

## Medidas actuales

| Área | Métrica | Valor | Dónde se controla |
|---|---|---|---|
| Backend | Warnings de ESLint (`any`, variables sin usar) | 272 | `.github/workflows/ci.yml`, `--max-warnings=272` |
| Backend | `any` en código | 176 | — |
| web-admin | Warnings de ESLint | 288 | `--max-warnings=288` |
| web-admin | `any` en código | 141 | — |
| web-seller | Warnings de ESLint | 72 | `--max-warnings=72` |
| web-seller | `any` en código | 32 | — |
| Seeds | Archivos con `console` (aceptable: scripts de terminal) | 6 | — |

Para bajar un ratchet: corregir warnings, medir con `npx eslint src --max-warnings=0` (o el número real) y actualizar el valor en CI.

## Pendientes funcionales (decisión de negocio)

- **Auditoría.** Módulo sin implementar. Requiere definir qué acciones se registran y quién consulta.
- **Balance de comprobación y estado de resultados.** Requiere confirmar el alcance de cuentas con quien lleva la contabilidad.
- **Índice único del folio de factura en la base.** Antes revisar y resolver folios duplicados existentes; la regla de aplicación (409) ya existe.
- **Asientos sin llamadores.** `create-sale-entries.service.ts` y `create-payment-entries.service.ts` no se usan; el libro mayor real lo escribe `accounting.listener`. Pendiente confirmar su eliminación. Sus números `VTA-${Date.now()}` no se ejecutan hoy.
- **Modo sin conexión** para vendedores, **portal de clientes**, **integración con el SII (DTE)**: proyectos aparte.
- **Refresh token.** La sesión dura 24 horas sin renovación.

## Pendientes técnicos

- **Paginación del libro mayor y del estado de cuenta.** El saldo corrido y los totales necesitan el conjunto completo; hay que resolverlos con una agregación SQL antes de paginar.
- **14 servicios con consultas `find` sin límite** (`backend/src/modules/**/*.service.ts`). Revisar cuáles pueden crecer sin control (catálogo de unidades, cuentas, movimientos de caja).
- **`any` restantes**: sobre todo en DTOs de respuesta, `metadata` JSON y componentes de DataGrid y formularios.
- **Hooks de React marcados por el lint** (`set-state-in-effect`, `exhaustive-deps`) en web-admin y web-seller.
- **Componentes grandes**: `TextField.tsx` (512 líneas), `useNotificationsSocket.ts` (440), `LocationPicker.tsx` (432), `UpdateBaseForm.tsx` (390).

## TODO y FIXME en el código

| Archivo | Línea | Nota |
|---|---|---|
| `web-admin/src/shared/components/ui/DataGrid/components/Toolbar.tsx` | 6, 32, 63, 67 | Crear `shared/hooks/useAlert`; hoy las alertas quedan comentadas. |
| `web-admin/src/shared/components/ui/FileUploader/MultimediaUploader.tsx` | 5, 36, 118, 132 | Mismo hook `useAlert` pendiente. |
| `web-admin/src/shared/components/ui/TopBar/TopBar.tsx` | 7, 133 | Crear `UserProfileDropdown` y descomentar el bloque. |
| `web-seller/src/app/(main)/cobranza/page.tsx` | 164 | Descarga de recibos de cobro sin implementar. |
| `web-seller/src/lib/auth/auth-options.ts` | 96 | Comentario "CRÍTICO" sobre guardar el token completo: revisar que se cumpla. |
| `backend/src/modules/transaction/presentation/sale-orders.controller.ts` | 379 | Comentario sobre la exportación "sin paginación": la exportación a Excel sigue devolviendo todo. |
