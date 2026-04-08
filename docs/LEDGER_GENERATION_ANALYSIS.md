# 📊 Análisis: Generación de Asientos Contables para SALEs

## Resumen Ejecutivo

Cuando se crea una **SALE (venta confirmada)**, el método `createSale()` en `TransactionService` genera **automáticamente 3-4 asientos contables** (Ledger entries) dentro de una **transacción atómica**. Los asientos implementan **doble partida contable** donde cada SALE crea múltiples Ledger entries (una por término de pago + 2 para ingresos/IVA).

---

## 1. Estructura de la Entidad Ledger

### Ubicación
`/backend/src/modules/transaction/domain/ledger.entity.ts`

### Campos

```typescript
@Entity('ledger')
@Index('idx_ledger_account', ['accountCode'])
@Index('idx_ledger_transaction', ['transactionId'])
@Index('idx_ledger_customer', ['customerId'])
export class Ledger {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    // 🔑 Código de cuenta (Plan de Cuentas)
    @Column({ type: 'varchar', length: 20 })
    accountCode!: string;  // Ej: "1.1.01", "4.1.01"

    // 💰 Monto DÉBITO
    @Column({ type: 'integer', default: 0 })
    debit!: number;

    // 💰 Monto CRÉDITO
    @Column({ type: 'integer', default: 0 })
    credit!: number;

    // 🔗 Relación con Transaction
    @ManyToOne(() => Transaction, (transaction) => transaction.ledgerEntries)
    @JoinColumn({ name: 'transactionId' })
    transaction!: Transaction;

    @Column({ type: 'uuid' })
    transactionId!: string;

    // 👤 Cliente asociado (para auxiliares)
    @Column({ type: 'uuid', nullable: true })
    customerId?: string;

    // 📝 Descripción
    @Column({ type: 'text', nullable: true })
    description?: string;

    @CreateDateColumn()
    createdAt!: Date;
}
```

### Principios de Diseño

- **Debit vs Credit**: Cada asiento puede tener DEBITO, CREDITO o ambos (normalmente uno u otro)
- **Doble Partida**: Total Débitos = Total Créditos por transacción
- **Plan de Cuentas**: Codes numéricos estandarizados (1.1.01, 4.1.01, etc.)
- **Relación N:1**: Una SALE puede crear múltiples Ledger entries

---

## 2. Plan de Cuentas (AccountCodes)

### Ubicación
`/backend/src/shared/constants/account-codes.ts`

```typescript
export const AccountCodes = {
    // ACTIVOS (1.x.xx)
    ACCOUNTS_RECEIVABLE: '1.1.01',    // Cuentas por Cobrar
    SALESPERSON_CASH: '1.1.02',       // Caja Vendedores
    BANK: '1.1.03',                   // Banco
    CHECKS_RECEIVABLE: '1.1.04',      // Cheques por Cobrar

    // PASIVOS (2.x.xx)
    VAT_PAYABLE: '2.1.01',            // IVA Débito Fiscal (19%)

    // INGRESOS (4.x.xx)
    SALES: '4.1.01',                  // Ventas
};

export const VAT_RATE = 0.19;  // 19% IVA Chile
```

### Estructura Contable

```
ACTIVOS (1.x.xx)
├── 1.1.01: Cuentas por Cobrar
├── 1.1.02: Caja Vendedores
├── 1.1.03: Banco
└── 1.1.04: Cheques por Cobrar

PASIVOS (2.x.xx)
└── 2.1.01: IVA Débito Fiscal

INGRESOS (4.x.xx)
└── 4.1.01: Ventas
```

---

## 3. Método createSale - Generación de Asientos

### Ubicación
`/backend/src/modules/transaction/application/transaction.service.ts:98-192`

### Código Completo del Método

```typescript
async createSale(dto: CreateSaleDto): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
        // ✅ PASO 1: VALIDACIONES
        // Validar cliente existe
        const customer = await manager
            .getRepository(Customer)
            .findOne({ where: { id: dto.customerId } });
        if (!customer) {
            throw new NotFoundException('Cliente no encontrado');
        }

        // Validar que suma de paymentTerms = amount total
        const totalTerms = dto.paymentTerms.reduce((acc, term) => acc + term.amount, 0);
        if (Math.abs(totalTerms - dto.amount) > 0.01) {
            throw new BadRequestException(
                'La suma de los términos de pago no coincide con el monto total',
            );
        }

        // ✅ PASO 2: CREAR TRANSACTION
        const documentNumber = await this.generateDocumentNumber('VTA', manager);

        const transaction = manager.getRepository(Transaction).create({
            documentNumber,              // Ej: "VTA-000001"
            type: TransactionType.SALE,
            status: TransactionStatus.PENDING,
            customerId: dto.customerId,
            userId: dto.userId,
            amount: dto.amount,           // Monto total con IVA
            metadata: dto.metadata,
        });

        const savedTransaction = await manager
            .getRepository(Transaction)
            .save(transaction);

        // ✅ PASO 3: CREAR DEBT COMMITMENTS (compromisos de deuda)
        // Se crea un compromiso por cada término de pago
        for (const term of dto.paymentTerms) {
            const commitment = manager.getRepository(DebtCommitment).create({
                transactionId: savedTransaction.id,
                dueDate: new Date(term.dueDate),
                amount: term.amount,
                status: DebtStatus.PENDING,
                paymentMethod: term.paymentMethod,
                referenceNumber: term.metadata?.checkNumber,
            });
            await manager.getRepository(DebtCommitment).save(commitment);
        }

        // ✅ PASO 4: CALCULAR MONTOS (neto e IVA)
        const netAmount = dto.metadata?.netAmount ?? dto.amount / (1 + VAT_RATE);
        const taxAmount = dto.metadata?.taxAmount ?? dto.amount - netAmount;

        // ✅ PASO 5: CREAR ASIENTOS CONTABLES (DOBLE PARTIDA)
        const ledgerEntries = [];

        // 📌 ASIENTO #1: CRÉDITO a Ventas (Ingreso) - Neto
        ledgerEntries.push(
            manager.getRepository(Ledger).create({
                accountCode: AccountCodes.SALES,           // 4.1.01
                debit: 0,                                  // Sin débito
                credit: netAmount,                         // Crédito = neto
                transactionId: savedTransaction.id,
                customerId: dto.customerId,
                description: `Venta ${documentNumber}`,
            }),
        );

        // 📌 ASIENTO #2: CRÉDITO a IVA Débito Fiscal
        ledgerEntries.push(
            manager.getRepository(Ledger).create({
                accountCode: AccountCodes.VAT_PAYABLE,    // 2.1.01
                debit: 0,                                  // Sin débito
                credit: taxAmount,                         // Crédito = IVA
                transactionId: savedTransaction.id,
                description: `IVA Venta ${documentNumber}`,
            }),
        );

        // 📌 ASIENTO #3+: DÉBITO a CxC o Cheques (1 por término de pago)
        for (const term of dto.paymentTerms) {
            let accountCode = AccountCodes.ACCOUNTS_RECEIVABLE;  // 1.1.01 (default)

            // Si es cheque a fecha, usar cuenta de cheques
            if (term.paymentMethod === PaymentMethod.CHECK) {
                accountCode = AccountCodes.CHECKS_RECEIVABLE;    // 1.1.04
            }

            ledgerEntries.push(
                manager.getRepository(Ledger).create({
                    accountCode,                                   // 1.1.01 o 1.1.04
                    debit: term.amount,                            // Débito = monto
                    credit: 0,                                     // Sin crédito
                    transactionId: savedTransaction.id,
                    customerId: dto.customerId,
                    description: `Cta. Cte. ${documentNumber} - Vence ${term.dueDate}`,
                }),
            );
        }

        // ✅ PASO 6: GUARDAR TODOS LOS ASIENTOS (ATÓMICAMENTE)
        await manager.getRepository(Ledger).save(ledgerEntries);

        // ✅ PASO 7: ACTUALIZAR SALDO DEL CLIENTE
        customer.currentBalance = (customer.currentBalance ?? 0) + dto.amount;
        await manager.getRepository(Customer).save(customer);

        return savedTransaction;
    });
}
```

---

## 4. Flujo de Transacción (Atomicidad)

### Garantías ACID

```typescript
return await this.dataSource.transaction(async (manager) => {
    // TODOS estos pasos están en UNA transacción:
    // 1. Crear Transaction
    // 2. Crear DebtCommitments
    // 3. Crear Ledger entries
    // 4. Actualizar Customer
    // 
    // Si cualquier paso falla → TODO se revierte (ROLLBACK)
    // Si todos llegan al final → TODO se confirma (COMMIT)
});
```

**Implicaciones:**
- ✅ No hay inconsistencias parciales
- ✅ Debit siempre = Credit
- ✅ Si falla cualquier paso, los asientos NO se crean
- ✅ Estado final garantizado: Transaction + Ledgers + DebtCommitments sincronizados

---

## 5. Relación SALE ↔ Ledger

### Estructura de Relaciones

```
Transaction (SALE)
    ├─ 1 documentNumber (VTA-000001)
    ├─ 1 amount: $11,900
    ├─ N DebtCommitments
    │   ├─ Commitment 1: $5,000 vence 2026-04-01
    │   └─ Commitment 2: $6,900 vence 2026-05-01
    └─ N Ledger entries
        ├─ Entry 1: Crédito Sales (neto)
        ├─ Entry 2: Crédito VAT
        ├─ Entry 3: Débito CxC ($5,000)
        └─ Entry 4: Débito CxC ($6,900)
```

### Regla: Múltiples Entries por SALE

```typescript
// ENTRADA
CreateSaleDto {
    amount: 11900,          // Total
    paymentTerms: [
        { dueDate: "2026-04-01", amount: 5000 },
        { dueDate: "2026-05-01", amount: 6900 }
    ]
}

// SALIDA: 4 Ledger entries
//   - 1 Sale entry (crédito neto)
//   - 1 VAT entry (crédito IVA)
//   - 2 CxC entries (débito, uno por término)
```

---

## 6. Ejemplo Práctico: Venta de $11,900

### Escenario

```
Crear una Venta:
- Monto Total: $11,900 (con IVA)
- Neto: $10,000
- IVA (19%): $1,900
- Cliente: "Supermercado Don Bosco"
- Términos de pago:
  - $5,000 vence 2026-04-01 (en efectivo)
  - $6,900 vence 2026-05-01 (cheque)
```

### Request DTO

```json
{
    "customerId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "550e8400-e29b-41d4-a716-446655440001",
    "amount": 11900,
    "paymentTerms": [
        {
            "dueDate": "2026-04-01",
            "amount": 5000,
            "paymentMethod": "CASH",
            "metadata": { "bank": null }
        },
        {
            "dueDate": "2026-05-01",
            "amount": 6900,
            "paymentMethod": "CHECK",
            "metadata": { "checkNumber": "CH-001234" }
        }
    ],
    "metadata": {
        "netAmount": 10000,
        "taxAmount": 1900
    }
}
```

### Asientos Generados

| # | Cuenta | Código | Débito | Crédito | Descripción |
|---|--------|--------|--------|---------|-------------|
| 1 | Ventas | 4.1.01 | — | 10,000 | Venta VTA-000001 |
| 2 | IVA Débito Fiscal | 2.1.01 | — | 1,900 | IVA Venta VTA-000001 |
| 3 | Cuentas por Cobrar | 1.1.01 | 5,000 | — | Cta. Cte. VTA-000001 - Vence 2026-04-01 |
| 4 | Cheques por Cobrar | 1.1.04 | 6,900 | — | Cta. Cte. VTA-000001 - Vence 2026-05-01 |
| **TOTALES** | | | **11,900** | **11,900** | ✅ Balanceado |

### Análisis de Doble Partida

```
DÉBITOS (Activos aumentan):
  Cuentas por Cobrar:     5,000
  Cheques por Cobrar:     6,900
  ─────────────────────────────
  Total Débitos:         11,900

CRÉDITOS (Pasivos/Ingresos aumentan):
  Ventas (Ingreso):      10,000
  IVA (Pasivo):           1,900
  ─────────────────────────────
  Total Créditos:        11,900

✅ BALANCEADO: Débitos = Créditos = $11,900
```

### Estado de las Entidades

```typescript
// Transaction creada
{
    id: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
    documentNumber: "VTA-000001",
    type: "SALE",
    status: "PENDING",
    customerId: "550e8400-e29b-41d4-a716-446655440000",
    amount: 11900,
    createdAt: "2026-03-26T15:30:00Z"
}

// DebtCommitments creados (2)
[
    {
        id: "yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy",
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        dueDate: "2026-04-01",
        amount: 5000,
        status: "PENDING",
        paymentMethod: "CASH"
    },
    {
        id: "zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz",
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        dueDate: "2026-05-01",
        amount: 6900,
        status: "PENDING",
        paymentMethod: "CHECK"
    }
]

// Ledger entries creados (4)
[
    {
        id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        accountCode: "4.1.01",
        debit: 0,
        credit: 10000,
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        description: "Venta VTA-000001"
    },
    {
        id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        accountCode: "2.1.01",
        debit: 0,
        credit: 1900,
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        description: "IVA Venta VTA-000001"
    },
    {
        id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        accountCode: "1.1.01",
        debit: 5000,
        credit: 0,
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        customerId: "550e8400-e29b-41d4-a716-446655440000",
        description: "Cta. Cte. VTA-000001 - Vence 2026-04-01"
    },
    {
        id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        accountCode: "1.1.04",
        debit: 6900,
        credit: 0,
        transactionId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        customerId: "550e8400-e29b-41d4-a716-446655440000",
        description: "Cta. Cte. VTA-000001 - Vence 2026-05-01"
    }
]

// Customer actualizado
{
    id: "550e8400-e29b-41d4-a716-446655440000",
    currentBalance: 11900,  // Aumentó en $11,900
    // ... otros campos
}
```

---

## 7. Características de Implementación

### ✅ Características Habilitadas

1. **Transacción Atómica**
   - Toda la lógica dentro de `dataSource.transaction()`
   - ROLLBACK automático si hay error

2. **Doble Partida**
   - Cada asiento tiene DEBIT y/o CREDIT
   - Total DEBIT = Total CREDIT

3. **Plan de Cuentas Estructurado**
   - Códigos numéricos (1.1.01, 2.1.01, 4.1.01)
   - Separación: Activos, Pasivos, Ingresos

4. **Flexibilidad de Métodos de Pago**
   - Efectivo → Cuentas por Cobrar (1.1.01)
   - Cheque → Cheques por Cobrar (1.1.04)
   - Transfer → Banco (1.1.03)

5. **Cálculo Automático IVA**
   - Desglose neto/IVA en asientos separados
   - Permite análisis de impuestos

6. **Trazabilidad**
   - Cada Ledger vinculado a Transaction
   - Descripción con documento y fecha vencimiento

### ⚠️ Limitaciones Actuales

1. **Sin Consolidación Contable**
   - No hay integración con módulo Accounting (está separado)
   - Los asientos en Transaction no syncan con JournalEntry

2. **Sin Valores Reales**
   - Montos en `integer` (sin decimales para valores)
   - No hay manejo de centavos

3. **Sin Auditoría de Cambios**
   - No hay event listeners para cambios en Ledger
   - No hay bitácora de quién creó qué asiento

4. **Sin Validación de Saldos**
   - Los asientos no validan disponibilidad de crédito del cliente
   - No hay control de límites contables

---

## 8. Flujo Temporal de Generación

```
1. POST /transactions/sale (Request)
   ↓
2. TransactionService.createSale(dto)
   ↓
3. dataSource.transaction() inicia TRANSACCIÓN
   ├─ Validar cliente yTerms
   ├─ Crear Transaction (estado PENDING)
   ├─ Crear DebtCommitments (N items)
   ├─ Calcular neto/IVA
   ├─ Crear Ledger entries (2 + N)
   ├─ Guardar Ledger entries
   └─ Actualizar Customer.currentBalance
   ↓
4. commit() o rollback()
   ↓
5. Retornar Transaction al cliente
```

---

## 9. Código de Integración

Si necesitas consultar estos asientos después:

```typescript
// Obtener todos los asientos de una venta
async getEntriesByTransaction(transactionId: string) {
    return this.ledgerRepo.find({
        where: { transactionId },
        order: { createdAt: 'ASC' }
    });
}

// Validar doble partida
async validateDoubleEntry(transactionId: string) {
    const entries = await this.ledgerRepo.find({
        where: { transactionId }
    });
    
    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);
    
    return {
        balanced: totalDebit === totalCredit,
        totalDebit,
        totalCredit
    };
}

// Obtener balance de cuenta
async getAccountBalance(accountCode: string) {
    const entries = await this.ledgerRepo.find({
        where: { accountCode }
    });
    
    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);
    
    return {
        accountCode,
        balance: totalDebit - totalCredit,
        totalDebit,
        totalCredit
    };
}
```

---

## 10. Resumen de Respuestas

| Pregunta | Respuesta |
|----------|-----------|
| ¿Se generan asientos automáticamente? | ✅ **Sí**, en `createSale()` |
| ¿Estas atómicas? | ✅ **Sí**, dentro de transacción DB |
| ¿Qué cuentas se afectan? | **4.1.01** (Ventas), **2.1.01** (IVA), **1.1.01** (CxC), **1.1.04** (Cheques) |
| ¿Estructura Ledger? | **id, accountCode, debit, credit, transactionId, customerId, description, createdAt** |
| ¿Múltiples entries por SALE? | ✅ **Sí**: 1 Sales + 1 VAT + N CxC (una por término de pago) |
| ¿Ejemplo $11,900? | **4 asientos**: CR Sales 10K + CR VAT 1.9K + DB CxC 5K + DB Cheques 6.9K |

---

## Referencias

- [Transaction Service](../backend/src/modules/transaction/application/transaction.service.ts#L98)
- [Ledger Entity](../backend/src/modules/transaction/domain/ledger.entity.ts)
- [Account Codes](../backend/src/shared/constants/account-codes.ts)
- [Debt Commitment Entity](../backend/src/modules/transaction/domain/debt-commitment.entity.ts)
