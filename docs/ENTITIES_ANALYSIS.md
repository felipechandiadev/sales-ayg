# Análisis de Estructura de Entidades TypeORM

**Generado:** 2026-03-25  
**Ubicación:** `/backend/src/modules/`

---

## 📋 Resumen Ejecutivo

### Módulos con Entidades (15 total)

| Módulo | Tipo | Entidades | Descripción |
|--------|------|-----------|-------------|
| **accounting** | Core | Account, JournalEntry | Plan de cuentas y asientos contables |
| **person** | Core | Person | Información de contacto y cuentas bancarias |
| **user** | Core | User | Usuarios del sistema (ADMIN, SELLER) |
| **company** | Core | Company | Información legal de la empresa |
| **customer** | Profile | Customer | Clientes con límites de crédito |
| **seller** | Profile | Seller | Vendedores con comisiones |
| **product** | Catalog | Product | Catálogo de productos |
| **category** | Catalog | Category | Categorías (jerárquicas) |
| **unit** | Catalog | Unit | Unidades de medida con conversión |
| **transaction** | Business | Transaction, Ledger, DebtCommitment | Transacciones y compromiso de deuda |
| **media** | Utility | Media | Archivos (Cloudflare R2 / Local) |
| **notification** | Utility | Notification | Notificaciones multicanal |
| **payments** | Utility | Payment | Registro de pagos |
| **auth** | Support | *(nur interface)* | Autenticación (sin entidad) |
| **regions** | Support | *(enum only)* | Regiones (solo enums compartidos) |

---

## 🔍 Entidades Principales Solicitadas

### Jerarquía de Relaciones Core

```
Person
  ├─→ User (ManyToOne, optional)
  │    ├─→ Seller (OneToOne)
  │    ├─→ Customer (as assignedSeller, optional)
  │    └─→ Notification (OneToMany)
  └─→ Customer (OneToOne, mismo ID)
             └─→ Transaction (ManyToOne)

Company
  └─→ bankAccounts (JSON, PersonBankAccount[])

Seller
  ├─← User (OneToOne)
  └─→ Customer (as assignedSeller, optional)

Product
  ├─→ Unit (ManyToOne, required)
  └─→ Category (ManyToOne, optional)

Category
  ├─→ Parent Category (ManyToOne, self-referential)
  ├─← Children (OneToMany)
  └─← Products (OneToMany)

Unit
  ├─→ Base Unit (ManyToOne, self-referential)
  ├─← Derived Units (OneToMany)
  └─← Products (OneToMany)

Transaction
  ├─→ Customer (ManyToOne)
  ├─→ User (ManyToOne)
  ├─← Ledger entries (OneToMany)
  ├─← DebtCommitments (OneToMany)
  └─→ Related Transaction (ManyToOne, optional)

Account
  └─← JournalEntry (OneToMany)
```

---

## 📊 Detalle de Entidades Solicitadas

### 1. **Company** 🏢
```typescript
// Archivo: /backend/src/modules/company/domain/company.entity.ts
// Tabla: companies

export class Company {
  id: UUID;
  razonSocial: string;               // Nombre legal (255 chars)
  rut: string;                       // Único, 15 chars
  giro?: string;                     // Sector económico
  direccionLegal: string;            // Dirección obligatoria
  telefono?: string;                 // 50 chars
  emailCorporativo?: string;         // 100 chars
  bankAccounts?: PersonBankAccount[]; // JSON
  logoUrl?: string;
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 2. **Person** 👤
```typescript
// Archivo: /backend/src/modules/person/domain/person.entity.ts
// Tabla: persons

export enum PersonType { NATURAL, COMPANY }
export enum DocumentType { RUN, RUT, PASSPORT, OTHER }

export interface PersonBankAccount {
  accountKey?: string;
  bankName: BankName;
  accountType: AccountTypeName;
  accountNumber: string;
  accountHolderName?: string;
  isPrimary?: boolean;
  notes?: string;
  currentBalance?: number;
}

export class Person {
  id: UUID;
  type: PersonType;                  // NATURAL | COMPANY
  firstName?: string;                // 100 chars
  lastName?: string;                 // 100 chars
  businessName?: string;             // 255 chars
  documentType?: DocumentType;       // RUN, RUT, PASSPORT, OTHER
  documentNumber?: string;           // Único, 50 chars
  email?: string;                    // 255 chars
  phone?: string;                    // 50 chars
  address?: string;
  region?: RegionEnum;
  commune?: string;                  // 100 chars
  bankAccounts?: PersonBankAccount[]; // JSON
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 3. **User** 👨‍💻
```typescript
// Archivo: /backend/src/modules/user/domain/user.entity.ts
// Tabla: users

export enum UserRole { ADMIN, SELLER }

export class User {
  id: UUID;
  userName: string;
  pass: string;                      // Password
  mail: string;                      // Email
  rol: UserRole;                     // ADMIN | SELLER
  person?: Person;                   // ManyToOne, optional
  deletedAt?: Date;
}
```

### 4. **Customer** 🛍️
```typescript
// Archivo: /backend/src/modules/customer/domain/customer.entity.ts
// Tabla: customers
// Relación: OneToOne con Person (mismo ID)

export class Customer {
  id: UUID;                          // Mismo que Person
  person: Person;                    // OneToOne, eager
  creditLimit: Decimal(12,2);        // Máximo crédito permitido
  currentBalance: Decimal(12,2);     // Deuda actual
  paymentTermsDays: number;          // Plazo (ej: 15, 30 días)
  assignedSeller?: User;             // Vendedor asignado
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 5. **Seller** 💼
```typescript
// Archivo: /backend/src/modules/seller/domain/seller.entity.ts
// Tabla: sellers

export class Seller {
  id: UUID;
  user: User;                        // OneToOne, required
  commissionPercentage: Decimal(5,2); // 0.00-100.00%
  commissionHistory?: Record<string, any>[]; // JSON
  timestamps: { createdAt, updatedAt };
}
```

### 6. **Product** 📦
```typescript
// Archivo: /backend/src/modules/product/domain/product.entity.ts
// Tabla: products

export class Product {
  id: UUID;
  name: string;                      // 255 chars, unique
  description?: string;
  sku?: string;                      // 50 chars, unique, auto-generated
  price?: Decimal(12,2);
  unitId: UUID;                      // Requerido
  unit: Unit;                        // ManyToOne, eager
  categoryId?: UUID;
  category?: Category;               // ManyToOne, nullable
  imageUrl?: string;                 // Cloudflare R2 URL
  imageKey?: string;                 // Nombre en bucket
  barcode?: string;                  // 100 chars, unique
  active: boolean;                   // default: true
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 7. **Category** 🏷️
```typescript
// Archivo: /backend/src/modules/category/domain/category.entity.ts
// Tabla: categories
// Relación: Self-referential (hierarchical)

export class Category {
  id: UUID;
  name: string;                      // 255 chars, unique
  description?: string;
  imagePath?: string;
  isActive: boolean;                 // default: true
  parentId?: UUID;                   // Para jerarquía
  parent?: Category;                 // ManyToOne (self-ref)
  children?: Category[];             // OneToMany (self-ref)
  products?: Product[];              // OneToMany
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 8. **Unit** ⚖️
```typescript
// Archivo: /backend/src/modules/unit/domain/unit.entity.ts
// Tabla: units
// Relación: Self-referential (derivadas de base)

export enum UnitDimension { MASS, VOLUME, COUNT }

export class Unit {
  id: UUID;
  name: string;                      // 100 chars (ej: "Saco 25kg")
  symbol: string;                    // 10 chars, unique (ej: "sk25")
  dimension: UnitDimension;          // MASS | VOLUME | COUNT
  conversionFactor: Decimal(18,9);   // Factor a unidad base
  allowDecimals: boolean;            // Permite fracciones
  isBase: boolean;                   // Es unidad de referencia
  baseUnitId?: UUID;                 // Unidad base
  baseUnit?: Unit;                   // ManyToOne (self-ref)
  derivedUnits: Unit[];              // OneToMany (self-ref)
  products: Product[];               // OneToMany
  active: boolean;                   // default: true
  timestamps: { createdAt, updatedAt, deletedAt };
}
```

### 9. **Account** 📑
```typescript
// Archivo: /backend/src/modules/accounting/domain/account.entity.ts
// Tabla: accounts

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
export type BalanceType = 'DEBIT' | 'CREDIT';

export class Account {
  id: UUID;
  code: string;                      // 20 chars (ej: "1.1.01")
  name: string;                      // 100 chars
  type: AccountType;                 // Tipo de cuenta
  normalBalance: BalanceType;        // DEBIT | CREDIT
  balance: Decimal(12,2);            // Saldo actual
  journalEntries?: JournalEntry[];   // OneToMany
  timestamps: { createdAt, deletedAt };
}
```

---

## 🔗 Flujos de Relaciones Principales

### Flujo de Cliente
```
Person (contacto)
  ↓
User (acceso)
  ↓
Customer (profile + crédito)
  ↓
Transaction (operaciones comerciales)
```

### Flujo de Vendedor
```
Person (contacto)
  ↓
User (acceso)
  ↓
Seller (comisiones)
  ↓
Customer.assignedSeller (asignación)
```

### Flujo de Transacciones
```
Transaction (documento)
  ├→ Ledger (asientos contables)
  │   └→ accountCode (referencia Plan de Cuentas)
  ├→ DebtCommitment (compromisos de deuda)
  │   └→ dueDate (vencimiento)
  └→ Metadata (items, notas, referencia)
```

### Flujo de Catálogo
```
Category (jerarquía)
  ↓
Product (item)
  ├→ Unit (medida)
  │   └→ baseUnit (conversión)
  └→ category (clasificación)
```

---

## 📌 Características Clave por Entidad

| Entidad | Características |
|---------|-----------------|
| **Person** | ✓ JSON bankAccounts<br>✓ self-referential (no en código)<br>✓ soft delete<br>✓ documento único |
| **User** | ✓ roles (ADMIN, SELLER)<br>✓ linked to Person<br>✓ soft delete |
| **Customer** | ✓ decimal precision (12,2)<br>✓ credit limit + balance<br>✓ OneToOne con Person (mismo ID)<br>✓ assigned seller |
| **Seller** | ✓ commission tracking<br>✓ OneToOne con User<br>✓ JSON commissionHistory |
| **Product** | ✓ Cloudflare R2 support<br>✓ barcode (unique)<br>✓ SKU auto-generated<br>✓ eager loading Unit |
| **Category** | ✓ hierarchical (self-referential)<br>✓ imagePath |
| **Unit** | ✓ conversion factors<br>✓ self-referential (base/derived)<br>✓ dimension enum |
| **Account** | ✓ chart of accounts<br>✓ 5 tipos contables<br>✓ debit/credit balance |
| **Transaction** | ✓ document numbering (PREFIX-000001)<br>✓ metadata JSON (items, refs)<br>✓ related transactions<br>✓ indices (unique, composite) |
| **DebtCommitment** | ✓ installment tracking<br>✓ status enum<br>✓ payment reference |

---

## 🔄 Enumeraciones Críticas

### Person Enums
- `PersonType`: NATURAL, COMPANY
- `DocumentType`: RUN, RUT, PASSPORT, OTHER
- `BankName`: 16 bancos chilenos
- `AccountTypeName`: 6 tipos de cuentas

### User Enums
- `UserRole`: ADMIN, SELLER

### Unit Enums
- `UnitDimension`: MASS, VOLUME, COUNT

### Transaction Enums (en @shared/enums/transaction.enums)
- `TransactionType`: (SALE, PURCHASE, PAYMENT, DEBT_COMMITMENT, etc.)
- `TransactionStatus`: (PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED)
- `PaymentMethod`: (CASH, CHECK, TRANSFER, CARD, etc.)
- `DebtStatus`: (PENDING, PAID, CANCELLED)

### Account Enums
- `AccountType`: ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
- `BalanceType`: DEBIT, CREDIT

---

## 📂 Estructura de Directorios

```
backend/src/modules/
├── accounting/
│   └── domain/
│       ├── account.entity.ts       ← Chart of Accounts
│       └── journal-entry.entity.ts
├── person/
│   └── domain/
│       └── person.entity.ts        ← Person (NATURAL|COMPANY)
├── user/
│   └── domain/
│       └── user.entity.ts          ← System Users
├── company/
│   └── domain/
│       └── company.entity.ts       ← Legal Company Info
├── customer/
│   └── domain/
│       └── customer.entity.ts      ← Customer Profiles
├── seller/
│   └── domain/
│       └── seller.entity.ts        ← Seller Profiles
├── product/
│   └── domain/
│       └── product.entity.ts
├── category/
│   └── domain/
│       └── category.entity.ts
├── unit/
│   └── domain/
│       └── unit.entity.ts
├── transaction/
│   └── domain/
│       ├── transaction.entity.ts
│       ├── ledger.entity.ts
│       └── debt-commitment.entity.ts
├── media/
│   └── domain/
│       └── media.entity.ts
├── notification/
│   └── domain/
│       └── notification.entity.ts
└── ... (otros módulos)
```

---

## 🔐 Cascadas de Eliminación (DELETE)

| Entidad | Relación | Comportamiento |
|---------|----------|----------------|
| Customer | Person (OneToOne) | CASCADE ← Elimina Person |
| Customer | User (assignedSeller) | SET NULL |
| Seller | User (OneToOne) | CASCADE ← Elimina User |
| User | Person (ManyToOne) | SET NULL |
| Product | Unit (ManyToOne) | RESTRICT ← No permite eliminar Unit |
| Product | Category (ManyToOne) | SET NULL |
| Category | Parent (ManyToOne) | SET NULL |
| Unit | BaseUnit (ManyToOne) | RESTRICT |
| Transaction | (no cascade) | - |
| Ledger | Transaction (ManyToOne) | - (no defined) |
| DebtCommitment | Transaction (ManyToOne) | - (no defined) |

---

## 💾 Tipos de Almacenamiento de Datos Especiales

### JSON Columns
- `Person.bankAccounts`: PersonBankAccount[]
- `Company.bankAccounts`: PersonBankAccount[]
- `Product.imageUrl`: String (stored as URL)
- `Seller.commissionHistory`: Record<string, any>[]
- `Transaction.metadata`: Complex object (items[], netAmount, taxAmount, notes, reason, etc.)
- `Media.metadata`: Record<string, any>
- `Notification.channels`: { web, mobile, email }
- `Notification.metadata`: Record<string, any>

### Decimal Precision (PostgreSQL)
```typescript
// Pattern: Decimal(precision, scale)
creditLimit: Decimal(12, 2)  // -999,999,999.99 to 999,999,999.99
amount: Decimal(15, 2)       // ±999,999,999,999.99
conversionFactor: Decimal(18, 9) // Máxima precisión
```

### Soft Delete
Todas las entidades excepto Account y JournalEntry incluyen:
```typescript
@DeleteDateColumn()
deletedAt?: Date;
```

---

## 🔍 Índices y Unicidad

### Unique Constraints
- `Person.documentNumber` (unique, indexed)
- `Company.rut` (unique)
- `Product.name` (unique)
- `Product.sku` (unique)
- `Product.barcode` (unique)
- `Category.name` (unique)
- `Unit.symbol` (unique)
- `Transaction.documentNumber` (unique, indexed)

### Composite Indices
```sql
idx_transaction_document    -- (documentNumber)
idx_transaction_customer    -- (customerId)
idx_transaction_type        -- (type)
idx_ledger_account         -- (accountCode)
idx_ledger_transaction     -- (transactionId)
idx_ledger_customer        -- (customerId)
idx_debt_status            -- (status)
idx_debt_due_date          -- (dueDate)
```

---

## 📄 Documentación Generada

Se ha creado `/doc/ENTITIES_STRUCTURE.ts` como referencia importable:

```typescript
import {
  MODULES_WITH_ENTITIES,
  ENTITY_DEFINITIONS,
  RELATIONSHIPS_GRAPH,
  DEPENDENCY_TREE,
  REQUESTED_ENTITIES_QUICK_REF,
  getEntityInfo,
} from '@/doc/ENTITIES_STRUCTURE';

// Uso
const customerInfo = getEntityInfo('Customer');
console.log(customerInfo.tableName); // 'customers'
```

---

## 📚 Referencias Locales

1. **Documentación existente:**
   - `/doc/ENTITIES.md` - Entities documentation (legacy)
   - `/doc/BACKEND_SERVICES.md` - Service documentation

2. **Archivos de configuración:**
   - `backend/src/shared/enums/transaction.enums` - Transaction enums
   - `backend/src/shared/enums/regions.enum` - Region enums

3. **Consultas útiles:**
   - Ver `/doc/ENTITIES_STRUCTURE.ts` para importar definiciones
   - Ver este documento para relaciones visuales

---

## ✅ Checklist de Validación

- [x] 15 módulos identificados
- [x] 18 entidades totales mapeadas
- [x] Todas las entidades solicitadas documentadas
- [x] Relaciones entre entidades catalogadas
- [x] Enumeraciones críticas listadas
- [x] Cascadas de eliminación documentadas
- [x] Índices y unicidad documentados
- [x] Archivo TypeScript importable creado
