# 📊 Diagramas de Flujo - Generación de Ledger para SALEs

## 1. Flujo General de createSale()

```
┌─────────────────────────────────────────────────────────────┐
│ POST /transactions/sale (Request)                            │
│ {                                                             │
│   customerId, userId, amount: 11900,                         │
│   paymentTerms: [                                            │
│     { dueDate, amount: 5000, method: CASH },                │
│     { dueDate, amount: 6900, method: CHECK }                │
│   ]                                                          │
│ }                                                            │
└────────────────────┬────────────────────────────────────────┘
                     ↓
        ┌────────────────────────────┐
        │ INICIA TRANSACCIÓN DB      │
        │ (Atomicidad: todo o nada)  │
        └────────────┬───────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 1️⃣ VALIDAR CLIENTE Y TERMS        │
     │    - Cliente existe?              │
     │    - Sum(terms) = amount?         │
     └───────────────┬───────────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 2️⃣ CREAR TRANSACTION              │
     │    - documentNumber: VTA-000001   │
     │    - type: SALE                   │
     │    - status: PENDING              │
     │    - amount: 11900                │
     └───────────────┬───────────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 3️⃣ CREAR DEBT COMMITMENTS         │
     │    - 1 por cada término de pago   │
     │    - Commit 1: $5000 (CASH)       │
     │    - Commit 2: $6900 (CHECK)      │
     └───────────────┬───────────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 4️⃣ CALCULAR NETO E IVA            │
     │    - Neto: 11900 / 1.19 = 10000  │
     │    - IVA: 11900 - 10000 = 1900   │
     └───────────────┬───────────────────┘
                     ↓
     ┌───────────────────────────────────────────────┐
     │ 5️⃣ GENERAR ASIENTOS CONTABLES (DOBLE PARTIDA)│
     │    [3 + N entries]                            │
     │                                               │
     │    Entry 1: CR Ventas (4.1.01)        10000  │
     │    Entry 2: CR IVA (2.1.01)            1900  │
     │    Entry 3: DB CxC (1.1.01)            5000  │
     │    Entry 4: DB Cheques (1.1.04)        6900  │
     └───────────────┬───────────────────────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 6️⃣ GUARDAR LEDGER ENTRIES (BATCH) │
     │    SaveMany(4 entries)            │
     └───────────────┬───────────────────┘
                     ↓
     ┌───────────────────────────────────┐
     │ 7️⃣ ACTUALIZAR CUSTOMER BALANCE    │
     │    balance += 11900               │
     └───────────────┬───────────────────┘
                     ↓
        ┌────────────────────────────┐
        │ ✅ COMMIT TRANSACCIÓN       │
        │ (Todo guardado)             │
        └────────────┬───────────────┘
                     ↓
        ┌────────────────────────────┐
        │ ✅ RETORNAR TRANSACTION    │
        │ (201 Created)              │
        └────────────────────────────┘
```

---

## 2. Generación de Asientos - Desglose Detallado

```
╔═══════════════════════════════════════════════════════════════════╗
║ VENTA $11,900 = $10,000 (neto) + $1,900 (IVA19%)                 ║
║ 2 términos: $5,000 (CASH) + $6,900 (CHECK)                       ║
╚═══════════════════════════════════════════════════════════════════╝

                        ASIENTOS CREADOS
                        
┌─────────────────────────────────────────────────────────────────┐
│ ASIENTO #1: RECONOCER INGRESO (Neto)                            │
├─────────────────────────────────────────────────────────────────┤
│ Cuenta:   VENTAS (4.1.01)                                       │
│ Débito:   ─ (cero)                                              │
│ Crédito:  $10,000                                               │
│ Desc:     Venta VTA-000001                                      │
│ Tipo:     Ingreso se reconoce en momento de venta               │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ ASIENTO #2: REGISTRAR IVA A PAGAR                               │
├─────────────────────────────────────────────────────────────────┤
│ Cuenta:   IVA DÉBITO FISCAL (2.1.01)                            │
│ Débito:   ─ (cero)                                              │
│ Crédito:  $1,900                                                │
│ Desc:     IVA Venta VTA-000001                                  │
│ Tipo:     Pasivo - IVA que se debe pagar al SII                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ ASIENTO #3: PRIMER TÉRMINO ($5,000 CASH)                       │
├─────────────────────────────────────────────────────────────────┤
│ Cuenta:   CUENTAS POR COBRAR (1.1.01)                           │
│ Débito:   $5,000                                                │
│ Crédito:  ─ (cero)                                              │
│ Desc:     Cta. Cte. VTA-000001 - Vence 2026-04-01             │
│ Tipo:     Activo - Cliente debe dinero (crédito de venta)      │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ ASIENTO #4: SEGUNDO TÉRMINO ($6,900 CHECK)                     │
├─────────────────────────────────────────────────────────────────┤
│ Cuenta:   CHEQUES POR COBRAR (1.1.04)                           │
│ Débito:   $6,900                                                │
│ Crédito:  ─ (cero)                                              │
│ Desc:     Cta. Cte. VTA-000001 - Vence 2026-05-01             │
│ Tipo:     Activo - Cheque sin cobrar (crédito de venta)        │
└─────────────────────────────────────────────────────────────────┘

                    ✅ VERIFICACIÓN DE DOBLE PARTIDA
┌─────────────────────────────────────────────────────────────────┐
│ DÉBITOS (Aumentos en Activos):                                  │
│    Cuentas por Cobrar:    $5,000                                │
│    Cheques por Cobrar:    $6,900                                │
│    ──────────────────────────────                               │
│    TOTAL DÉBITOS:        $11,900 ✓                              │
│                                                                 │
│ CRÉDITOS (Aumentos en Pasivos/Ingresos):                        │
│    Ventas (Ingreso):                 $10,000                    │
│    IVA Débito Fiscal (Pasivo):        $1,900                    │
│    ──────────────────────────────                               │
│    TOTAL CRÉDITOS:                  $11,900 ✓                   │
│                                                                 │
│ ✅ BALANCEADO: DÉBITOS = CRÉDITOS = $11,900                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Relaciones Entity-Ledger

```
┌──────────────────────────────────────────────────────────────┐
│ TRANSACTION                                                  │
│ (Venta VTA-000001)                                           │
│                                                              │
│ id: xxxxxxxx                                                │
│ documentNumber: "VTA-000001"                                │
│ type: "SALE"                                                │
│ status: "PENDING"                                           │
│ amount: 11900                                               │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ 1:N (One-to-Many)
       ├─────────────────────────────────────────────────────┐
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ DEBT_COMMITMENT #1                           │  │
       │   │ dueDate: 2026-04-01                          │  │
       │   │ amount: 5000                                 │  │
       │   │ status: PENDING                              │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ DEBT_COMMITMENT #2                           │  │
       │   │ dueDate: 2026-05-01                          │  │
       │   │ amount: 6900                                 │  │
       │   │ status: PENDING                              │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       └─────────────────────────────────────────────────────┘

       │ 1:N (One-to-Many)
       ├─────────────────────────────────────────────────────┐
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ LEDGER ENTRY #1 (Sales)                      │  │
       │   │ accountCode: 4.1.01                          │  │
       │   │ debit: 0                                     │  │
       │   │ credit: 10000                                │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ LEDGER ENTRY #2 (IVA)                        │  │
       │   │ accountCode: 2.1.01                          │  │
       │   │ debit: 0                                     │  │
       │   │ credit: 1900                                 │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ LEDGER ENTRY #3 (CxC - Term 1)              │  │
       │   │ accountCode: 1.1.01                          │  │
       │   │ debit: 5000                                  │  │
       │   │ credit: 0                                    │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       ├─→ ┌──────────────────────────────────────────────┐  │
       │   │ LEDGER ENTRY #4 (Cheques - Term 2)          │  │
       │   │ accountCode: 1.1.04                          │  │
       │   │ debit: 6900                                  │  │
       │   │ credit: 0                                    │  │
       │   └──────────────────────────────────────────────┘  │
       │                                                     │
       └─────────────────────────────────────────────────────┘
```

---

## 4. Línea de Tiempo de Transacción DB

```
MOMENTO 0: Request llega
           ↓
MOMENTO 1: TransactionService.createSale() inicia
           ├─ Validaciones (cliente, términos)
           ├─ documentNumber generado (VTA-000001)
           ↓
MOMENTO 2: dataSource.transaction() abre transacción
           │
           ├─ BEGIN TRANSACTION
           │
           ├─ INSERT Transaction
           │   ├─ id: xxxxxxxx
           │   ├─ documentNumber: VTA-000001
           │   ├─ amount: 11900
           │
           ├─ INSERT DebtCommitment x2
           │   ├─ id: yyyyyyyy, amount: 5000
           │   └─ id: zzzzzzzz, amount: 6900
           │
           ├─ INSERT Ledger x4
           │   ├─ id: aaaaaaaa (Sales       10000)
           │   ├─ id: bbbbbbbb (VAT         1900)
           │   ├─ id: cccccccc (CxC         5000)
           │   └─ id: dddddddd (Cheques     6900)
           │
           ├─ UPDATE Customer.balance
           │
           └─ COMMIT TRANSACTION
              (Todos los cambios persisten)
           ↓
MOMENTO 3: Response devuelto (201 Created)
           ├─ Transaction
           ├─ Ledger entries creadas
           └─ Estado garantizado consistente
```

---

## 5. Escenario de Error y Rollback

```
Ejemplo: Si falla la validación de términos

POST /transactions/sale
{
    customerId: valid_uuid,
    amount: 11900,
    paymentTerms: [
        { amount: 5000 },
        { amount: 6000 }  ← SUMA INCORRECTA: 5000 + 6000 ≠ 11900
    ]
}

               ↓ TransactionService.createSale()

        ✅ Cliente validado
        ✅ Sum(terms) validación...
        
              ❌ ERROR: BadRequestException
                 "La suma de los términos no coincide"
        
        ┌──────────────────────────────────────────────┐
        │ ⚠️  AUTOMÁTICO ROLLBACK (Sin intervención)     │
        │                                              │
        │ Nada fue guardado:                           │
        │  - ❌ NO hay Transaction                     │
        │  - ❌ NO hay DebtCommitments                 │
        │  - ❌ NO hay Ledger entries                  │
        │  - ❌ NO cambió balance cliente              │
        │                                              │
        │ Estado DB: 100% consistente (no cambió)      │
        └──────────────────────────────────────────────┘
        
               ↓ Error response (400 Bad Request)
               {
                   "statusCode": 400,
                   "message": "La suma de los términos...",
                   "timestamp": "2026-03-26T15:30:00Z"
               }
```

---

## 6. Plan de Cuentas (Estructura)

```
PLAN DE CUENTAS - SALES AYG
═══════════════════════════════════════════════════════════════

1.x.xx - ACTIVOS (Lo que tenemos/nos deben)
  │
  ├─ 1.1.xx - ACTIVOS CIRCULANTES
  │   ├─ 1.1.01 - Cuentas por Cobrar
  │   │   └─ Se debita cuando: Venta a crédito
  │   │   └─ Se acredita cuando: Pago recibido
  │   │
  │   ├─ 1.1.02 - Caja Vendedores
  │   │   └─ Se debita cuando: Pago en efectivo recibido
  │   │
  │   ├─ 1.1.03 - Banco
  │   │   └─ Se debita cuando: Depósito/transferencia
  │   │
  │   └─ 1.1.04 - Cheques por Cobrar
  │       └─ Se debita cuando: Venta con cheque a fecha
  │       └─ Se acredita cuando: Cheque se cobra
  │
  
2.x.xx - PASIVOS (Lo que debemos)
  │
  ├─ 2.1.xx - PASIVOS CIRCULANTES
  │   │
  │   └─ 2.1.01 - IVA Débito Fiscal
  │       └─ Se acredita cuando: Venta (impuesto a pagar)
  │       └─ Se debita cuando: Pago de impuesto al SII
  │

4.x.xx - INGRESOS (Lo que ganamos)
  │
  ├─ 4.1.xx - INGRESOS OPERACIONALES
  │   │
  │   └─ 4.1.01 - Ventas
  │       └─ Se acredita cuando: Venta confirmada
  │       └─ Se debita cuando: Devolución/nota crédito
```

---

## 7. Matriz de Asientos por Tipo de Transacción

```
┌─────────────────────────────────────────────────────────────────────────┐
│ TIPO DE TRANSACCIÓN: ¿QUÉ ASIENTOS SE GENERAN?                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│ SALE (Venta confirmada):                                               │
│ ├─ Asiento 1: CR Ventas (4.1.01)                                       │
│ ├─ Asiento 2: CR IVA (2.1.01)                                          │
│ └─ Asiento N: DB CxC/Cheques (1.1.01 o 1.1.04) - 1 por término        │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│ CUSTOMER_PAYMENT (Pago de cliente):                                    │
│ ├─ Asiento 1: DB Caja/Banco (1.1.02 o 1.1.03)                         │
│ └─ Asiento 2: CR CxC (1.1.01)                                          │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│ CREDIT_NOTE (Devolución/Nota Crédito):                                 │
│ ├─ Asiento 1: DB Ventas (4.1.01) - Reverso                            │
│ ├─ Asiento 2: DB IVA (2.1.01) - Reverso                               │
│ └─ Asiento 3: CR CxC (1.1.01)                                          │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│ VOID_ADJUSTMENT (Anulación):                                           │
│ └─ Revierte todos los asientos de la transacción original              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Flujo de Datos: Input → Processing → Output

```
═══════════════════════════════════════════════════════════════════════════

INPUT (CreateSaleDto)
┌───────────────────────────────────────────────────────────────────────┐
│ {                                                                     │
│   "customerId": "550e8400...",                                       │
│   "userId": "550e8400...",                                           │
│   "amount": 11900,                                                   │
│   "paymentTerms": [                                                  │
│     { "dueDate": "2026-04-01", "amount": 5000, ... },             │
│     { "dueDate": "2026-05-01", "amount": 6900, ... }             │
│   ],                                                                │
│   "metadata": { "netAmount": 10000, "taxAmount": 1900 }            │
│ }                                                                     │
└────────────────────────────────┬────────────────────────────────────┘
                                 ↓
═══════════════════════════════════════════════════════════════════════════

PROCESSING (TransactionService.createSale)
┌───────────────────────────────────────────────────────────────────────┐
│ 1. Validar cliente y términos                                        │
│ 2. Generar documentNumber (VTA-000001)                              │
│ 3. Crear Transaction en DB                                         │
│ 4. Crear DebtCommitments (N = cantidad de términos)                │
│ 5. Calcular neto = 11900 / 1.19 = 10000                           │
│ 6. Calcular IVA = 11900 - 10000 = 1900                            │
│ 7. Generar 2+N asientos contables                                 │
│ 8. Guardar todos en tabla Ledger                                  │
│ 9. Actualizar balance del cliente                                 │
└────────────────────────────────┬────────────────────────────────────┘
                                 ↓
═══════════════════════════════════════════════════════════════════════════

OUTPUT (Transaction + Ledger entries)
┌───────────────────────────────────────────────────────────────────────┐
│ {                                                                     │
│   "data": {                                                          │
│     "id": "xxxxxxxx",                                               │
│     "documentNumber": "VTA-000001",                                 │
│     "type": "SALE",                                                │
│     "status": "PENDING",                                           │
│     "amount": 11900,                                               │
│     "customerId": "550e8400...",                                   │
│     "ledgerEntries": [                                             │
│       {                                                            │
│         "id": "aaaaaaaa",                                          │
│         "accountCode": "4.1.01",                                   │
│         "debit": 0,                                                │
│         "credit": 10000,                                           │
│         "description": "Venta VTA-000001"                         │
│       },                                                           │
│       { "id": "bbbbbbbb", "accountCode": "2.1.01",              │
│         "credit": 1900 },                                          │
│       { "id": "cccccccc", "accountCode": "1.1.01",              │
│         "debit": 5000 },                                           │
│       { "id": "dddddddd", "accountCode": "1.1.04",              │
│         "debit": 6900 }                                            │
│     ]                                                              │
│   },                                                               │
│   "timestamp": "2026-03-26T15:30:00Z"                              │
│ }                                                                     │
│                                                                     │
│ BASE DE DATOS ACTUALIZADA:                                        │
│ ├─ transactions: +1 fila (VTA-000001)                            │
│ ├─ debt_commitments: +2 filas                                    │
│ ├─ ledger: +4 filas                                              │
│ └─ customers: currentBalance += 11900                            │
└───────────────────────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════════════════
```

---

## 9. Estados Posibles de un Ledger Entry

```
Una vez creado, un Ledger Entry es INMUTABLE (no se modifica):

┌─────────────────────────────────────────────────────────────┐
│ ESTADO: CREADO                                              │
├─────────────────────────────────────────────────────────────┤
│ ✅ Está guardado en DB                                      │
│ ✅ Es parte de un asiento contable válido                   │
│ ✅ Contribuye al balance de la cuenta                       │
│ ✅ Visible en reportes (GL, Trial Balance)                  │
│ ✅ Usado en cálculo de saldos de cliente                    │
│ ❌ No se modifica (Principio de Auditoría)                  │
│ ℹ️  Si es error: Se crea VOID_ADJUSTMENT (asientos reversos)│
└─────────────────────────────────────────────────────────────┘

Ciclo de vida completo:
┌──────────────────────┐
│  Ledger Entry        │
│  Creado              │
└──────┬───────────────┘
       │
       ├─→ Normal: Forma parte del balance contable
       │   (Contribuye a LedgerAccount.balance)
       │
       └─→ Si hay error: Se crea transacción VOID_ADJUSTMENT
           (Nueva transacción con asientos reversos)
           
           Ejemplo: Si la venta de $11,900 fue error
           Se crea: VOID VTA-000001 con asientos negados
           │
           ├─ DB Ventas 10000
           ├─ DB IVA 1900
           └─ CR CxC 11900
           
           Resultado final: Balance = 0 (como si no pasó)
```

---

## 10. Benchmark: Generación de Asientos

```
╔═════════════════════════════════════════════════════════════╗
║ PERFORMANCE - Generación de Asientos para SALE             ║
╠═════════════════════════════════════════════════════════════╣
║                                                             ║
║ Operación             │ Tiempo Est.  │ Operaciones DB      ║
║ ──────────────────────┼──────────────┼─────────────────────║
║ Validaciones          │ < 10ms       │ 1 SELECT (Customer) ║
║ Generar documentNo    │ < 5ms        │ 1 SELECT (Last)     ║
║ Crear Transaction     │ < 5ms        │ 1 INSERT            ║
║ Crear Commitments     │ < 10ms       │ 2 INSERT (N=2)      ║
║ Calc Neto/IVA         │ < 1ms        │ 0 (Solo cálculo)    ║
║ Crear Ledgers x4      │ < 5ms        │ 1 INSERT (BATCH)    ║
║ Update Customer       │ < 5ms        │ 1 UPDATE            ║
║ COMMIT transacción    │ < 10ms       │ 1 COMMIT            ║
║ ──────────────────────┼──────────────┼─────────────────────║
║ TOTAL ESPERADO        │ ~50ms        │ ~7 operaciones      ║
║                                                             ║
╚═════════════════════════════════════════════════════════════╝

Nota: Los tiempos son estimados en ambiente con conexión DB rápida.
      Con red lenta pueden aumentar 2-5x.
```
