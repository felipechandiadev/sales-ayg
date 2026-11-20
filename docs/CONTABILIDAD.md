# 📊 IMPLEMENTACIÓN DE CONTABILIDAD - SALES AYG

## 📋 Tabla de Contenidos

1. [Plan de Cuentas](#plan-de-cuentas)
2. [Estructura de Datos](#estructura-de-datos)
3. [Flujos de Transacciones](#flujos-de-transacciones)
4. [Tipos de Asientos](#tipos-de-asientos)
5. [Cálculos Contables](#cálculos-contables)
6. [Estado Implementado](#estado-implementado)
7. [Gaps y Mejoras Pendientes](#gaps-y-mejoras-pendientes)

---

## Plan de Cuentas

El sistema actual tiene **6 cuentas operacionales** definidas en:
📁 `backend/src/shared/constants/account-codes.ts`

### Cuentas Disponibles

#### **1. Activos Corrientes**

| Código | Nombre | Descripción | Uso |
|--------|--------|-------------|-----|
| **1.1.01** | Cuentas por Cobrar | Dinero adeudado por clientes (pagos en efectivo o transferencias) | DÉBITO al vender |
| **1.1.02** | Caja Vendedores | Dinero en poder de vendedores en terreno | DÉBITO al recibir pago en efectivo |
| **1.1.03** | Banco | Depósitos en cuentas bancarias | DÉBITO al recibir pago en transferencia/cheque |
| **1.1.04** | Cheques por Cobrar | Cheques a fecha no cobrados | DÉBITO al vender con pago cheque |

#### **2. Pasivos Corrientes**

| Código | Nombre | Descripción | Uso |
|--------|--------|-------------|-----|
| **2.1.01** | IVA Débito Fiscal (19%) | Impuesto sobre el valor agregado por pagar al SII | CRÉDITO al vender (IVA incluido) |
| **2.1.02** | Comisiones por Pagar | Comisiones aprobadas a vendedores pendientes de pago | CRÉDITO al aprobar una liquidación; DÉBITO al pagarla |

#### **2b. Gastos**

| Código | Nombre | Descripción | Uso |
|--------|--------|-------------|-----|
| **5.2.01** | Comisiones de Ventas | Gasto por comisiones de vendedores | DÉBITO al aprobar una liquidación |

Los asientos de liquidaciones de comisión no nacen de una transacción de venta: van sin `transactionId` y con `commissionStatementId`. Ver [COMISIONES.md](COMISIONES.md).

#### **3. Ingresos**

| Código | Nombre | Descripción | Uso |
|--------|--------|-------------|-----|
| **4.1.01** | Ventas | Ingresos por venta de productos | CRÉDITO al vender (neto de IVA) |

### Total de Cuentas
- ✅ **Implementadas:** 6 cuentas
- ❌ **Faltantes:** ~40 cuentas estándar (costos, gastos, patrimonio, etc.)

---

## Estructura de Datos

### 📌 Tabla: `transactions`

Almacena todas las transacciones del sistema.

```sql
CREATE TABLE transactions (
    id UUID PRIMARY KEY,
    documentNumber VARCHAR(50) UNIQUE,      -- Ej: VTA-000001, COB-000001, NV-000001
    type VARCHAR(50),                        -- SALE_ORDER, SALE, CUSTOMER_PAYMENT, CREDIT_NOTE, VOID_ADJUSTMENT
    status VARCHAR(50),                      -- OPEN, PENDING, PAID, VOIDED
    customerId UUID FOREIGN KEY,
    userId UUID FOREIGN KEY,
    amount DECIMAL(15,2),                    -- Monto total (incluido IVA)
    paymentMethod VARCHAR(50),               -- CASH, TRANSFER, CHECK, LETTER_OF_EXCHANGE
    metadata JSON,                           -- Items, netAmount, taxAmount, etc.
    relatedTransactionId UUID FOREIGN KEY,   -- Para anulaciones y notas de crédito
    isVoided BOOLEAN DEFAULT FALSE,
    createdAt TIMESTAMP
);
```

**Campos Importantes:**
- `documentNumber`: Número único, formato `PREFIX-NNNNNN` (ej: VTA-000001)
- `type`: Tipo de transacción que determina qué asientos crear
- `status`: Estado de la transacción (OPEN para borradores, PENDING para ventas pendientes)
- `metadata`: JSON con datos adicionales (items de la venta, montos desglosados, notas)

---

### 📌 Tabla: `ledger`

Registro del Libro Mayor (General Ledger). Contiene todos los asientos contables.

```sql
CREATE TABLE ledger (
    id UUID PRIMARY KEY,
    accountCode VARCHAR(20),                 -- Código de cuenta: 1.1.01, 2.1.01, etc.
    debit DECIMAL(15,2),                     -- Monto débito (aumenta activos e ingresos)
    credit DECIMAL(15,2),                    -- Monto crédito (aumenta pasivos)
    description TEXT,                        -- Descripción del asiento
    transactionId UUID FOREIGN KEY,          -- FK a transactions
    customerId UUID NULLABLE,                -- Para auxiliares de clientes
    createdAt TIMESTAMP
);

-- Índices para optimizar búsquedas
CREATE INDEX idx_ledger_account ON ledger(accountCode);
CREATE INDEX idx_ledger_transaction ON ledger(transactionId);
CREATE INDEX idx_ledger_customer ON ledger(customerId);
```

**Regla de Doble Partida:**
- Cada asiento debe cumplir: `SUM(debit) = SUM(credit)`
- Débitos aumentan activos (1.x.xx) y gastos (5.x.xx, 6.x.xx)
- Créditos aumentan pasivos (2.x.xx), patrimonio (3.x.xx) e ingresos (4.x.xx)

---

### 📌 Tabla: `debt_commitments`

Registro de compromisos de pago (deuda pendiente).

```sql
CREATE TABLE debt_commitments (
    id UUID PRIMARY KEY,
    transactionId UUID FOREIGN KEY,          -- FK a transactions
    dueDate DATE,                            -- Fecha de vencimiento
    amount DECIMAL(15,2),                    -- Monto comprometido
    status VARCHAR(50),                      -- PENDING, PAID, VOIDED
    paymentMethod VARCHAR(50),               -- CASH, TRANSFER, CHECK, LETTER_OF_EXCHANGE
    referenceNumber VARCHAR(100),            -- Número de cheque, etc.
    paymentTransactionId UUID NULLABLE,      -- FK a transactions (pago)
    createdAt TIMESTAMP,
    updatedAt TIMESTAMP
);
```

---

## Flujos de Transacciones

### 🔄 Flujo 1: Crear Nota de Venta (SALE_ORDER)

**Endpoint:** `POST /transactions/sale-order`

**Propósito:** Crear un borrador de venta sin afectar contabilidad ni deuda.

**Request:**
```json
{
    "customerId": "uuid-customer-001",
    "userId": "uuid-seller-001",
    "amount": 11900,
    "paymentMethod": "CHECK",
    "metadata": {
        "items": [
            {
                "productId": "uuid-product-001",
                "productName": "Arroz Premium",
                "quantity": 10,
                "unitPrice": 1000,
                "total": 10000
            }
        ],
        "netAmount": 10000,
        "taxAmount": 1900
    }
}
```

**Flujo en Backend:**
```
1. Validar cliente existe
2. Generar documentNumber = "NV-000001"
3. Crear Transaction en BD
   - type: SALE_ORDER
   - status: OPEN
   ❌ NO crear asientos contables
   ❌ NO crear compromisos de deuda
4. Retornar Transaction creada
```

**Base de Datos Resultante:**
```
Tabla: transactions
├─ id: uuid-txn-001
├─ documentNumber: NV-000001
├─ type: SALE_ORDER
├─ status: OPEN
├─ customerId: uuid-customer-001
├─ amount: 11900
└─ (ledgerEntries vacío)

Tabla: ledger
(vacío - sin asientos)

Tabla: debt_commitments
(vacío - sin compromisos)
```

**Características:**
- ✅ Editable (no hay restricciones en BD)
- ✅ No afecta estado de cuenta del cliente
- ✅ No requiere sincronización
- ✅ Ideal para draft en terreno

---

### 🔄 Flujo 2: Crear Venta Confirmada (SALE)

**Endpoint:** `POST /transactions/sale`

**Propósito:** Confirmar una venta y registrar asientos contables + deuda.

**Request:**
```json
{
    "customerId": "uuid-customer-001",
    "userId": "uuid-seller-001",
    "amount": 11900,
    "paymentTerms": [
        {
            "dueDate": "2026-04-24",
            "amount": 11900,
            "paymentMethod": "CHECK",
            "metadata": {
                "checkNumber": "CHQ-12345"
            }
        }
    ],
    "metadata": {
        "items": [...],
        "netAmount": 10000,
        "taxAmount": 1900
    }
}
```

**Validaciones:**
```
✓ Cliente existe
✓ SUM(paymentTerms.amount) = amount total (11900)
✓ Todas las fechas de vencimiento son futuras
```

**Flujo en Backend:**

#### Paso 1: Crear Transacción
```typescript
transaction = {
    documentNumber: "VTA-000001",   // Generado automático
    type: SALE,
    status: PENDING,
    customerId: uuid-customer-001,
    userId: uuid-seller-001,
    amount: 11900
}
```

#### Paso 2: Crear Compromisos de Deuda
```typescript
// Para cada término de pago
debtCommitment = {
    transactionId: uuid-txn-002,
    dueDate: 2026-04-24,
    amount: 11900,
    status: PENDING,                 // Se marcará PAID cuando se registre pago
    paymentMethod: CHECK,
    referenceNumber: "CHQ-12345"
}
```

#### Paso 3: Crear Asientos Contables (Doble Partida)

Se crean **3 asientos automáticamente:**

**Asiento 1: DÉBITO a Cheques por Cobrar**
```javascript
ledger1 = {
    accountCode: "1.1.04",           // CHECKS_RECEIVABLE
    debit: 11900,
    credit: 0,
    description: "Cta. Cte. VTA-000001 - Vence 2026-04-24",
    transactionId: uuid-txn-002,
    customerId: uuid-customer-001
}
```

**Asiento 2: CRÉDITO a Ventas (Neto)**
```javascript
ledger2 = {
    accountCode: "4.1.01",           // SALES
    debit: 0,
    credit: 10000,                   // Neto = 11900 / 1.19
    description: "Venta VTA-000001",
    transactionId: uuid-txn-002
}
```

**Asiento 3: CRÉDITO a IVA Débito Fiscal**
```javascript
ledger3 = {
    accountCode: "2.1.01",           // VAT_PAYABLE
    debit: 0,
    credit: 1900,                    // IVA = 11900 - 10000
    description: "IVA Venta VTA-000001",
    transactionId: uuid-txn-002
}
```

**Verificación de Doble Partida:**
```
Total Débitos:  1.1.04 = 11900
Total Créditos: 4.1.01 = 10000 + 2.1.01 = 1900 = 11900 ✅
Débitos = Créditos ✅
```

#### Paso 4: Actualizar Saldo del Cliente
```typescript
customer.currentBalance += 11900  // Ahora el cliente tiene 11900 de deuda
```

**Base de Datos Resultante:**
```
Tabla: transactions
├─ id: uuid-txn-002
├─ documentNumber: VTA-000001
├─ type: SALE
├─ status: PENDING
├─ customerId: uuid-customer-001
├─ amount: 11900
└─ (3 ledgerEntries)

Tabla: ledger
├─ L1: accountCode=1.1.04, debit=11900, credit=0
├─ L2: accountCode=4.1.01, debit=0, credit=10000
└─ L3: accountCode=2.1.01, debit=0, credit=1900

Tabla: debt_commitments
└─ DC1: dueDate=2026-04-24, amount=11900, status=PENDING

Tabla: customers
└─ currentBalance: 11900
```

---

### 🔄 Flujo 3: Registrar Pago de Cliente (CUSTOMER_PAYMENT)

**Endpoint:** `POST /transactions/payment`

**Propósito:** Registrar un pago y reducir la deuda del cliente.

**Request:**
```json
{
    "debtCommitmentId": "uuid-dc-001",
    "customerId": "uuid-customer-001",
    "userId": "uuid-admin-001",
    "amount": 11900,
    "paymentMethod": "TRANSFER"
}
```

**Flujo en Backend:**

#### Paso 1: Buscar Compromiso de Deuda
```typescript
debtCommitment = await find(debtCommitmentId)
if (debtCommitment.status !== PENDING) {
    throw new Error("Deuda ya pagada o anulada")
}
```

#### Paso 2: Crear Transacción de Pago
```typescript
paymentTransaction = {
    documentNumber: "COB-000001",    // Generado automático (COB=Cobranza)
    type: CUSTOMER_PAYMENT,
    status: PAID,
    customerId: uuid-customer-001,
    amount: 11900,
    paymentMethod: TRANSFER,
    relatedTransactionId: uuid-txn-002  // FK a la venta original
}
```

#### Paso 3: Crear Asientos Contables (Reversal)

Se crean **2 asientos de reversal:**

**Asiento 1: DÉBITO a Banco**
```javascript
ledger4 = {
    accountCode: "1.1.03",           // BANK (porque paymentMethod = TRANSFER)
    debit: 11900,
    credit: 0,
    description: "Pago COB-000001 - Venta VTA-000001",
    transactionId: uuid-payment-001
}
```

**Asiento 2: CRÉDITO a Cheques por Cobrar (Reversal)**
```javascript
ledger5 = {
    accountCode: "1.1.04",           // CHECKS_RECEIVABLE (reversal)
    debit: 0,
    credit: 11900,
    description: "Reversal - Pago COB-000001",
    transactionId: uuid-payment-001
}
```

**Verificación:**
```
Débitos:  1.1.03 = 11900
Créditos: 1.1.04 = 11900 ✅
```

#### Paso 4: Actualizar Compromiso de Deuda
```typescript
debtCommitment.status = PAID
debtCommitment.paymentTransactionId = uuid-payment-001
```

#### Paso 5: Actualizar Saldo del Cliente
```typescript
customer.currentBalance -= 11900  // Vuelve a 0
```

---

### 🔄 Flujo 4: Anular Venta (VOID_ADJUSTMENT)

**Endpoint:** `POST /transactions/void`

**Propósito:** Revertir una venta y sus asientos contables.

**Request:**
```json
{
    "transactionId": "uuid-txn-002",
    "userId": "uuid-admin-001",
    "reason": "Cliente canceló pedido"
}
```

**Flujo:**

#### Paso 1: Buscar Venta Original
```typescript
originalTransaction = await find(transactionId)  // VTA-000001
originalLedgers = await find(transactionId)      // Los 3 asientos anteriores
```

#### Paso 2: Crear Transacción de Anulación
```typescript
voidTransaction = {
    documentNumber: "ANU-000001",
    type: VOID_ADJUSTMENT,
    relatedTransactionId: uuid-txn-002,  // FK a venta original
    reason: "Cliente canceló pedido"
}
```

#### Paso 3: Crear Asientos Inversos (Reversión)

Para cada asiento original, crear uno inverso (invertir débito/crédito):

**Original Asiento 1 → Asiento Inverso 1**
```
Original:  Debit 1.1.04 = 11900
Inverso:   Credit 1.1.04 = 11900
```

**Original Asiento 2 → Asiento Inverso 2**
```
Original:  Credit 4.1.01 = 10000
Inverso:   Debit 4.1.01 = 10000
```

**Original Asiento 3 → Asiento Inverso 3**
```
Original:  Credit 2.1.01 = 1900
Inverso:   Debit 2.1.01 = 1900
```

#### Paso 4: Cambiar Estado
```typescript
originalTransaction.isVoided = true
debtCommitments.forEach(dc => dc.status = VOIDED)
```

#### Paso 5: Revertir Saldo del Cliente
```typescript
customer.currentBalance -= 11900  // Vuelve a 0
```

**Efecto Neto:**
```
Débitos totales:  11900 + 10000 + 1900 = 23800
Créditos totales: 11900 + 10000 + 1900 = 23800
Diferencia neta:  0 (la venta se cancela completamente)
```

---

### 🔄 Flujo 5: Crear Nota de Crédito (CREDIT_NOTE)

**Endpoint:** `POST /transactions/credit-note`

**Propósito:** Ajustar una venta previa (devolución, descuento).

**Ejemplo:** Cliente devuelve 5 unidades de un pedido de 10.

**Request:**
```json
{
    "relatedTransactionId": "uuid-txn-002",  // VTA-000001
    "customerId": "uuid-customer-001",
    "amount": 5950,                          // 50% de 11900
    "reason": "Devolución de 5 unidades",
    "userId": "uuid-admin-001"
}
```

**Flujo:**

#### Paso 1: Crear Transacción de Nota de Crédito
```typescript
creditNoteTransaction = {
    documentNumber: "NCC-000001",
    type: CREDIT_NOTE,
    relatedTransactionId: uuid-txn-002,
    amount: 5950,                            // Monto negativo (reduce deuda)
    reason: "Devolución de 5 unidades"
}
```

#### Paso 2: Crear Asientos Inversos (50% de lo original)

**Asiento 1: Reversal de Cta. por Cobrar**
```javascript
{ accountCode: "1.1.04", debit: 0, credit: 5950 }
```

**Asiento 2: Reversal de Ventas**
```javascript
{ accountCode: "4.1.01", debit: 5000, credit: 0 }  // 50% de 10000
```

**Asiento 3: Reversal de IVA**
```javascript
{ accountCode: "2.1.01", debit: 950, credit: 0 }   // 50% de 1900
```

#### Paso 3: Actualizar Deuda
```typescript
customer.currentBalance -= 5950  // De 11900 a 5950
debtCommitments.amount -= 5950
```

---

## Tipos de Asientos

### Matriz de Asientos por Tipo de Transacción

| Transacción | Cuenta Débito | Monto | Cuenta Crédito | Monto | Neto |
|---|---|---|---|---|---|
| **SALE** (Venta) | 1.1.01 / 1.1.04 | cantidad | 4.1.01 | neto | 4.1.01 |
| | Cta. Cte / Cheques | cantidad | Ventas | neto | |
| | | | 2.1.01 | IVA | |
| **CUSTOMER_PAYMENT** (Pago) | 1.1.02 / 1.1.03 | cantidad | 1.1.01 / 1.1.04 | cantidad | 0 |
| | Caja / Banco | cantidad | Cta. Cte / Cheques | cantidad | |
| **CREDIT_NOTE** (Devolución) | 4.1.01 | -neto | 1.1.01 / 1.1.04 | -cantidad | -cantidad |
| | Ventas | -neto | Cta. Cte / Cheques | -cantidad | |
| | 2.1.01 | -IVA | | | |
| | IVA | -IVA | | | |
| **VOID_ADJUSTMENT** (Anula) | (inversos) | (inversos) | (inversos) | (inversos) | 0 |

---

## Cálculos Contables

### 📐 Cálculo de Neto e IVA

Cuando se recibe una venta con `amount = 11900` (total incluido IVA de 19%):

```javascript
// IVA está incluido, necesitamos desglosar
VAT_RATE = 0.19

// Fórmula: total = neto * (1 + VAT_RATE)
// 11900 = neto * 1.19
neto = 11900 / 1.19 = 10000

// IVA = total - neto
iva = 11900 - 10000 = 1900

// Verificación
total = neto + iva = 10000 + 1900 = 11900 ✅
```

### 📐 Selección de Cuenta Débito

Según el método de pago:

```typescript
if (paymentMethod === "CHECK") {
    accountCode = "1.1.04"           // Cheques por Cobrar
} else if (paymentMethod === "TRANSFER") {
    accountCode = "1.1.01"           // Cuentas por Cobrar
} else if (paymentMethod === "CASH") {
    accountCode = "1.1.02"           // Caja Vendedores
} else {
    accountCode = "1.1.01"           // Default: Cta. por Cobrar
}
```

### 📐 Desglose Automático de Pago

Si hay múltiples términos de pago (plazos):

```
Venta total: 11900

Término 1: 5950 vence 2026-04-01
Término 2: 5950 vence 2026-05-01

Cada término genera su propio asiento débito:
  L1: 1.1.04 debit=5950 (Cheque del 01/04)
  L2: 1.1.04 debit=5950 (Cheque del 01/05)

Ambos cierran contra: 4.1.01 credit=10000 + 2.1.01 credit=1900
```

---

## Estado Implementado

### ✅ Qué FUNCIONA

| Característica | Descripción | Archivo |
|---|---|---|
| **Generación de asientos** | Se crean automáticamente al confirmar venta | `TransactionService.createSale()` |
| **Doble Partida** | Débitos = Créditos garantizado | Validado en lógica |
| **Cálculo IVA** | Desglosa automáticamente 19% | `VAT_RATE = 0.19` |
| **Compromisos de pago** | Registra fechas y métodos | `DebtCommitment` entity |
| **Reversión de pagos** | Crea asientos inversos | `TransactionService.createPayment()` |
| **Anulaciones** | Revierte totalmente una venta | `TransactionService.voidTransaction()` |
| **Notas de crédito** | Ajusta parcialmente una venta | `TransactionService.createCreditNote()` |
| **Saldo del cliente** | Suma automáticamente deuda | `customer.currentBalance` |

---

### ⚠️ Qué ESTÁ INCOMPLETO

#### Backend

| Gap | Impacto | Prioridad |
|---|---|---|
| ❌ **Módulo `accounting` vacío** | No hay servicio centralizado de contabilidad | 🔴 CRÍTICA |
| ❌ **Endpoints GL faltantes** | No se pueden consultar asientos | 🔴 CRÍTICA |
| ❌ **Sin reportes contables** | No hay Balance, Income Statement, etc. | 🟠 IMPORTANTE |
| ❌ **Plan de cuentas incompleto** | Solo 6 cuentas (faltan ~40) | 🟠 IMPORTANTE |
| ❌ **Sin cierre de período** | No se pueden cerrar ejercicios fiscales | 🟡 MEDIO |
| ❌ **Sin auditoría de GL** | No hay trazabilidad de cambios | 🟡 MEDIO |

#### Frontend

| Gap | Impacto | Prioridad |
|---|---|---|
| ❌ **Servicios llaman endpoints fantasma** | Las vistas de contabilidad no funcionan | 🔴 CRÍTICA |
| ❌ **Tipos TypeScript incompletos** | Faltan campos para mostrar en UI | 🟠 IMPORTANTE |
| ❌ **Sin visualización de GL** | Admin no puede ver asientos | 🟠 IMPORTANTE |
| ❌ **Sin reportes en UI** | No hay Balance Sheet, Income Statement | 🟠 IMPORTANTE |
| ❌ **Mobile sin info contable** | Vendedor no ve su estado de cuenta | 🟡 MEDIO |

---

### 🔧 Endpoints Que Existen

```bash
# Transacciones
POST   /transactions/sale-order      # Crear nota de venta (borrador)
POST   /transactions/sale            # Crear venta confirmada
POST   /transactions/payment         # Registrar pago
POST   /transactions/void            # Anular venta
POST   /transactions/credit-note     # Nota de crédito
GET    /transactions                 # Listar todas
GET    /transactions/:id             # Detalle con asientos
GET    /transactions/:id/ledger      # Asientos de una transacción
GET    /transactions/customer/:customerId/statement   # Estado de cuenta
GET    /transactions/customer/:customerId/pending-debts # Deudas pendientes
```

### ❌ Endpoints Que Faltan

```bash
# Libro Mayor
GET    /ledger                       # Todos los asientos ❌
GET    /ledger/by-account/:code      # Asientos de una cuenta ❌
GET    /ledger/by-customer/:customerId # Auxiliar de cliente ❌
GET    /ledger/trial-balance         # Balance de comprobación ❌

# Reportes
GET    /reports/balance-sheet        # Estado de Situación ❌
GET    /reports/income-statement     # Estado de Resultados ❌
GET    /reports/aging-report         # Antigüedad de deudas ❌
GET    /reports/sales-by-period      # Ventas por período ❌
```

---

## Gaps y Mejoras Pendientes

### 🔴 CRÍTICA - Implementar INMEDIATAMENTE

#### 1. Crear Endpoints de Consulta GL

**Ubicación:** `/backend/src/modules/transaction/presentation/transaction.controller.ts`

```typescript
// Obtener todos los asientos
@Get('ledger')
async getGeneralLedger(@Query() filters: LedgerQueryDto) {
    return this.transactionService.getLedger(filters);
}

// Obtener asientos por cuenta
@Get('ledger/by-account/:accountCode')
async getLedgerByAccount(@Param('accountCode') code: string) {
    return this.transactionService.getLedgerByAccount(code);
}

// Balance de comprobación
@Get('ledger/trial-balance')
async getTrialBalance(@Query('periodStart') start: Date, @Query('periodEnd') end: Date) {
    return this.transactionService.getTrialBalance(start, end);
}
```

#### 2. Completar Módulo Accounting

**Crear estructura:**
```
backend/src/modules/accounting/
├── domain/
│   ├── chart-of-accounts.entity.ts
│   └── financial-period.entity.ts
├── application/
│   ├── accounting.service.ts
│   └── dto/
│       ├── ledger-query.dto.ts
│       └── trial-balance.dto.ts
├── infrastructure/
│   └── accounting.repository.ts
├── presentation/
│   └── accounting.controller.ts
└── accounting.module.ts
```

#### 3. Reparar Frontend - Endpoints Correctos

**Archivo:** `/web-admin/src/features/accounting/services/accounting.service.ts`

```typescript
// ACTUAL (❌ INCORRECTO)
async getGeneralLedger(): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/ledger');  // ❌ NO EXISTE
}

// CORRECTO (✅)
async getGeneralLedger(): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/ledger');  // ✅ SERÁ CREADO
}
```

---

### 🟠 IMPORTANTE - Próximas 2 Semanas

#### 1. Expandir Plan de Cuentas

**Agregar a:** `/backend/src/shared/constants/account-codes.ts`

```typescript
export const AccountCodes = {
    // ACTIVOS CORRIENTES
    ACCOUNTS_RECEIVABLE: '1.1.01',
    SALESPERSON_CASH: '1.1.02',
    BANK: '1.1.03',
    CHECKS_RECEIVABLE: '1.1.04',

    // ACTIVOS NO CORRIENTES
    FIXED_ASSETS: '1.2.01',
    ACCUMULATED_DEPRECIATION: '1.2.02',
    INTANGIBLE_ASSETS: '1.2.03',

    // PASIVOS CORRIENTES
    VAT_PAYABLE: '2.1.01',
    ACCOUNTS_PAYABLE: '2.1.02',
    SALARIES_PAYABLE: '2.1.03',
    COMMISSIONS_PAYABLE: '2.1.04',
    TAXES_PAYABLE: '2.1.05',

    // PASIVOS NO CORRIENTES
    LONG_TERM_DEBT: '2.2.01',

    // PATRIMONIO
    CAPITAL: '3.1.01',
    RETAINED_EARNINGS: '3.1.02',

    // INGRESOS
    SALES: '4.1.01',
    SALES_RETURNS: '4.1.02',
    SALES_DISCOUNTS: '4.1.03',

    // COSTOS
    COST_OF_SALES: '5.1.01',

    // GASTOS OPERATIVOS
    SALARIES_EXPENSE: '6.1.01',
    COMMISSIONS_EXPENSE: '6.1.02',
    RENT_EXPENSE: '6.1.03',
    UTILITIES_EXPENSE: '6.1.04',
    DEPRECIATION_EXPENSE: '6.1.05',
};
```

#### 2. Crear Reportes Contables

**Servicios a crear:**

```typescript
// Balance de Comprobación
getTrialBalance(startDate: Date, endDate: Date): {
    account: string;
    debit: number;
    credit: number;
    balance: number;
}[]

// Estado de Situación Financiera
getBalanceSheet(asOfDate: Date): {
    assets: { current: number, nonCurrent: number },
    liabilities: { current: number, nonCurrent: number },
    equity: number
}

// Estado de Resultados
getIncomeStatement(startDate: Date, endDate: Date): {
    revenue: number,
    costOfSales: number,
    grossProfit: number,
    expenses: number,
    netIncome: number
}
```

#### 3. Crear Vistas en Frontend

**Nuevas páginas:**
- `/admin/accounting/general-ledger` - Filtrable por cuenta, fecha, cliente
- `/admin/accounting/trial-balance` - Con validación de balance
- `/admin/accounting/balance-sheet` - Dashboard con gráficos
- `/admin/accounting/income-statement` - Análisis de ingresos

---

### 🟡 MEDIO - Próximo Mes

1. **Período Contable** - Concepto de ejercicio fiscal (ciclo anual)
2. **Cierre de Período** - Bloquear GL después de cierre
3. **Auditoría de GL** - Quién y cuándo cambió cada asiento
4. **Reconsiliación** - Herramientas para cuadrar cuentas
5. **Multi-moneda** - Si se expande a otros países
6. **Presupuestos** - Comparar real vs presupuestado

---

## Resumen Técnico

### Flujo Completo de Una Venta

```mermaid
graph TD
    A["Usuario crea venta<br/>POST /transactions/sale"] -->|validar cliente| B["Generar VTA-000001"]
    B -->|guardar DB| C["Crear Transaction"]
    C -->|para cada plazo| D["Crear DebtCommitment"]
    D -->|calcular IVA| E["Crear 3 Ledger Entries"]
    E -->|L1: debit Cta.Cte<br/>L2: credit Ventas<br/>L3: credit IVA| F["Guardar GL"]
    F -->|sumar deuda| G["customer.currentBalance += 11900"]
    G -->|retornar| H["Transaction con asientos"]
```

### Entidades Interconectadas

```
Transaction (VTA-000001)
├── DebtCommitments (2 cuotas)
│   └── paymentMethod: CHECK
├── Ledger Entries (3 asientos)
│   ├── 1.1.04 debit=11900
│   ├── 4.1.01 credit=10000
│   └── 2.1.01 credit=1900
└── Customer
    └── currentBalance += 11900
```

---

## Referencias

- **Plan de Cuentas:** `/backend/src/shared/constants/account-codes.ts`
- **Entidades:** `/backend/src/modules/transaction/domain/`
- **Servicio:** `/backend/src/modules/transaction/application/transaction.service.ts`
- **DTOs:** `/backend/src/modules/transaction/application/dto/`
- **Enums:** `/backend/src/shared/enums/transaction.enums.ts`
- **Schema:** `/backend/prisma/schema.prisma` (o TypeORM migrations)

---

**Documento: 24 de Marzo, 2026**  
**Autor:** GitHub Copilot  
**Versión:** 1.0 - Implementación Actual
