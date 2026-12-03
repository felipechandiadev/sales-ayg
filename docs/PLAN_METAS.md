# Plan: gestión de ventas basada en metas

Estado: propuesta. Nada de esto está implementado todavía.
El catálogo de incentivos (bonos, hitos, rachas, campañas) y su hoja de ruta están en [PLAN_INCENTIVOS.md](PLAN_INCENTIVOS.md).

## 1. Idea de producto

La app deja de ser "ventas + comisiones" y pasa a ser un sistema donde **la meta es el centro**:

1. El administrador define **qué se espera** de cada vendedor (meta) en un período.
2. El sistema mide **el avance** con las ventas y cobros reales, en tiempo real.
3. La **compensación** (comisión y bonos) es una consecuencia de la meta, no un sistema paralelo.
4. El vendedor ve **cuánto le falta y cuánto ganaría** si llega; el administrador ve **quién va en riesgo** y actúa a tiempo.

Un solo ciclo: **definir meta → medir avance → alertar → liquidar → cerrar y aprender**.

## 2. Qué hay hoy y qué falla

Hoy existen tres piezas poco conectadas: % plano por vendedor, plan escalonado opcional (solo aplica con meta y mes completo) y metas mensuales por vendedor (ventas, cobranza, clientes nuevos).

| Problema | Efecto |
|---|---|
| % plano y plan escalonado conviven con reglas de cuándo manda cada uno | Difícil de explicar; el vendedor cae al % plano sin aviso si falta la meta |
| Una sola base por vendedor (ventas o cobranza) | No se puede pagar por ventas y cobranza a la vez |
| Metas solo mensuales y solo por vendedor | Sin trimestre, sin metas de equipo, sin cambio de meta a mitad de mes |
| La meta de clientes nuevos no paga nada | Se mide pero no motiva |
| La comisión por venta se paga aunque no se cobre | Riesgo de pagar comisión por deuda incobrable |
| Alertas con `setInterval` dentro del proceso | Se duplican con más de una instancia del backend |

## 3. Modelo propuesto

### 3.1 Meta (`goal`)
- `owner`: vendedor o equipo.
- `period`: mes, trimestre o año (con inicio y fin).
- `metric`: ventas netas, cobranza o clientes nuevos.
- `target`: monto o cantidad.
- Se puede **revisar a mitad de período**; cada revisión queda versionada y el avance se mide contra la versión vigente.

### 3.2 Esquema de compensación (`compensation_scheme`)
Reemplaza a "% plano" y a "plan escalonado". Es una lista de **reglas** con vigencia (`desde`/`hasta`):

- `measures`: qué base usa (ventas netas, cobranza, …).
- `payout`: % plano (= un tramo), tramos marginales según cumplimiento, o monto fijo por unidad.
- `goal`: meta contra la que se mide el cumplimiento (opcional).
- `bonus`: monto fijo al llegar a un % de cumplimiento.

Un vendedor puede tener varias reglas a la vez (por ejemplo 1 % de ventas + 1 % de cobranza + bono por clientes nuevos). Cambiar un esquema crea **una versión nueva**; la liquidación guarda la versión usada, así no hace falta "congelar" planes aparte.

### 3.3 Devengo y morosidad
Decisión de negocio pendiente (ver §6): la comisión se gana **al vender**, **al cobrar**, o **al vender pero retenida hasta cobrar**. Con reversa automática si la venta se anula o la factura supera cierto plazo sin cobro.

### 3.4 Liquidación
Se mantiene el flujo borrador → aprobada → pagada, pero cada línea apunta a la regla y versión que la originó.

### 3.5 Esquemas soportados

Solo dos plantillas, ambas ya existentes:

| Plantilla | Cómo se expresa en una regla |
|---|---|
| Porcentaje fijo | `payout = plano` (un solo tramo) |
| Escalonado por meta | `payout = tramos` (ej. 80 %, 100 %, 120 %), `goal = meta del vendedor` |

**Decidido: no se comisiona por margen ni por categoría.** El producto no necesita costo y la venta no guarda categoría. Si se retoma, hay que agregar `cost` al producto y congelar categoría y costo en cada ítem de venta.

## 4. Experiencia por rol

**Vendedor**
- Pantalla "Mi meta": avance, días restantes, ritmo necesario por día, proyección de cierre.
- Simulador: "si vendo X más, cobro Y" (ya existe la lógica `simulate` en el calculador).
- Próximo hito y cuánto falta para el siguiente tramo.

**Administrador**
- Tablero de cumplimiento por vendedor y por equipo, con semáforo (en ritmo, atrasado, en riesgo).
- Alta masiva de metas: copiar del mes anterior, subir o bajar un % a todos.
- Cierre de mes guiado (ya existe la pantalla de liquidaciones).

## 5. Panel armable por el usuario (web-admin)

Objetivo: el administrador **arma su propio panel** eligiendo resúmenes de un catálogo; la configuración se guarda en el navegador (`localStorage`).

### 5.1 Catálogo de widgets
Cada widget es una pieza independiente con: `id`, título, descripción, categoría, tamaños permitidos, y una función que trae sus datos. Primer catálogo, usando datos que ya entrega el backend:

| Categoría | Widgets |
|---|---|
| Ventas | Ventas netas del mes · Comparación con el mes anterior · Ventas por vendedor |
| Metas | Cumplimiento global · Metas en riesgo · Ranking de vendedores · Hitos del mes |
| Comisiones | Comisiones del mes · Liquidaciones pendientes · Cierre del mes anterior |
| Cobranza | Pagos pendientes · Compromisos vencidos · Cobrado del mes |
| Clientes | Clientes nuevos · Clientes con mayor deuda |
| Sistema | Últimos movimientos de auditoría · Accesos recientes |

### 5.2 Diseño técnico
- Un **registro de widgets** (`widgetRegistry`) con la definición de cada uno; agregar un widget nuevo es agregar una entrada.
- **Estado del panel** en `localStorage` bajo una clave versionada por usuario (`panel:v1:<userId>`): lista ordenada de `{ widgetId, size, settings }`.
- **Modo edición**: botón "Personalizar" que abre el catálogo; agregar, quitar, reordenar (arrastrar o flechas) y cambiar tamaño. Botón "Restaurar panel por defecto".
- **Robustez**: si un `widgetId` guardado ya no existe o el JSON está corrupto, se ignora y se usa el panel por defecto. Se versiona el formato para migrar.
- **Datos**: cada widget carga lo suyo de forma independiente (un widget que falla no tumba el panel) y respeta el rol (un widget solo aparece si el usuario tiene permiso para sus datos).
- **Limitación a documentar**: al estar en `localStorage`, el panel es por navegador y dispositivo, no sigue al usuario. Si más adelante se quiere que viaje con la cuenta, el mismo formato se puede guardar en el backend.

## 6. Decisiones que necesito del negocio

1. **Devengo**: ¿la comisión se gana al vender, al cobrar o al vender retenida hasta cobrar?
2. ~~Alcance por producto, categoría o margen~~: decidido que no; la comisión es solo por vendedor.
3. **Metas de equipo**: ¿existen equipos o supervisores con meta propia?
4. **Períodos**: ¿solo mensual o también trimestral/anual?
5. **Morosidad**: ¿a cuántos días sin cobro se revierte una comisión?

## 7. Etapas

| # | Etapa | Resultado | Riesgo |
|---|---|---|---|
| 1 | **Panel armable** (§5) | El administrador arma su panel con el catálogo; no toca el backend | Bajo |
| 2 | Pantalla "Mi meta" del vendedor con ritmo y simulador | Vendedor ve avance y proyección | Bajo |
| 3 | Metas con período y dueño (trimestre, equipo) y versionado | Metas flexibles | Medio |
| 4 | Esquema de compensación con reglas, migrando cada vendedor a un esquema equivalente | Un solo concepto de comisión | Alto: debe dar los mismos montos; los tests actuales sirven de red |
| 5 | Devengo y reversa por morosidad | Según §6 | Alto: depende de la decisión de negocio |
| 6 | Alertas con job programado y bloqueo | Sin duplicados con varias instancias | Bajo |

Las etapas 1, 2 y 6 no dependen de ninguna decisión pendiente y se pueden hacer primero.
