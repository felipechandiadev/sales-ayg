# Plan de incentivos: motivar, controlar y sacar el máximo a cada vendedor

Estado: propuesta. Nada de esto está implementado. Complementa [PLAN_METAS.md](PLAN_METAS.md) (modelo de metas y esquemas)
y se apoya en el sistema actual descrito en [COMISIONES.md](COMISIONES.md).

Decisión ya tomada: **no se comisiona por margen ni por categoría**. Todo lo de abajo usa datos que el sistema ya tiene
(ventas, cobros, notas de crédito, clientes nuevos, vencimientos de compromisos).

## 1. Estrategia

El incentivo es una herramienta de gestión, no solo un pago. Cada peso de incentivo debe empujar un comportamiento que el
administrador quiere. La estrategia tiene cuatro principios:

1. **Pagar por lo que importa.** Vender, pero también cobrar, abrir clientes y no generar devoluciones.
2. **Que el vendedor siempre vea el siguiente premio.** Un incentivo que no se ve a tiempo no cambia la conducta.
3. **Que el administrador controle el costo.** Todo incentivo tiene tope, vigencia y costo estimado antes de activarse.
4. **Que sea justo y explicable.** Cada peso de una liquidación se traza a una regla y a documentos concretos.

Ciclo de gestión: **fijar objetivos → ofrecer incentivos → medir en vivo → avisar → pagar → analizar y ajustar**.

## 2. Catálogo de incentivos

Cada incentivo es una **regla** con parámetros, vigencia y tope. El administrador arma el esquema de un vendedor
combinando reglas de este catálogo.

### 2.1 Comisiones (porcentaje)

| Regla | Qué paga | Ejemplo |
|---|---|---|
| **Porcentaje fijo** | Un % sobre ventas netas o cobranza | 2 % de las ventas netas |
| **Escalonado por meta** | % creciente por tramos de cumplimiento (marginal) | 1 % hasta 80 %, 2 % hasta 100 %, 3 % desde ahí |
| **Acelerador** | % extra solo sobre lo vendido por encima de la meta | +2 % sobre lo que pase del 100 % |
| **Doble base** | Un % por ventas más otro por cobranza a la vez | 1 % al vender + 1 % al cobrar |

*Las dos primeras ya existen; acelerador y doble base son extensiones del mismo motor.*

### 2.2 Bonos fijos (monto en pesos)

| Bono | Se gana cuando | Qué conducta empuja |
|---|---|---|
| **Bono por meta** | Cumple el 100 % de su meta del mes | Llegar a la meta |
| **Bono por hitos** | Cruza 50 %, 80 %, 100 %, 120 % (monto distinto por hito) | Avanzar parejo, no dejar todo para fin de mes |
| **Bono por clientes nuevos** | Cada cliente nuevo, o al llegar a N en el mes | Ampliar cartera |
| **Bono de reactivación** | Un cliente sin compras hace X meses vuelve a comprar | Recuperar clientes dormidos |
| **Bono de cobranza al día** | % de sus cobros llega dentro del plazo acordado | Cobrar a tiempo |
| **Bono de cartera sana** | Su mora supera cierto límite hacia abajo (ej. menos de 5 % vencido) | Vender a clientes que pagan |
| **Bono por ticket promedio** | Su venta promedio sube sobre su propio histórico | Vender más por pedido |
| **Bono sin devoluciones** | El mes cierra con notas de crédito bajo un umbral | Calidad de la venta |

### 2.3 Premios por competencia y constancia

| Premio | Cómo funciona |
|---|---|
| **Racha** | Cumplir la meta N meses seguidos da un bono creciente (2.º mes, 3.er mes…). Romper la racha reinicia el contador. |
| **Ranking** | Premio fijo a los N primeros del mes (por cumplimiento, no por monto, para que compitan también los de meta chica). |
| **Mejora personal** | Premio a quien más sube su propio resultado respecto del mes anterior. |
| **Meta de equipo** | Si el equipo completo llega a su meta, todos reciben un bono; refuerza cooperación. |

### 2.4 Campañas temporales (SPIFF)

Incentivos de corta duración que el administrador lanza para empujar algo puntual:
- "Esta semana, cada cliente nuevo paga $20.000 extra".
- "Del 15 al 30, ventas sobre $5.000.000 suman un bono de $50.000".
- "Cobro de facturas con más de 60 días: 3 % extra sobre lo recuperado".

Tienen fecha de inicio y fin, un presupuesto máximo y se pueden dirigir a todos o a vendedores específicos.

### 2.5 Reglas de protección (lo que mantiene sano el sistema)

| Protección | Para qué |
|---|---|
| **Tope por regla y por vendedor** | Ningún incentivo ni suma de incentivos supera un máximo mensual |
| **Piso o garantizado** | Un mínimo para vendedores nuevos durante sus primeros meses |
| **Reversa (clawback)** | Si una venta se anula o genera nota de crédito, se descuenta lo pagado por ella |
| **Retención hasta cobro** | La comisión de una venta se libera cuando se cobra, no antes |
| **Reversa por mora** | Si una factura supera X días sin cobro, se revierte la parte de comisión asociada |
| **Presupuesto de campaña** | Una campaña se detiene sola al agotar su presupuesto |
| **Tope de costo global** | Alerta si el costo total de incentivos supera un % de las ventas netas del mes |

## 3. Experiencia del vendedor (el motor de motivación)

Lo que el vendedor ve decide si el incentivo funciona.

- **"Mi meta"**: avance, días restantes, ritmo diario necesario y proyección de cierre.
- **"Mi próximo premio"**: el siguiente hito o bono alcanzable y cuánto falta ("$180.000 más y ganas $40.000").
- **"Cuánto llevo ganado"**: comisión y bonos acumulados del mes, desglosados por regla, en tiempo real.
- **Simulador**: "si vendo X más, ¿cuánto gano?" (la lógica ya existe en el calculador).
- **Niveles**: Bronce, Plata, Oro según cumplimiento sostenido; el nivel puede dar acceso a tramos mejores o a campañas.
- **Insignias**: logros visibles (primera meta, 3 meses seguidos, 10 clientes nuevos, cartera sana).
- **Retos semanales**: objetivos cortos y alcanzables que mantienen el ritmo a lo largo del mes.
- **Avisos oportunos**: al cruzar un hito, cuando falte poco para un premio, cuando una campaña esté por vencer.

## 4. Experiencia del administrador (controlar y gestionar)

- **Constructor de esquemas**: arma el incentivo de un vendedor eligiendo reglas del catálogo, con plantillas
  ("Vendedor nuevo", "Vendedor senior", "Cobrador").
- **Simulador de costo antes de activar**: muestra cuánto costaría el esquema si todos cumplen, si la mitad cumple, o con los
  datos del último trimestre. Así no se lanza un incentivo que no se puede pagar.
- **Tablero de cumplimiento**: semáforo por vendedor (en ritmo, atrasado, en riesgo) con proyección de cierre.
- **Alertas de gestión**: vendedor que lleva días sin vender, meta en riesgo a mitad de mes, cartera que se deteriora,
  cliente grande sin compras.
- **Costo de incentivos vs. ventas**: cuánto se paga en comisión y bonos por cada $100 vendidos, por vendedor y por mes.
- **Efectividad**: cuánto subió la métrica durante una campaña frente al periodo anterior, para repetir lo que funciona.
- **Panel armable** (ver [PLAN_METAS.md §5](PLAN_METAS.md)): cada administrador elige y ordena los resúmenes que quiere ver.
- **Cierre de mes guiado**: generar, revisar, aprobar y pagar liquidaciones con el desglose de cada incentivo.

## 5. Modelo técnico propuesto

Se extiende lo existente en lugar de reemplazarlo de golpe.

**Reglas de incentivo** (`incentive_rules`): tipo (`COMMISSION_FLAT`, `COMMISSION_TIERED`, `ACCELERATOR`, `BONUS_GOAL`,
`BONUS_MILESTONE`, `BONUS_PER_NEW_CUSTOMER`, `BONUS_REACTIVATION`, `BONUS_ON_TIME_COLLECTION`, `BONUS_STREAK`,
`BONUS_TEAM`, `RANKING_PRIZE`, `CAMPAIGN`…), parámetros en JSON validado por tipo, vigencia, tope, presupuesto opcional.

**Asignación** (`seller_incentives`): qué reglas tiene cada vendedor y desde cuándo. Cada cambio crea versión nueva.

**Devengos** (`incentive_earnings`): una fila por cada monto ganado, con la regla y versión que lo originó, los documentos
de respaldo, el periodo y el estado (devengado, retenido, liberado, revertido). Es la base para explicar cualquier peso.

**Liquidación**: la liquidación mensual (que ya existe) suma los devengos liberados del periodo. Hoy sus líneas son venta,
cobro, nota de crédito y ajuste; se agrega la línea de bono con referencia a la regla.

**Motor**: el calculador actual sigue siendo la fuente única. Se le agregan evaluadores por tipo de regla, todos probados
contra los mismos datos, para que vendedor y administrador vean siempre la misma cifra.

**Contabilidad**: las liquidaciones ya generan asientos; los bonos se contabilizan igual, en la misma cuenta de gasto.

**Ejecución programada**: los avisos de hitos y las campañas que vencen corren como tarea programada con bloqueo, para no
duplicarse con más de una instancia del backend.

## 6. Hoja de ruta por etapas

Cada etapa deja algo útil y visible, y se puede detener ahí.

| Etapa | Contenido | Valor |
|---|---|---|
| **1. Ver y motivar** | Pantalla "Mi meta" con ritmo y proyección, "Mi próximo premio", "Cuánto llevo ganado"; panel armable del administrador | El vendedor ve el premio; el administrador ve el cumplimiento. Sin tocar reglas de pago |
| **2. Bonos básicos** | Bono por meta, bonos por hitos y bono por clientes nuevos, con tope; devengos y línea de bono en la liquidación | Primeros incentivos monetarios nuevos |
| **3. Doble base y acelerador** | Comisión por ventas y cobranza a la vez; acelerador sobre el excedente de la meta | Más forma de recompensar el sobrecumplimiento |
| **4. Cobranza sana** | Retención hasta cobro, reversa por anulación y nota de crédito, bono de cobranza al día y de cartera sana | Que vender bien valga más que vender mucho |
| **5. Campañas** | Campañas temporales con presupuesto y destinatarios | El administrador empuja lo que necesita cuando lo necesita |
| **6. Competencia y constancia** | Rachas, ranking, mejora personal, meta de equipo, niveles e insignias | Compromiso a largo plazo |
| **7. Control de costo** | Simulador de costo antes de activar, costo vs. ventas, efectividad de campañas, alertas de gestión | Incentivar sin descontrolar el gasto |
| **8. Unificación** | Un solo esquema por reglas que reemplaza al % plano y al plan escalonado actuales | Un sistema simple de explicar |

La etapa 8 es la más riesgosa porque cambia cómo se calcula lo ya existente: debe dar los mismos montos que hoy, y los
tests actuales del calculador sirven de red. Por eso va al final y las demás se construyen sobre el modelo actual.

## 7. Cómo medir si funciona

- **Cumplimiento promedio de metas** y porcentaje de vendedores que cumplen.
- **Costo de incentivos sobre ventas netas** (objetivo: estable o a la baja mientras suben las ventas).
- **Clientes nuevos y reactivados por mes.**
- **Días promedio de cobro y porcentaje de cartera vencida.**
- **Notas de crédito sobre ventas** (calidad de la venta).
- **Rotación de vendedores.**
- Para cada campaña: variación de la métrica objetivo frente al periodo anterior.

## 8. Decisiones que necesito del negocio

1. **Devengo:** ¿la comisión se gana al vender, al cobrar, o al vender y se libera al cobrar?
2. **Presupuesto:** ¿hay un tope de costo de incentivos como % de las ventas netas?
3. **Prioridad de conductas:** ¿qué pesa más hoy: vender más, cobrar mejor o abrir clientes?
4. **Competencia:** ¿se quiere ranking público entre vendedores o prefieren no exponer comparaciones?
5. **Equipos:** ¿existen equipos o supervisores con meta propia?
6. **Vendedores nuevos:** ¿se les da piso garantizado y por cuántos meses?
7. **Mora:** ¿a cuántos días sin cobro se revierte la comisión?
8. **Periodos:** ¿solo mensual, o también trimestral y anual (para rachas y bonos largos)?

## 9. Riesgos y cómo se cubren

| Riesgo | Cobertura |
|---|---|
| Incentivos que cuestan más de lo que aportan | Simulador de costo, topes y tope global con alerta |
| Vendedores que "arman" ventas para cobrar el bono y luego las anulan | Reversa por anulación y nota de crédito; retención hasta cobro |
| Metas imposibles que desmotivan | Metas calibradas con el historial; simulador para ver qué tan alcanzable es |
| Competencia que daña el equipo | Premios por cumplimiento y por mejora personal, no solo por monto; meta de equipo |
| Esquemas complejos que nadie entiende | Plantillas, desglose por regla en cada liquidación, pantalla "cuánto llevo ganado" |
| Cambiar reglas a mitad de mes de forma injusta | Versionado: un cambio rige desde su fecha y nunca hacia atrás |
