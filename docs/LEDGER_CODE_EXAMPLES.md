# 💻 Ejemplos de Código - Consultas y Operaciones en Ledger

## 1. Crear una SALE Completa

### Paso 1: Definir el DTO

```typescript
// backend/src/modules/transaction/application/dto/create-sale.dto.ts

const saleDto: CreateSaleDto = {
    customerId: '550e8400-e29b-41d4-a716-446655440000', // Supermercado Don Bosco
    userId: '550e8400-e29b-41d4-a716-446655440001',     // Vendedor José
    amount: 11900,                                        // Total con IVA
    paymentTerms: [
        {
            dueDate: '2026-04-01',
            amount: 5000,
            paymentMethod: PaymentMethod.CASH,
            metadata: { bank: null },
        },
        {
            dueDate: '2026-05-01',
            amount: 6900,
            paymentMethod: PaymentMethod.CHECK,
            metadata: { checkNumber: 'CH-001234', bank: 'Banco Estado' },
        },
    ],
    metadata: {
        netAmount: 10000,
        taxAmount: 1900,
    },
};
```

### Paso 2: Llamar el Endpoint

```typescript
// Desde el frontend o Postman/Thunder Client

POST /transactions/sale
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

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
            "metadata": { "checkNumber": "CH-001234", "bank": "Banco Estado" }
        }
    ],
    "metadata": {
        "netAmount": 10000,
        "taxAmount": 1900
    }
}
```

### Paso 3: Response (201 Created)

```json
{
    "data": {
        "id": "12345678-1234-1234-1234-123456789012",
        "documentNumber": "VTA-000001",
        "type": "SALE",
        "status": "PENDING",
        "customerId": "550e8400-e29b-41d4-a716-446655440000",
        "userId": "550e8400-e29b-41d4-a716-446655440001",
        "amount": 11900,
        "metadata": {
            "netAmount": 10000,
            "taxAmount": 1900
        },
        "createdAt": "2026-03-26T15:30:00.000Z",
        "updatedAt": "2026-03-26T15:30:00.000Z"
    },
    "timestamp": "2026-03-26T15:30:00Z"
}
```

### Paso 4: Base de Datos Resultante

```sql
-- TRANSACTIONS Table
INSERT INTO transactions (
    id, documentNumber, type, status, customerId, userId, amount, createdAt
) VALUES (
    '12345678-1234-1234-1234-123456789012',
    'VTA-000001',
    'SALE',
    'PENDING',
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400-e29b-41d4-a716-446655440001',
    11900,
    NOW()
);

-- DEBT_COMMITMENTS Table
INSERT INTO debt_commitments (
    id, transactionId, dueDate, amount, status, paymentMethod, referenceNumber, createdAt
) VALUES
    ('aaaa1111-aaaa-aaaa-aaaa-111111111111', 
     '12345678-1234-1234-1234-123456789012',
     '2026-04-01', 5000, 'PENDING', 'CASH', NULL, NOW()),
    ('bbbb2222-bbbb-bbbb-bbbb-222222222222',
     '12345678-1234-1234-1234-123456789012',
     '2026-05-01', 6900, 'PENDING', 'CHECK', 'CH-001234', NOW());

-- LEDGER Table
INSERT INTO ledger (
    id, accountCode, debit, credit, transactionId, customerId, description, createdAt
) VALUES
    -- Entry 1: Ventas
    ('cccc3333-cccc-cccc-cccc-333333333333',
     '4.1.01', 0, 10000, '12345678-1234-1234-1234-123456789012',
     '550e8400-e29b-41d4-a716-446655440000',
     'Venta VTA-000001', NOW()),
    -- Entry 2: IVA
    ('dddd4444-dddd-dddd-dddd-444444444444',
     '2.1.01', 0, 1900, '12345678-1234-1234-1234-123456789012', NULL,
     'IVA Venta VTA-000001', NOW()),
    -- Entry 3: CxC (Cash)
    ('eeee5555-eeee-eeee-eeee-555555555555',
     '1.1.01', 5000, 0, '12345678-1234-1234-1234-123456789012',
     '550e8400-e29b-41d4-a716-446655440000',
     'Cta. Cte. VTA-000001 - Vence 2026-04-01', NOW()),
    -- Entry 4: Cheques (Check)
    ('ffff6666-ffff-ffff-ffff-666666666666',
     '1.1.04', 6900, 0, '12345678-1234-1234-1234-123456789012',
     '550e8400-e29b-41d4-a716-446655440000',
     'Cta. Cte. VTA-000001 - Vence 2026-05-01', NOW());

-- CUSTOMERS Table (saldo actualizado)
UPDATE customers 
SET currentBalance = currentBalance + 11900
WHERE id = '550e8400-e29b-41d4-a716-446655440000';
```

---

## 2. Consultar Asientos de una Venta

### Opción 1: Obtener por Transaction ID

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

async getLedgerByTransaction(transactionId: string): Promise<Ledger[]> {
    return this.ledgerRepo.find({
        where: { transactionId },
        order: { createdAt: 'ASC' }
    });
}

// Uso
const entries = await transactionService.getLedgerByTransaction('12345678-1234-1234-1234-123456789012');

// Resultado
[
    {
        id: 'cccc3333-cccc-cccc-cccc-333333333333',
        accountCode: '4.1.01',
        debit: 0,
        credit: 10000,
        transactionId: '12345678-1234-1234-1234-123456789012',
        description: 'Venta VTA-000001',
        createdAt: '2026-03-26T15:30:00.000Z'
    },
    {
        id: 'dddd4444-dddd-dddd-dddd-444444444444',
        accountCode: '2.1.01',
        debit: 0,
        credit: 1900,
        transactionId: '12345678-1234-1234-1234-123456789012',
        description: 'IVA Venta VTA-000001',
        createdAt: '2026-03-26T15:30:00.000Z'
    },
    {
        id: 'eeee5555-eeee-eeee-eeee-555555555555',
        accountCode: '1.1.01',
        debit: 5000,
        credit: 0,
        transactionId: '12345678-1234-1234-1234-123456789012',
        description: 'Cta. Cte. VTA-000001 - Vence 2026-04-01',
        createdAt: '2026-03-26T15:30:00.000Z'
    },
    {
        id: 'ffff6666-ffff-ffff-ffff-666666666666',
        accountCode: '1.1.04',
        debit: 6900,
        credit: 0,
        transactionId: '12345678-1234-1234-1234-123456789012',
        description: 'Cta. Cte. VTA-000001 - Vence 2026-05-01',
        createdAt: '2026-03-26T15:30:00.000Z'
    }
]
```

### Opción 2: Query SQL Directa

```sql
SELECT * FROM ledger
WHERE transactionId = '12345678-1234-1234-1234-123456789012'
ORDER BY createdAt ASC;

-- Resultado
-- id                                    | accountCode | debit | credit | transactionId                 | customerId                   | description                        | createdAt
-- cccc3333-cccc-cccc-cccc-333333333333 | 4.1.01      | 0     | 10000  | 12345678-1234-1234-1234-... | 550e8400-e29b-41d4-a716-... | Venta VTA-000001                  | 2026-03-26 15:30:00
-- dddd4444-dddd-dddd-dddd-444444444444 | 2.1.01      | 0     | 1900   | 12345678-1234-1234-1234-... | NULL                         | IVA Venta VTA-000001              | 2026-03-26 15:30:00
-- eeee5555-eeee-eeee-eeee-555555555555 | 1.1.01      | 5000  | 0      | 12345678-1234-1234-1234-... | 550e8400-e29b-41d4-a716-... | Cta. Cte. VTA-000001 - Vence ...  | 2026-03-26 15:30:00
-- ffff6666-ffff-ffff-ffff-666666666666 | 1.1.04      | 6900  | 0      | 12345678-1234-1234-1234-... | 550e8400-e29b-41d4-a716-... | Cta. Cte. VTA-000001 - Vence ...  | 2026-03-26 15:30:00
```

---

## 3. Validar Doble Partida (Debits = Credits)

### Implementación TypeScript

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

/**
 * Valida que una transacción cumpla con doble partida
 * (Total Débitos = Total Créditos)
 */
async validateDoubleEntry(transactionId: string): Promise<{
    isValid: boolean;
    totalDebit: number;
    totalCredit: number;
    entries: Ledger[];
}> {
    const entries = await this.ledgerRepo.find({
        where: { transactionId }
    });

    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);

    return {
        isValid: totalDebit === totalCredit,
        totalDebit,
        totalCredit,
        entries
    };
}

// Uso
const validation = await transactionService.validateDoubleEntry('12345678-1234-1234-1234-123456789012');

// Resultado
{
    isValid: true,
    totalDebit: 11900,
    totalCredit: 11900,
    entries: [
        { accountCode: '4.1.01', debit: 0, credit: 10000, ... },
        { accountCode: '2.1.01', debit: 0, credit: 1900, ... },
        { accountCode: '1.1.01', debit: 5000, credit: 0, ... },
        { accountCode: '1.1.04', debit: 6900, credit: 0, ... }
    ]
}
```

### Caso de Error (No validado)

```typescript
// Supongamos que hub error y solo se guardaron 3 de 4 asientos

const validation = await transactionService.validateDoubleEntry('bad-transaction-id');

// Resultado - ❌ NO validada
{
    isValid: false,
    totalDebit: 5000,         // Solo una cuenta por cobrar
    totalCredit: 11900,       // Ventas + Cheques + IVA
    entries: [ /* 3 entries */ ]
    
    // ⚠️  Problema: Débitos ≠ Créditos
    // Esto indica corrupción de datos o error en la transacción
}
```

---

## 4. Obtener Balance de una Cuenta

### Implementación

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

/**
 * Calcula el balance de una cuenta del plan de cuentas
 * Para cuentas de ACTIVO: Débito - Crédito
 * Para cuentas de PASIVO/INGRESO: Crédito - Débito
 */
async getAccountBalance(
    accountCode: string,
    options?: { customerId?: string; endDate?: Date }
): Promise<{
    accountCode: string;
    accountName: string;
    totalDebit: number;
    totalCredit: number;
    balance: number;
    balanceType: 'DEBIT' | 'CREDIT';
    entries: Ledger[];
}> {
    const query = this.ledgerRepo
        .createQueryBuilder('l')
        .where('l.accountCode = :accountCode', { accountCode });

    if (options?.customerId) {
        query.andWhere('l.customerId = :customerId', { customerId: options.customerId });
    }

    if (options?.endDate) {
        query.andWhere('l.createdAt <= :endDate', { endDate: options.endDate });
    }

    const entries = await query.orderBy('l.createdAt', 'ASC').getMany();

    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);

    // Determinar tipo de cuenta y cálculo de balance
    let balance: number;
    let balanceType: 'DEBIT' | 'CREDIT';

    if (['1.1.01', '1.1.02', '1.1.03', '1.1.04'].includes(accountCode)) {
        // ACTIVOS: normal deudor
        balance = totalDebit - totalCredit;
        balanceType = 'DEBIT';
    } else {
        // PASIVOS/INGRESOS: normal acreedor
        balance = totalCredit - totalDebit;
        balanceType = 'CREDIT';
    }

    return {
        accountCode,
        accountName: AccountNames[accountCode] || 'Unkn',
        totalDebit,
        totalCredit,
        balance: Math.abs(balance),
        balanceType,
        entries
    };
}

// Uso
const balance = await transactionService.getAccountBalance('1.1.01');

// Resultado
{
    accountCode: '1.1.01',
    accountName: 'Cuentas por Cobrar',
    totalDebit: 15000,      // Dos ventas a crédito
    totalCredit: 5000,      // Un pago recibido
    balance: 10000,         // Lo que los clientes deben
    balanceType: 'DEBIT',
    entries: [ /* 3 entries */ ]
}
```

### Por Cliente Específico

```typescript
// Obtener CxC específicamente del cliente Supermercado Don Bosco
const balance = await transactionService.getAccountBalance(
    '1.1.01',
    { customerId: '550e8400-e29b-41d4-a716-446655440000' }
);

// Resultado
{
    accountCode: '1.1.01',
    accountName: 'Cuentas por Cobrar',
    totalDebit: 5000,       // Solo su primer término
    totalCredit: 0,         // No ha pagado nada
    balance: 5000,          // Debe 5000
    balanceType: 'DEBIT',
    entries: [
        {
            id: 'eeee5555-eeee-eeee-eeee-555555555555',
            accountCode: '1.1.01',
            debit: 5000,
            credit: 0,
            description: 'Cta. Cte. VTA-000001 - Vence 2026-04-01'
        }
    ]
}
```

---

## 5. General Ledger (GL) Completo

### Implementación

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

/**
 * Obtiene el Libro Mayor (General Ledger)
 * Listado de TODOS los asientos de todas las transacciones
 */
async getGeneralLedger(options?: {
    accountCode?: string;
    startDate?: Date;
    endDate?: Date;
    customerId?: string;
    limit?: number;
    offset?: number;
}): Promise<{
    entries: Ledger[];
    total: number;
    summary: {
        totalDebit: number;
        totalCredit: number;
        accounts: Array<{
            accountCode: string;
            accountName: string;
            debit: number;
            credit: number;
            balance: number;
        }>;
    };
}> {
    let query = this.ledgerRepo
        .createQueryBuilder('l')
        .relations('transaction');

    if (options?.accountCode) {
        query = query.where('l.accountCode = :accountCode', { accountCode: options.accountCode });
    }

    if (options?.customerId) {
        query = query.andWhere('l.customerId = :customerId', { customerId: options.customerId });
    }

    if (options?.startDate) {
        query = query.andWhere('l.createdAt >= :startDate', { startDate: options.startDate });
    }

    if (options?.endDate) {
        query = query.andWhere('l.createdAt <= :endDate', { endDate: options.endDate });
    }

    const total = await query.getCount();

    const entries = await query
        .orderBy('l.createdAt', 'ASC')
        .limit(options?.limit ?? 100)
        .offset(options?.offset ?? 0)
        .getMany();

    // Calcular resumen
    const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
    const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);

    // Agrupar por cuenta
    const accountsByCode = entries.reduce((acc, entry) => {
        if (!acc[entry.accountCode]) {
            acc[entry.accountCode] = {
                accountCode: entry.accountCode,
                accountName: AccountNames[entry.accountCode] || 'Unknown',
                debit: 0,
                credit: 0
            };
        }
        acc[entry.accountCode].debit += entry.debit;
        acc[entry.accountCode].credit += entry.credit;
        return acc;
    }, {} as Record<string, any>);

    // Calcular balance por cuenta
    const accounts = Object.values(accountsByCode).map((acc: any) => ({
        ...acc,
        balance: acc.debit - acc.credit
    }));

    return {
        entries,
        total,
        summary: {
            totalDebit,
            totalCredit,
            accounts
        }
    };
}

// Uso 1: GL completo
const gl = await transactionService.getGeneralLedger();

// Uso 2: GL por período
const glMarch = await transactionService.getGeneralLedger({
    startDate: new Date('2026-03-01'),
    endDate: new Date('2026-03-31')
});

// Uso 3: GL solo CxC de un cliente
const glCustomer = await transactionService.getGeneralLedger({
    accountCode: '1.1.01',
    customerId: '550e8400-e29b-41d4-a716-446655440000'
});

// Resultado
{
    entries: [ /* 50 asientos */ ],
    total: 50,
    summary: {
        totalDebit: 45000,
        totalCredit: 45000,
        accounts: [
            {
                accountCode: '1.1.01',
                accountName: 'Cuentas por Cobrar',
                debit: 20000,
                credit: 5000,
                balance: 15000
            },
            {
                accountCode: '1.1.04',
                accountName: 'Cheques por Cobrar',
                debit: 10000,
                credit: 2500,
                balance: 7500
            },
            {
                accountCode: '2.1.01',
                accountName: 'IVA Débito Fiscal',
                debit: 0,
                credit: 3800,
                balance: -3800
            },
            {
                accountCode: '4.1.01',
                accountName: 'Ventas',
                debit: 0,
                credit: 20000,
                balance: -20000
            }
        ]
    }
}
```

---

## 6. Trial Balance (Balance de Comprobación)

### Implementación

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

/**
 * Balance de Comprobación
 * Valida que total débitos = total créditos
 */
async getTrialBalance(options?: {
    startDate?: Date;
    endDate?: Date;
}): Promise<{
    isBalanced: boolean;
    totalDebit: number;
    totalCredit: number;
    difference: number;
    accounts: Array<{
        accountCode: string;
        accountName: string;
        debit: number;
        credit: number;
    }>;
}> {
    let query = this.ledgerRepo.createQueryBuilder('l');

    if (options?.startDate) {
        query = query.where('l.createdAt >= :startDate', { startDate: options.startDate });
    }

    if (options?.endDate) {
        query = query.andWhere('l.createdAt <= :endDate', { endDate: options.endDate });
    }

    const entries = await query.getMany();

    // Agrupar por cuenta
    const accountsByCode = entries.reduce((acc, entry) => {
        if (!acc[entry.accountCode]) {
            acc[entry.accountCode] = {
                accountCode: entry.accountCode,
                accountName: AccountNames[entry.accountCode] || 'Unknown',
                debit: 0,
                credit: 0
            };
        }
        acc[entry.accountCode].debit += entry.debit;
        acc[entry.accountCode].credit += entry.credit;
        return acc;
    }, {} as Record<string, any>);

    const accounts = Object.values(accountsByCode);

    const totalDebit = accounts.reduce((sum, acc: any) => sum + acc.debit, 0);
    const totalCredit = accounts.reduce((sum, acc: any) => sum + acc.credit, 0);
    const difference = Math.abs(totalDebit - totalCredit);

    return {
        isBalanced: difference < 0.01, // Permite redondeo
        totalDebit,
        totalCredit,
        difference,
        accounts: accounts as any
    };
}

// Uso
const trialBalance = await transactionService.getTrialBalance({
    startDate: new Date('2026-03-01'),
    endDate: new Date('2026-03-31')
});

// Resultado ✅ BALANCEADO
{
    isBalanced: true,
    totalDebit: 45000,
    totalCredit: 45000,
    difference: 0,
    accounts: [
        { accountCode: '1.1.01', accountName: 'Cuentas por Cobrar', debit: 20000, credit: 5000 },
        { accountCode: '1.1.04', accountName: 'Cheques por Cobrar', debit: 10000, credit: 2500 },
        { accountCode: '2.1.01', accountName: 'IVA Débito Fiscal', debit: 0, credit: 3800 },
        { accountCode: '4.1.01', accountName: 'Ventas', debit: 0, credit: 20000 }
    ]
}

// Resultado ❌ NO BALANCEADO (Sería error)
{
    isBalanced: false,
    totalDebit: 45000,
    totalCredit: 44000,
    difference: 1000,
    accounts: [ /* ... */ ]
}
```

---

## 7. Estado de Cuenta de Cliente

### Implementación

```typescript
// backend/src/modules/transaction/application/transaction.service.ts

/**
 * Estado de cuenta de un cliente
 * Muestra todos los movimientos y el saldo
 */
async getCustomerStatement(customerId: string): Promise<{
    customer: Customer;
    currentBalance: number;
    movements: Array<{
        date: Date;
        documentNumber: string;
        type: TransactionType;
        description: string;
        debit: number;
        credit: number;
        balance: number;
    }>;
}> {
    const customer = await this.customerRepo.findOne({
        where: { id: customerId }
    });

    if (!customer) {
        throw new NotFoundException('Cliente no encontrado');
    }

    // Obtener todos los asientos del cliente
    const entries = await this.ledgerRepo.find({
        where: { customerId },
        relations: ['transaction'],
        order: { createdAt: 'ASC' }
    });

    // Construir estado de cuenta con balance corrido
    let runningBalance = 0;
    const movements = entries.map(entry => {
        const isDebit = entry.debit > 0;
        const amount = isDebit ? entry.debit : entry.credit;

        runningBalance = isDebit ? runningBalance + amount : runningBalance - amount;

        return {
            date: entry.createdAt,
            documentNumber: entry.transaction?.documentNumber || 'N/A',
            type: entry.transaction?.type || TransactionType.SALE,
            description: entry.description || '',
            debit: entry.debit,
            credit: entry.credit,
            balance: runningBalance
        };
    });

    return {
        customer,
        currentBalance: runningBalance,
        movements
    };
}

// Uso
const statement = await transactionService.getCustomerStatement('550e8400-e29b-41d4-a716-446655440000');

// Resultado
{
    customer: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Supermercado Don Bosco',
        email: 'contacto@donbosco.cl',
        currentBalance: 11900
    },
    currentBalance: 11900,
    movements: [
        {
            date: '2026-03-26T15:30:00.000Z',
            documentNumber: 'VTA-000001',
            type: 'SALE',
            description: 'Cta. Cte. VTA-000001 - Vence 2026-04-01',
            debit: 5000,
            credit: 0,
            balance: 5000
        },
        {
            date: '2026-03-26T15:30:00.000Z',
            documentNumber: 'VTA-000001',
            type: 'SALE',
            description: 'Cta. Cte. VTA-000001 - Vence 2026-05-01',
            debit: 6900,
            credit: 0,
            balance: 11900       // Balance final
        }
    ]
}
```

---

## 8. Cuando se Recibe el Pago

### Flow Completo

```typescript
// Paso 1: El cliente paga $5,000 en efectivo

const paymentDto: CreatePaymentDto = {
    customerId: '550e8400-e29b-41d4-a716-446655440000',
    userId: '550e8400-e29b-41d4-a716-446655440001',
    debtCommitmentId: 'aaaa1111-aaaa-aaaa-aaaa-111111111111',  // Primer término de VTA-000001
    amount: 5000,
    paymentMethod: PaymentMethod.CASH,
    metadata: { notes: 'Pago en efectivo' }
};

// Paso 2: Llamar createPayment()
const paymentResponse = await transactionService.createPayment(paymentDto);

// Paso 3: Se crean 2 nuevos asientos (PAYMENT transaction)

// ASIENTO 1: DB Caja Vendedores
// ASIENTO 2: CR Cuentas por Cobrar

// RESULTADO EN LEDGER

// Original (VTA-000001):
// DB Cuentas por Cobrar        5000
// DB Cheques por Cobrar        6900
// CR Ventas                   10000
// CR IVA                       1900

// Luego del Pago (COB-000001):
// DB Caja Vendedores           5000
// CR Cuentas por Cobrar        5000

// BALANCE FINAL DE CUENTAS
// Cuentas por Cobrar:    5000 - 5000 = 0         ✓ Saldo cero (pagado)
// Cheques por Cobrar:    6900                    ✓ Aún pendiente
// Caja Vendedores:       5000                    ✓ Efectivo recibido
// Ventas:              -10000                    ✓ Ingreso registrado
// IVA:                  -1900                    ✓ Pasivo a pagar

console.log('Pago registrado exitosamente');
console.log('Customer balance:', customer.currentBalance); // Aún es 11900
console.log('Debt status:', commitment.status); // PAID
```

---

## 9. Casos de Error

### Error 1: Términos No Cuadran

```typescript
const invalidDto: CreateSaleDto = {
    customerId: 'xxx',
    userId: 'yyy',
    amount: 11900,
    paymentTerms: [
        { dueDate: '2026-04-01', amount: 5000 },
        { dueDate: '2026-05-01', amount: 6500 }  // ❌ 5000 + 6500 = 11500 ≠ 11900
    ]
};

try {
    await transactionService.createSale(invalidDto);
} catch (error) {
    // BadRequestException: "La suma de los términos de pago no coincide con el monto total"
    console.error(error.message);
    // No hay cambios en DB (ROLLBACK automático)
}
```

### Error 2: Cliente No Existe

```typescript
const invalidDto: CreateSaleDto = {
    customerId: '00000000-0000-0000-0000-000000000000',  // ❌ NO existe
    userId: 'valid-uuid',
    amount: 11900,
    paymentTerms: [ /* valid */ ]
};

try {
    await transactionService.createSale(invalidDto);
} catch (error) {
    // NotFoundException: "Cliente no encontrado"
    console.error(error.message);
    // No hay cambios en DB (ROLLBACK automático)
}
```

### Error 3: Pago Duplicado

```typescript
// Primera vez funciona
await transactionService.createPayment(paymentDto);

// Segunda vez falla
try {
    await transactionService.createPayment(paymentDto);  // Mismo commitment
} catch (error) {
    // BadRequestException: "Este compromiso ya fue pagado"
    console.error(error.message);
}
```

---

## 10. Testing

### Unit Test Ejemplo

```typescript
// backend/src/modules/transaction/application/__tests__/transaction.service.spec.ts

describe('TransactionService.createSale', () => {
    let service: TransactionService;
    let customerRepo: Repository<Customer>;
    let transactionRepo: Repository<Transaction>;
    let ledgerRepo: Repository<Ledger>;

    beforeEach(async () => {
        // Setup...
    });

    it('should create sale with 4 ledger entries for 2 payment terms', async () => {
        // Arrange
        const customer = await customerRepo.save({
            name: 'Test Customer',
            currentBalance: 0
        });

        const dto: CreateSaleDto = {
            customerId: customer.id,
            userId: 'test-user-id',
            amount: 11900,
            paymentTerms: [
                { dueDate: '2026-04-01', amount: 5000, paymentMethod: PaymentMethod.CASH },
                { dueDate: '2026-05-01', amount: 6900, paymentMethod: PaymentMethod.CHECK }
            ],
            metadata: { netAmount: 10000, taxAmount: 1900 }
        };

        // Act
        const result = await service.createSale(dto);

        // Assert
        expect(result.documentNumber).toMatch(/^VTA-\d{6}$/);
        expect(result.type).toBe(TransactionType.SALE);
        expect(result.status).toBe(TransactionStatus.PENDING);

        // Verify ledger entries
        const entries = await ledgerRepo.find({
            where: { transactionId: result.id }
        });

        expect(entries).toHaveLength(4);
        expect(entries[0].accountCode).toBe(AccountCodes.SALES);
        expect(entries[0].credit).toBe(10000);
        expect(entries[1].accountCode).toBe(AccountCodes.VAT_PAYABLE);
        expect(entries[1].credit).toBe(1900);
        expect(entries[2].accountCode).toBe(AccountCodes.ACCOUNTS_RECEIVABLE);
        expect(entries[2].debit).toBe(5000);
        expect(entries[3].accountCode).toBe(AccountCodes.CHECKS_RECEIVABLE);
        expect(entries[3].debit).toBe(6900);

        // Verify double entry
        const totalDebit = entries.reduce((sum, e) => sum + e.debit, 0);
        const totalCredit = entries.reduce((sum, e) => sum + e.credit, 0);
        expect(totalDebit).toBe(11900);
        expect(totalCredit).toBe(11900);

        // Verify customer balance updated
        const updatedCustomer = await customerRepo.findOne({ where: { id: customer.id } });
        expect(updatedCustomer!.currentBalance).toBe(11900);
    });

    it('should rollback all changes if payment terms do not sum correctly', async () => {
        // Arrange
        const customer = await customerRepo.save({ name: 'Test Customer', currentBalance: 0 });

        const invalidDto: CreateSaleDto = {
            customerId: customer.id,
            userId: 'test-user-id',
            amount: 11900,
            paymentTerms: [
                { dueDate: '2026-04-01', amount: 5000, paymentMethod: PaymentMethod.CASH },
                { dueDate: '2026-05-01', amount: 6500, paymentMethod: PaymentMethod.CHECK }  // ❌ Wrong
            ]
        };

        // Act & Assert
        await expect(service.createSale(invalidDto))
            .rejects
            .toThrow(BadRequestException);

        // Verify nothing was created
        const entries = await ledgerRepo.find({ where: { transactionId: Not(IsNull()) } });
        expect(entries).toHaveLength(0);

        const updatedCustomer = await customerRepo.findOne({ where: { id: customer.id } });
        expect(updatedCustomer!.currentBalance).toBe(0); // Unchanged
    });
});
```

---

## Resumen Rápido de Métodos

| Método | Propósito | Retorna |
|--------|-----------|---------|
| `createSale()` | Crea venta y asientos | Transaction |
| `getLedgerByTransaction()` | Obtiene asientos de una venta | Ledger[] |
| `validateDoubleEntry()` | Valida Débito=Crédito | { isValid, totalDebit, totalCredit } |
| `getAccountBalance()` | Balance de una cuenta | { accountCode, balance, entries } |
| `getGeneralLedger()` | GL completo | { entries, summary } |
| `getTrialBalance()` | Balance de comprobación | { isBalanced, totalDebit, totalCredit } |
| `getCustomerStatement()` | Estado cuenta cliente | { customer, movements } |
| `createPayment()` | Registra pago | Transaction |
