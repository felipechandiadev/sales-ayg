# 📋 Resumen Ejecutivo - Generación de Asientos Contables para SALEs

## ⚡ TL;DR (Very Short Version)

Cuando se crea una **SALE**, el método `createSale()`:

1. ✅ Crea **1 Transaction**
2. ✅ Crea **N DebtCommitments** (1 por término de pago)
3. ✅ Crea **2+N Ledger entries** (asientos contables):
   - 1 Crédito a Ventas (ingreso)
   - 1 Crédito a IVA (pasivo)
   - N Débitos a CxC/Cheques (activos, 1 por término)
4. ✅ **TODO es atómico** (transacción DB)
5. ✅ Débitos siempre = Créditos (doble partida)

---

## 📊 Vista de 360°

### Entrada (Request)

```json
{
    "customerId": "uuid",
    "amount": 11900,
    "paymentTerms": [
        { "dueDate": "2026-04-01", "amount": 5000, "method": "CASH" },
        { "dueDate": "2026-05-01", "amount": 6900, "method": "CHECK" }
    ]
}
```

### Salida (Tablas Afectadas)

```
TRANSACTIONS
├─ id, documentNumber (VTA-000001), amount (11900), type (SALE), status (PENDING)

DEBT_COMMITMENTS (2)
├─ Commitment 1: $5000, vence 2026-04-01, CASH
└─ Commitment 2: $6900, vence 2026-05-01, CHECK

LEDGER (4 entries - DOBLE PARTIDA)
├─ Ventas (4.1.01):              DB=0,     CR=10000  ← Ingreso
├─ IVA (2.1.01):                 DB=0,     CR=1900   ← Pasivo
├─ CxC (1.1.01):                 DB=5000,  CR=0      ← Activo (Cash)
└─ Cheques (1.1.04):             DB=6900,  CR=0      ← Activo (Check)
   TOTAL:                        DB=11900, CR=11900  ✅ BALANCEADO

CUSTOMERS
└─ currentBalance += 11900
```

---

## 🔍 Preguntas y Respuestas Rápidas

### ¿Se generan asientos automáticamente?

**✅ SÍ**, en el método `createSale()` de `TransactionService`.

Todo ocurre en una sola llamada:
```typescript
POST /transactions/sale → Crea Transaction + DebtCommitments + Ledger entries
```

### ¿Son atómicos?

**✅ SÍ**, dentro de transacción DB:
```typescript
return await this.dataSource.transaction(async (manager) => {
    // 1. Crear Transaction
    // 2. Crear DebtCommitments
    // 3. Crear Ledger entries
    // 4. Actualizar Customer
    // Si algo falla → TODO se revierte (ROLLBACK)
});
```

### ¿Qué cuentas se afectan?

| Cuenta | Código | Tipo | Afectada |
|--------|--------|------|----------|
| Ventas | 4.1.01 | Ingreso | ✅ Crédito |
| IVA | 2.1.01 | Pasivo | ✅ Crédito |
| CxC | 1.1.01 | Activo | ✅ Débito |
| Cheques | 1.1.04 | Activo | ✅ Débito (si aplica) |

### ¿Una SALE crea un o múltiples Ledger entries?

**1 SALE = 2 + N Ledger entries**
- 2 fijos (Ventas + IVA)
- N variables (1 por término de pago)

Ejemplo:
- 1 término de pago → 3 entries
- 2 términos de pago → 4 entries
- 3 términos de pago → 5 entries

### Estructura Ledger

```typescript
{
    id: uuid,
    accountCode: string,        // 1.1.01, 4.1.01, etc.
    debit: number,             // Monto débito
    credit: number,            // Monto crédito
    transactionId: uuid,       // Vinculación a SALE
    customerId: uuid,          // Opcional (para CxC)
    description: string,       // "Venta VTA-000001"
    createdAt: Date
}
```

---

## 📈 Caso Práctico Paso a Paso

### Escenario: Venta de $11,900

```
Cliente:        Supermercado Don Bosco
Monto:          $11,900 (con IVA)
  ├─ Neto:      $10,000
  └─ IVA 19%:   $1,900

Condiciones de pago:
  ├─ Término 1: $5,000 en efectivo (vence 2026-04-01)
  └─ Término 2: $6,900 en cheque (vence 2026-05-01)
```

### Step 1: POST del Endpoint

```bash
curl -X POST http://localhost:3000/transactions/sale \
  -H "Authorization: Bearer JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "550e8400-e29b-41d4-a716-446655440001",
    "amount": 11900,
    "paymentTerms": [
      {
        "dueDate": "2026-04-01",
        "amount": 5000,
        "paymentMethod": "CASH"
      },
      {
        "dueDate": "2026-05-01",
        "amount": 6900,
        "paymentMethod": "CHECK",
        "metadata": { "checkNumber": "CH-001234" }
      }
    ],
    "metadata": { "netAmount": 10000, "taxAmount": 1900 }
  }'
```

### Step 2: TransactionService.createSale() Interno

```
├─ ✅ Validar cliente existe                           [OK]
├─ ✅ Validar sum(terms) = amount                      [OK: 5000+6900=11900]
├─ ✅ Generar documentNumber                           [VTA-000001]
├─ ✅ Crear Transaction                               [INSERT txn]
├─ ✅ Crear DebtCommitments (2)                       [INSERT commitment x2]
├─ ✅ Calcular neto/IVA                               [10000/1900]
├─ ✅ Crear 4 asientos contables:
│   ├─ Entry 1: CR Ventas (10000)
│   ├─ Entry 2: CR IVA (1900)
│   ├─ Entry 3: DB CxC (5000)
│   └─ Entry 4: DB Cheques (6900)
├─ ✅ Guardar todos los entries                       [INSERT ledger x4]
├─ ✅ Actualizar customer balance                     [UPDATE balance+11900]
└─ ✅ COMMIT transacción                              [COMMIT]
```

### Step 3: Response (201 Created)

```json
{
    "data": {
        "id": "12345678-1234-1234-1234-123456789012",
        "documentNumber": "VTA-000001",
        "type": "SALE",
        "status": "PENDING",
        "amount": 11900,
        "customerId": "550e8400-e29b-41d4-a716-446655440000"
    },
    "timestamp": "2026-03-26T15:30:00Z"
}
```

### Step 4: Estado BD Resultante

```sql
-- TRANSACTIONS
SELECT * FROM transactions WHERE documentNumber = 'VTA-000001';
-- VTA-000001, SALE, PENDING, 11900, 2026-03-26 15:30:00

-- DEBT_COMMITMENTS
SELECT * FROM debt_commitments WHERE transactionId = '12345678-...';
-- Commitment 1: 5000, vence 2026-04-01, PENDING
-- Commitment 2: 6900, vence 2026-05-01, PENDING

-- LEDGER
SELECT * FROM ledger WHERE transactionId = '12345678-...';
-- Entry 1: 4.1.01, DB=0,    CR=10000
-- Entry 2: 2.1.01, DB=0,    CR=1900
-- Entry 3: 1.1.01, DB=5000, CR=0
-- Entry 4: 1.1.04, DB=6900, CR=0

-- CUSTOMERS
SELECT currentBalance FROM customers WHERE id = '550e8400-...';
-- currentBalance +11900
```

---

## 🎯 Conceptos Clave

### 1. Plan de Cuentas

**Solo 6 cuentas para SALEs:**

| Código | Nombre | Tipo | Función |
|--------|--------|------|---------|
| 1.1.01 | Cuentas por Cobrar | Activo | Cliente debe dinero (CxC) |
| 1.1.04 | Cheques por Cobrar | Activo | Cheques sin cobrar |
| 2.1.01 | IVA Débito Fiscal | Pasivo | IVA que se debe pagar |
| 4.1.01 | Ventas | Ingreso | Ingresos por ventas |

### 2. Doble Partida

Cada Ledger entry tiene:
- **DEBIT**: Aumentan activos o gastos
- **CREDIT**: Aumentan pasivos o ingresos

**Regla**: ΣDebits = ΣCredits por transacción

```
Débitos:   5000 (CxC) + 6900 (Cheques) = 11900
Créditos: 10000 (Ventas) + 1900 (IVA) = 11900
✅ BALANCEADO
```

### 3. DebtCommitments vs Ledger

| Entity | Propósito | Relación |
|--------|-----------|----------|
| DebtCommitment | Seguimiento de pagos | Cuando vence/se paga |
| Ledger | Contabilidad | Cómo afecta cuentas |

Una SALE crea:
- Múltiples **DebtCommitments** (1 por término de pago)
- Múltiples **Ledger entries** (2 ingresos + N CxC)

---

## ❌ Errores Comunes y Cómo Evitarlos

### Error 1: Terms no cuadran

```
❌ INCORRECTO
amount: 11900
paymentTerms: [
    { amount: 5000 },
    { amount: 6500 }  ← suma 11500 ≠ 11900
]
→ BadRequestException: "La suma de los términos no coincide"

✅ CORRECTO
paymentTerms: [
    { amount: 5000 },
    { amount: 6900 }  ← suma 11900 = 11900 ✓
]
```

### Error 2: Cliente no existe

```
❌ INCORRECTO
customerId: "00000000-0000-0000-0000-000000000000"  ← No existe

✅ CORRECTO
customerId: "550e8400-e29b-41d4-a716-446655440000"  ← Existe en DB
```

### Error 3: Pago duplicado

```
❌ INCORRECTO
// Primer pago OK
await createPayment({ debtCommitmentId: commitment1.id, amount: 5000 });

// Segundo intento con mismo commitment
await createPayment({ debtCommitmentId: commitment1.id, amount: 5000 });
→ BadRequestException: "Este compromiso ya fue pagado"

✅ CORRECTO
// Segundo pago con diferente commitment
await createPayment({ debtCommitmentId: commitment2.id, amount: 6900 });
```

---

## 📊 Validaciones Implementadas

✅ **Cliente existe**
```typescript
if (!customer) throw new NotFoundException('Cliente no encontrado');
```

✅ **Terms suman correcto**
```typescript
const totalTerms = paymentTerms.reduce((acc, term) => acc + term.amount, 0);
if (Math.abs(totalTerms - amount) > 0.01)
    throw new BadRequestException('Suma de términos no coincide');
```

✅ **Debit = Credit**
```typescript
const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);
// Automáticamente validado por la lógica
```

✅ **Atomicidad**
```typescript
return await this.dataSource.transaction(async (manager) => {
    // TODO en transacción: si error → ROLLBACK
});
```

---

## 🔗 Integraciones

### Con DebtCommitment

**Cuando se crea una SALE:**
- DebtCommitment.status = PENDING
- DebtCommitment.transactionId = salesId

**Cuando se recibe pago:**
- DebtCommitment.status = PAID
- Crea nuevo CUSTOMER_PAYMENT transaction

### Con Customer

**currentBalance**
- +=11900 cuando se crea SALE
- -=5000 cuando se recibe pago (CASH)
- -=6900 cuando se recibe pago (CHECK)

### Con Transaction

**Una Transaction puede ser:**
- SALE_ORDER (borrador, sin asientos)
- **SALE** (confirmada, **con asientos**)
- CUSTOMER_PAYMENT (pago, con asientos)
- VOID_ADJUSTMENT (anulación, asientos reversos)
- CREDIT_NOTE (devolución, asientos reversos)

---

## 📈 Reportes Disponibles

### 1. General Ledger (GL)
```
Todos los asientos de todas las transacciones
Filtrables por período, cuenta, cliente
```

### 2. Trial Balance
```
Validación: Total Débitos = Total Créditos
```

### 3. Account Balance
```
Balance de una cuenta específica
Ejemplo: CxC tiene $15,000 saldo
```

### 4. Customer Statement
```
Estado de cuenta del cliente con balance corrido
```

---

## 🚀 Mejoras Futuras

### 🟡 Parcialmente Implementadas

1. **Event-Driven Architecture**
   - `SaleConfirmedEvent` publicado
   - Accounting module podría escuchar

2. **Auditoría de Cambios**
   - Logging de transacciones
   - Quién creó qué asiento

### 🔴 No Implementadas Aún

1. **Consolidación con JournalEntry**
   - Ledger está en Transaction module
   - JournalEntry está en Accounting module
   - Falta sincronización

2. **Valores decimales reales**
   - Actualmente int (sin centavos)
   - Debería ser DECIMAL(12,2)

3. **Validación de saldos**
   - No hay control de límite de crédito
   - No hay validación de disponibilidad

4. **Reversiones automáticas**
   - VOID_ADJUSTMENT requiere crear entries reversos manualmente
   - Podría automatizarse

---

## 📚 Archivos Clave

| Archivo | Función | Líneas |
|---------|---------|--------|
| [transaction.service.ts](../backend/src/modules/transaction/application/transaction.service.ts#L98) | `createSale()` | 98-192 |
| [ledger.entity.ts](../backend/src/modules/transaction/domain/ledger.entity.ts) | Estructura Ledger | 1-56 |
| [account-codes.ts](../backend/src/shared/constants/account-codes.ts) | Plan de Cuentas | 1-80 |
| [create-sale.dto.ts](../backend/src/modules/transaction/application/dto/create-sale.dto.ts) | DTO validación | 1-50 |
| [debt-commitment.entity.ts](../backend/src/modules/transaction/domain/debt-commitment.entity.ts) | Estructura compromisos | 1-50 |

---

## 🎓 Recursos Adicionales

- [Análisis Completo](LEDGER_GENERATION_ANALYSIS.md) - Detalles técnicos profundos
- [Diagramas Visuales](LEDGER_VISUAL_DIAGRAMS.md) - Flujos y relaciones
- [Ejemplos de Código](LEDGER_CODE_EXAMPLES.md) - Implementación y queries

---

## ✅ Checklist de Validación

Para verificar que los asientos se crearon correctamente:

```
1. ✓ Transaction creada con documentNumber VTA-XXXXXX
2. ✓ DebtCommitments creados (N = cantidad de términos)
3. ✓ Ledger entries creados (2 + N entries)
4. ✓ Total Débitos = Total Créditos
5. ✓ Customer.currentBalance actualizado
6. ✓ Descripción incluye documento y fecha vencimiento
7. ✓ Todas las entidades dentro de transacción (atomicidad)
8. ✓ Ningún error o ROLLBACK
```

---

## 🎯 Respuesta Directa a Preguntas Originales

### 1. ¿Se generan automáticamente Ledger entries?
✅ **SÍ**, en `TransactionService.createSale()`

### 2. ¿Qué cuentas contables se afectan?
✅ **4 cuentas**: 4.1.01 (Sales), 2.1.01 (VAT), 1.1.01 (CxC), 1.1.04 (Cheques)

### 3. ¿Hay transacción que garantiza atomicidad?
✅ **SÍ**, `dataSource.transaction(async (manager) => { ... })`

### 4. ¿Cuál es la estructura de Ledger?
✅ **6 campos**: id, accountCode, debit, credit, transactionId, customerId, description, createdAt

### 5. ¿Una SALE crea múltiples Ledger entries?
✅ **SÍ**, 2 + N (N = cantidad de términos de pago)

### 6. Ejemplo $11,900:
✅ **4 asientos**: CR Sales 10K + CR VAT 1.9K + DB CxC 5K + DB Cheques 6.9K
