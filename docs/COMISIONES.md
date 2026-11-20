# Comisiones, metas y liquidaciones

Cómo se calcula lo que gana cada vendedor, cómo se evalúa su desempeño y cómo se liquida y se paga.
La contabilidad de las liquidaciones está en [CONTABILIDAD.md](CONTABILIDAD.md); los permisos, en [SECURITY.md](SECURITY.md).

## Idea general

Todo parte de **un solo motor de cálculo** (`CommissionCalculatorService`, en `backend/src/modules/seller`). Lo usan la lista y
el detalle de vendedores, la app del vendedor, el reporte de analítica, las metas, el tablero, el simulador y las liquidaciones.
Por eso el administrador y el vendedor ven siempre la misma cifra.

```
documentos (ventas, cobros, notas de crédito)
        │
        ▼
 motor de comisiones ──► metas (avance)          ──► tablero y alertas
   regla por fecha       planes escalonados      ──► simulador
        │
        ▼
 liquidación mensual (borrador → aprobada → pagada) ──► libro mayor
```

## Reglas de cálculo

- **Base neta.** Siempre sin IVA: el neto declarado en la venta o, si no lo trae, el bruto dividido por 1,19.
- **Tipo de comisión del vendedor:**
  - `SALES` (ventas): suman las ventas confirmadas del mes y **restan** las notas de crédito emitidas en el mes.
  - `COLLECTION` (cobranza): suman los cobros del mes.
- Los documentos anulados no cuentan; una nota de crédito sobre una venta anulada tampoco.
- La comisión nunca es negativa. Si el mes cierra con más notas de crédito que ventas, la base se ve negativa y la comisión es 0.
- Los meses se cortan en **hora de Santiago**.
- **Porcentaje por fecha.** Cada documento se comisiona con el tipo y el porcentaje que regían en su fecha. Cambiar la comisión
  a mitad de mes no reescribe lo ya vendido o cobrado. Una nota de crédito usa la regla de la fecha en que se emite.

## Cambios de comisión (historial auditable)

Tabla `commission_changes`: cada cambio guarda tipo y porcentaje anteriores y nuevos, plan anterior y nuevo, **quién** lo hizo,
**por qué** y desde cuándo rige (desde que se guarda; nunca hacia atrás).

- El motivo es obligatorio.
- El **tipo** solo se puede cambiar una vez por mes calendario (lo exige el servidor, no solo la pantalla).
- El cambio se hace en una transacción con el vendedor bloqueado, así dos cambios simultáneos no saltan esa regla.
- Se avisa al vendedor.
- La columna antigua `sellers.commissionHistory` quedó obsoleta; la migración trasladó su contenido.

Endpoint: `PATCH /sellers/:id/commission-complete` con `commissionType`, `commissionPercentage`, `commissionPlanId` (opcionales) y `reason`.

## Metas

Una meta por vendedor, mes y métrica (`seller_goals`):

| Métrica | Qué mide |
|---|---|
| `SALES` | Ventas netas del mes (menos notas de crédito), en pesos |
| `COLLECTION` | Cobrado neto del mes, en pesos |
| `NEW_CUSTOMERS` | Clientes nuevos asignados al vendedor en el mes, en cantidad |

- Solo se pueden crear, cambiar o quitar metas del mes en curso o futuras: tocar un mes cerrado reescribiría su evaluación.
- El avance usa los mismos netos que la comisión.
- **Estado** de una meta en el mes en curso: `ACHIEVED` si ya llegó; `ON_TRACK` si el ritmo diario proyecta llegar;
  `AT_RISK` si proyecta al menos el 80%; `BEHIND` si no. En meses cerrados: `ACHIEVED` o `MISSED`. En meses futuros: `NOT_STARTED`.
- **Aviso al vendedor** al llegar al 50%, 80% y 100%, una sola vez por hito. Al crear o cambiar una meta no se avisan hitos ya cumplidos.

Endpoints: `GET /seller-goals?period=YYYY-MM`, `PUT /seller-goals`, `PUT /seller-goals/bulk`, `POST /seller-goals/copy`,
`DELETE /seller-goals/:id` (admin) y `GET /seller-goals/me` (vendedor).

## Planes escalonados

Un plan reemplaza el porcentaje plano: el % que se paga depende del cumplimiento de la meta del mes.

- Los tramos son **marginales**: cada tramo paga su % solo sobre la parte de la base que cae dentro de él. No hay saltos al cruzar un límite.
  Ejemplo con meta de 1.000 y tramos 0% → 1%, 80% → 2%, 100% → 3%: una base de 1.200 paga 800×1% + 200×2% + 200×3% = 18.
- Bono fijo opcional al llegar al 100% de la meta.
- El plan usa la meta de ventas o de cobranza según el tipo del vendedor.
- **Cuándo se aplica:** solo en meses completos que tengan meta definida. Sin meta, o en un rango parcial (por ejemplo, un reporte
  de 10 días), rige el porcentaje plano. El resultado indica si el plan se aplicó (`planApplied`).
- Con plan, la comisión se calcula sobre el total del mes y no por documento.
- Un plan asignado no se puede eliminar. Editarlo afecta de inmediato a quienes lo tienen.

Endpoints: `GET/POST /commission-plans`, `PUT/DELETE /commission-plans/:id`, `POST /commission-plans/preview` (simula sin guardar).

## Liquidación mensual

Módulo `commission-statement`. Una por vendedor y mes cerrado (`commission_statements`, con su detalle por documento en
`commission_statement_lines`). Número `COM-000001`.

| Estado | Qué significa | Qué se puede hacer |
|---|---|---|
| `DRAFT` | Generada, revisable | Regenerar, eliminar, aprobar |
| `APPROVED` | Aprobada y contabilizada; ya no cambia | Marcar como pagada |
| `PAID` | Pagada al vendedor | Nada |

- Solo se liquidan meses cerrados.
- Guarda una **foto** del mes: tipo, porcentaje, plan con sus tramos y la meta usada, base, comisión y detalle de cada documento.
- **Ajustes.** Si después de aprobar una liquidación se anula un documento de ese mes o se emite una nota de crédito, la diferencia
  entra como línea de ajuste en la liquidación siguiente. Se recalcula con los parámetros congelados (plan y meta de entonces), de
  modo que solo cambian los documentos. El total del mes nunca baja de 0: lo que no cabe se arrastra al mes siguiente.
- El vendedor ve solo las liquidaciones aprobadas o pagadas, y se le avisa al aprobar y al pagar.
- Exportación a Excel o PDF: `GET /commission-statements/:id/export?format=xlsx|pdf`.

Endpoints (admin): `GET /commission-statements?period=`, `POST /commission-statements/generate`, `POST /:id/approve`,
`POST /:id/pay`, `DELETE /:id`. Vendedor: `GET /commission-statements/me`, `GET /commission-statements/me/:id`.

### Contabilidad

| Momento | Débito | Crédito |
|---|---|---|
| Aprobar | 5.2.01 Comisiones de Ventas | 2.1.02 Comisiones por Pagar |
| Pagar | 2.1.02 Comisiones por Pagar | 1.1.03 Banco |

Los asientos van al libro mayor (`ledger`) sin transacción de venta (`transactionId` nulo) y ligados a la liquidación
(`commissionStatementId`). Las cuentas las crea la migración y los seeds.

## Tablero y simulador

`GET /commission-dashboard?period=YYYY-MM`: ventas netas con variación contra el mes anterior, ranking, comisión por vendedor,
costo de las comisiones como % de las ventas netas, avance y cierre estimado de cada meta y el estado del vendedor según su peor meta.

`POST /commission-dashboard/simulate`: calcula la comisión del mes con otro tipo, porcentaje o plan. No guarda nada. Usa el mismo
motor, así que la cifra simulada es la que se pagaría. La simulación rige sobre todo el mes, sin la línea de tiempo de cambios.

### Alertas de meta

Pasada la mitad del mes, una meta abierta con menos del 50% de avance avisa a los administradores. Una revisión cada 6 horas
(primera, un minuto después de arrancar) emite la alerta; cada meta avisa una sola vez, porque antes de emitir se comprueba que
no exista ya una notificación de esa meta. Se desactiva en pruebas y con `DISABLE_GOAL_ALERTS=true`. No usa planificador externo:
la revisión es idempotente, pero si corren varias instancias del backend, cada una revisa.

## Pantallas

| Dónde | Ruta |
|---|---|
| Admin: vendedores y cambio de comisión | `/admin/sellers` |
| Admin: desempeño, ranking y simulador | `/admin/sellers/performance` |
| Admin: metas | `/admin/sellers/goals` |
| Admin: planes escalonados | `/admin/sellers/plans` |
| Admin: liquidaciones | `/admin/sellers/statements` |
| Vendedor: inicio (metas del mes) y "Mis comisiones" | `/home`, `/liquidaciones` |

## Flujos por pasos

Donde hay varias decisiones en orden, o un paso que deja asientos contables o no se deshace, la pantalla guía con un stepper:

| Flujo | Pasos | Por qué |
|---|---|---|
| Cierre de mes (`/admin/sellers/statements`) | Generar → Revisar → Aprobar → Pagar | El orden importa y aprobar y pagar contabilizan. Se puede dejar a medias y retomar: lee el estado real. |
| Metas del mes (`/admin/sellers/goals`) | Punto de partida → Metas por vendedor → Revisar | Define las metas de todos los vendedores de una vez y muestra antes/después antes de guardar. |
| Editar comisión (ficha del vendedor) | Qué cambiar → Impacto → Confirmar | Muestra cuánto cambia la comisión del mes y el total antes de guardar. |
| Plan de comisión (`/admin/sellers/plans`) | Datos → Tramos → Simular | Separa nombre y bono de los tramos y simula antes de guardar. |
| Rendición de caja (app del vendedor) | Monto y notas → Confirmar y enviar | Es una declaración que el administrador revisa; el resumen evita enviarla por error. |

No llevan stepper, a propósito: crear un cliente (un solo campo obligatorio), cambiar una meta suelta y aprobar o pagar una liquidación
individual. La nueva venta y la cobranza de la app del vendedor ya eran flujos por pasos.

Endpoints que usa el cierre de mes: `POST /commission-statements/approve-all` y `POST /commission-statements/pay-all` (aprueban o pagan
todas las del mes; las que fallan quedan como estaban y se cuentan aparte).

## Datos de ejemplo

`npm run seed` y `npm run seed:minimal` crean un plan "Escalonado estándar" asignado a los tres primeros vendedores y metas del mes
en curso. No siembran liquidaciones: solo se generan para meses cerrados y a partir de ventas reales.

## Qué falta o es una decisión pendiente

- Un plan se aplica a meses completos con meta; no hay prorrateo para rangos parciales.
- Cambiar el plan de un vendedor a mitad de mes recalcula el mes completo con el plan nuevo (el porcentaje plano sí respeta las fechas).
- Una nota de crédito de un mes anterior resta en el mes en que se emite, no en el de la venta, mientras ese mes no esté liquidado.
- Morosidad y antigüedad de deuda: pendiente (no es parte de este módulo).
- Inventario y margen: fuera del alcance del proyecto.
