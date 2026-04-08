/**
 * TYPEORM ENTITIES STRUCTURE ANALYSIS
 * ====================================
 * Complete mapping of all TypeORM entities in /backend/src/modules/
 * Generated: 2026-03-25
 * 
 * This document provides:
 * 1. List of all modules with entity definitions
 * 2. Entity class names and their file locations
 * 3. Primary relationships between entities
 * 4. Key enums and types
 */

// ============================================================================
// 1. MODULES WITH ENTITIES
// ============================================================================

export const MODULES_WITH_ENTITIES = {
  accounting: {
    name: 'Accounting Module',
    description: 'Chart of Accounts and Journal Entries',
    entities: ['Account', 'JournalEntry'],
  },
  auth: {
    name: 'Auth Module',
    description: 'Authentication (interface only, no entity)',
    entities: [],
  },
  category: {
    name: 'Category Module',
    description: 'Product Categories (hierarchical)',
    entities: ['Category'],
  },
  company: {
    name: 'Company Module',
    description: 'Legal company entity and legal information',
    entities: ['Company'],
  },
  customer: {
    name: 'Customer Module',
    description: 'Customer profiles with credit limits and payment terms',
    entities: ['Customer'],
  },
  media: {
    name: 'Media Module',
    description: 'File uploads (Cloudflare R2 or Local storage)',
    entities: ['Media'],
  },
  notification: {
    name: 'Notification Module',
    description: 'User notifications with multi-channel support',
    entities: ['Notification'],
  },
  payments: {
    name: 'Payments Module',
    description: 'Payment records',
    entities: ['Payment'],
  },
  person: {
    name: 'Person Module',
    description: 'Natural persons and companies contact information',
    entities: ['Person'],
  },
  product: {
    name: 'Product Module',
    description: 'Product catalogue with units and categories',
    entities: ['Product'],
  },
  regions: {
    name: 'Regions Module',
    description: 'Regional configuration (domain empty, uses shared enums)',
    entities: [],
  },
  seller: {
    name: 'Seller Module',
    description: 'Seller profiles with commission settings',
    entities: ['Seller'],
  },
  transaction: {
    name: 'Transaction Module',
    description: 'All transaction types: sales, purchases, payments, debt commitments',
    entities: ['Transaction', 'Ledger', 'DebtCommitment'],
  },
  unit: {
    name: 'Unit Module',
    description: 'Units of measurement (Kg, bags, etc.) with conversion',
    entities: ['Unit'],
  },
  user: {
    name: 'User Module',
    description: 'System users with roles (ADMIN, SELLER)',
    entities: ['User'],
  },
} as const;

// ============================================================================
// 2. COMPLETE ENTITY DEFINITIONS WITH FILE PATHS
// ============================================================================

export const ENTITY_DEFINITIONS = {
  // ==================== PERSON-RELATED ====================

  Person: {
    filePath: '/backend/src/modules/person/domain/person.entity.ts',
    tableName: 'persons',
    className: 'Person',
    description: 'Natural persons and company contacts with bank account information',
    primaryKey: 'id (UUID)',
    type: 'CORE_ENTITY',
    relationships: {
      references_from: [
        'User (ManyToOne, nullable)',
        'Customer (OneToOne)',
        'Company (reference in bankAccounts)',
      ],
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'type: PersonType (NATURAL | COMPANY)',
      'firstName: string (100 chars, nullable)',
      'lastName: string (100 chars, nullable)',
      'businessName: string (255 chars, nullable)',
      'documentType: DocumentType (RUN | RUT | PASSPORT | OTHER, nullable)',
      'documentNumber: string (50 chars, unique, nullable)',
      'email: string (255 chars, nullable)',
      'phone: string (50 chars, nullable)',
      'address: text (nullable)',
      'region: RegionEnum (nullable)',
      'commune: string (100 chars, nullable)',
      'bankAccounts: PersonBankAccount[] (JSON, nullable)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
    enums: {
      PersonType: ['NATURAL', 'COMPANY'],
      DocumentType: ['RUN', 'RUT', 'PASSPORT', 'OTHER'],
      AccountTypeName: ['CUENTA_CORRIENTE', 'CUENTA_AHORRO', 'CUENTA_VISTA', 'CUENTA_RUT', 'CUENTA_CHEQUERA', 'OTRO_TIPO'],
      BankName: [
        'BANCO_CHILE', 'BANCO_ESTADO', 'BANCO_SANTANDER', 'BANCO_BCI',
        'BANCO_FALABELLA', 'BANCO_SECURITY', 'BANCO_CREDICHILE', 'BANCO_ITAU',
        'BANCO_SCOTIABANK', 'BANCO_CONSORCIO', 'BANCO_RIPLEY', 'BANCO_INTERNACIONAL',
        'BANCO_BICE', 'BANCO_PARIS', 'BANCO_MERCADO_PAGO', 'OTRO',
      ],
    },
    interfaces: {
      PersonBankAccount: {
        accountKey: 'string (optional)',
        bankName: 'BankName (required)',
        accountType: 'AccountTypeName (required)',
        accountNumber: 'string (required)',
        accountHolderName: 'string (optional)',
        isPrimary: 'boolean (optional)',
        notes: 'string (optional)',
        currentBalance: 'number (optional)',
      },
    },
  },

  User: {
    filePath: '/backend/src/modules/user/domain/user.entity.ts',
    tableName: 'users',
    className: 'User',
    description: 'System users with authentication and role assignment',
    primaryKey: 'id (UUID)',
    type: 'CORE_ENTITY',
    relationships: {
      person: 'ManyToOne(Person, nullable, onDelete: SET NULL)',
      referenced_from: [
        'Customer (ManyToOne)',
        'Seller (OneToOne)',
        'Transaction (ManyToOne)',
        'Notification (ManyToOne)',
      ],
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'userName: string (required)',
      'pass: string (password, required)',
      'mail: string (email, required)',
      'rol: UserRole (ADMIN | SELLER)',
      'person: Person (ManyToOne, nullable)',
      'deletedAt: Date (soft delete)',
    ],
    enums: {
      UserRole: ['ADMIN', 'SELLER'],
    },
  },

  Company: {
    filePath: '/backend/src/modules/company/domain/company.entity.ts',
    tableName: 'companies',
    className: 'Company',
    description: 'Legal entity/company information and business details',
    primaryKey: 'id (UUID)',
    type: 'CORE_ENTITY',
    relationships: {
      references: 'PersonBankAccount[] (stored as JSON)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'razonSocial: string (255 chars, required) - Legal company name',
      'rut: string (15 chars, unique required) - Unique tax ID',
      'giro: string (text, nullable) - Business type/sector',
      'direccionLegal: string (required) - Legal address',
      'telefono: string (50 chars, nullable)',
      'emailCorporativo: string (100 chars, nullable)',
      'bankAccounts: PersonBankAccount[] (JSON, nullable) - Bank details',
      'logoUrl: string (nullable)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  // ==================== CUSTOMER & SELLER ====================

  Customer: {
    filePath: '/backend/src/modules/customer/domain/customer.entity.ts',
    tableName: 'customers',
    className: 'Customer',
    description: 'Customer profiles with credit management and payment terms',
    primaryKey: 'id (UUID, same as Person)',
    type: 'PROFILE_ENTITY',
    relationships: {
      person: 'OneToOne(Person, eager, onDelete: CASCADE)',
      assignedSeller: 'ManyToOne(User, nullable, onDelete: SET NULL)',
      referenced_from: ['Transaction (ManyToOne)'],
    },
    key_fields: [
      'id: UUID (PrimaryColumn, same as Person) - Links to Person',
      'person: Person (OneToOne, eager)',
      'creditLimit: decimal(12,2) - Maximum credit allowed',
      'currentBalance: decimal(12,2) - Current debt',
      'paymentTermsDays: integer - Payment deadline (e.g., 15, 30 days)',
      'assignedSeller: User (ManyToOne, nullable) - Assigned seller for mobile app',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  Seller: {
    filePath: '/backend/src/modules/seller/domain/seller.entity.ts',
    tableName: 'sellers',
    className: 'Seller',
    description: 'Seller profiles with commission configuration',
    primaryKey: 'id (UUID)',
    type: 'PROFILE_ENTITY',
    relationships: {
      user: 'OneToOne(User, required, onDelete: CASCADE)',
      referenced_from: ['Customer (as assignedSeller)'],
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'user: User (OneToOne, required) - Links to system user',
      'commissionPercentage: decimal(5,2) - Commission rate',
      'commissionHistory: Record<string, any>[] (JSON, nullable)',
      'timestamps: createdAt, updatedAt',
    ],
  },

  // ==================== PRODUCT CATALOG ====================

  Product: {
    filePath: '/backend/src/modules/product/domain/product.entity.ts',
    tableName: 'products',
    className: 'Product',
    description: 'Product catalogue items with inventory and pricing',
    primaryKey: 'id (UUID)',
    type: 'CATALOG_ENTITY',
    relationships: {
      unit: 'ManyToOne(Unit, eager, onDelete: RESTRICT)',
      category: 'ManyToOne(Category, nullable, onDelete: SET NULL)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'name: string (255 chars, unique, required) - Product name',
      'description: string (text, nullable)',
      'sku: string (50 chars, unique, nullable) - Auto-generated code',
      'price: decimal(12,2) (nullable)',
      'unitId: UUID (required) - Unit of measurement ID',
      'unit: Unit (ManyToOne, eager) - Unit reference',
      'categoryId: UUID (nullable)',
      'category: Category (ManyToOne, nullable)',
      'imageUrl: string (nullable) - Cloudflare R2 URL',
      'imageKey: string (nullable) - Bucket file name',
      'barcode: string (100 chars, unique, nullable)',
      'active: boolean (default: true)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  Category: {
    filePath: '/backend/src/modules/category/domain/category.entity.ts',
    tableName: 'categories',
    className: 'Category',
    description: 'Product categories with hierarchical structure',
    primaryKey: 'id (UUID)',
    type: 'CATALOG_ENTITY',
    relationships: {
      parent: 'ManyToOne(Category, nullable, self-referential)',
      children: 'OneToMany(Category, from parent)',
      products: 'OneToMany(Product)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'name: string (255 chars, unique, required)',
      'description: string (text, nullable)',
      'imagePath: string (nullable)',
      'isActive: boolean (default: true)',
      'parentId: UUID (nullable) - Parent category for hierarchy',
      'parent: Category (ManyToOne, nullable, self-referential)',
      'children: Category[] (OneToMany, from parent)',
      'products: Product[] (OneToMany)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  Unit: {
    filePath: '/backend/src/modules/unit/domain/unit.entity.ts',
    tableName: 'units',
    className: 'Unit',
    description: 'Units of measurement with conversion factors',
    primaryKey: 'id (UUID)',
    type: 'CATALOG_ENTITY',
    relationships: {
      baseUnit: 'ManyToOne(Unit, nullable, self-referential, onDelete: RESTRICT)',
      derivedUnits: 'OneToMany(Unit, from baseUnit)',
      products: 'OneToMany(Product)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'name: string (100 chars, required) - e.g., "Saco 25kg"',
      'symbol: string (10 chars, unique, required) - e.g., "sk25", "kg"',
      'dimension: UnitDimension (MASS | VOLUME | COUNT)',
      'conversionFactor: decimal(18,9) - To convert to base unit',
      'allowDecimals: boolean (default: true) - Allow fractional quantities',
      'isBase: boolean (default: false) - Is reference unit',
      'baseUnitId: UUID (nullable) - Base unit for conversion',
      'baseUnit: Unit (ManyToOne, nullable, self-referential)',
      'derivedUnits: Unit[] (OneToMany, from baseUnit)',
      'products: Product[] (OneToMany)',
      'active: boolean (default: true)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
    enums: {
      UnitDimension: ['MASS', 'VOLUME', 'COUNT'],
    },
  },

  // ==================== ACCOUNTING ====================

  Account: {
    filePath: '/backend/src/modules/accounting/domain/account.entity.ts',
    tableName: 'accounts',
    className: 'Account',
    description: 'Chart of Accounts for accounting transactions',
    primaryKey: 'id (UUID)',
    type: 'ACCOUNTING_ENTITY',
    relationships: {
      journalEntries: 'OneToMany(JournalEntry)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'code: string (20 chars, required) - Account code (e.g., 1.1.01)',
      'name: string (100 chars, required) - Account name',
      'type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE"',
      'normalBalance: "DEBIT" | "CREDIT" (default: DEBIT)',
      'balance: decimal(12,2) (default: 0)',
      'journalEntries: JournalEntry[] (OneToMany)',
      'timestamps: createdAt, deletedAt (soft delete)',
    ],
  },

  JournalEntry: {
    filePath: '/backend/src/modules/accounting/domain/journal-entry.entity.ts',
    tableName: 'journal_entries',
    className: 'JournalEntry',
    description: 'Individual accounting entries linked to transactions',
    primaryKey: 'id (UUID)',
    type: 'ACCOUNTING_ENTITY',
    relationships: {
      account: 'ManyToOne(Account)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'account: Account (ManyToOne)',
      'debit: decimal(12,2)',
      'credit: decimal(12,2)',
      'description: string (text, required)',
      'referenceType: string (50 chars)',
      'referenceId: string (50 chars)',
      'documentNumber: string (50 chars)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  // ==================== TRANSACTIONS ====================

  Transaction: {
    filePath: '/backend/src/modules/transaction/domain/transaction.entity.ts',
    tableName: 'transactions',
    className: 'Transaction',
    description: 'All transaction types: sales, purchases, payments, debt commitments',
    primaryKey: 'id (UUID)',
    type: 'TRANSACTION_ENTITY',
    relationships: {
      customer: 'ManyToOne(Customer, eager)',
      user: 'ManyToOne(User, eager)',
      ledgerEntries: 'OneToMany(Ledger)',
      debtCommitments: 'OneToMany(DebtCommitment)',
      relatedTransaction: 'ManyToOne(Transaction, nullable)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'documentNumber: string (50 chars, unique, required) - Format: PREFIX-000001',
      'type: TransactionType (enum)',
      'status: TransactionStatus (enum, default: PENDING)',
      'dueDate: Date (nullable) - For debt commitments',
      'customerId: UUID (required)',
      'customer: Customer (ManyToOne, eager)',
      'userId: UUID (required)',
      'user: User (ManyToOne, eager)',
      'amount: decimal(15,2) (required)',
      'paymentMethod: PaymentMethod (nullable)',
      'metadata: JSON (nullable) - bank, checkNumber, items[], netAmount, taxAmount, notes, reason',
      'relatedTransactionId: UUID (nullable)',
      'relatedTransaction: Transaction (ManyToOne, nullable)',
      'ledgerEntries: Ledger[] (OneToMany)',
      'debtCommitments: DebtCommitment[] (OneToMany)',
      'indices: documentNumber (unique), customerId, type',
    ],
  },

  Ledger: {
    filePath: '/backend/src/modules/transaction/domain/ledger.entity.ts',
    tableName: 'ledger',
    className: 'Ledger',
    description: 'Accounting ledger entries from transactions',
    primaryKey: 'id (UUID)',
    type: 'TRANSACTION_ENTITY',
    relationships: {
      transaction: 'ManyToOne(Transaction)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'accountCode: string (20 chars) - e.g., 1.1.01',
      'debit: decimal(15,2) (default: 0)',
      'credit: decimal(15,2) (default: 0)',
      'transactionId: UUID (required)',
      'transaction: Transaction (ManyToOne)',
      'customerId: UUID (nullable) - For account subsidiary ledgers',
      'description: string (text, nullable)',
      'timestamps: createdAt',
      'indices: accountCode, transactionId, customerId',
    ],
  },

  DebtCommitment: {
    filePath: '/backend/src/modules/transaction/domain/debt-commitment.entity.ts',
    tableName: 'debt_commitments',
    className: 'DebtCommitment',
    description: 'Debt tracking with installment dates and payment status',
    primaryKey: 'id (UUID)',
    type: 'TRANSACTION_ENTITY',
    relationships: {
      transaction: 'ManyToOne(Transaction)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'transactionId: UUID (required)',
      'transaction: Transaction (ManyToOne)',
      'dueDate: Date (required) - Payment due date',
      'amount: decimal(15,2) (required)',
      'status: DebtStatus (default: PENDING)',
      'paymentMethod: PaymentMethod (nullable)',
      'referenceNumber: string (100 chars, nullable) - Check or reference number',
      'paymentTransactionId: UUID (nullable) - Links to payment transaction',
      'timestamps: createdAt, updatedAt',
      'indices: status, dueDate',
    ],
  },

  // ==================== UTILITIES ====================

  Media: {
    filePath: '/backend/src/modules/media/domain/media.entity.ts',
    tableName: 'media',
    className: 'Media',
    description: 'File uploads with dual storage support (Cloudflare R2 / Local)',
    primaryKey: 'id (UUID)',
    type: 'UTILITY_ENTITY',
    relationships: [],
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'originalName: string (required) - Original filename',
      'fileName: string (required) - Stored filename',
      'mimeType: string (required) - MIME type',
      'size: bigint (required) - File size in bytes',
      'cloudflareUrl: string (nullable) - URL if stored in R2',
      'localPath: string (nullable) - Path if stored locally',
      'storageType: "CLOUDFLARE" | "LOCAL"',
      'entityType: string - Related entity type (e.g., "product")',
      'entityId: string - Related entity ID',
      'metadata: Record<string, any> (JSON, nullable)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  Notification: {
    filePath: '/backend/src/modules/notification/domain/notification.entity.ts',
    tableName: 'notifications',
    className: 'Notification',
    description: 'User notifications with multi-channel support',
    primaryKey: 'id (UUID)',
    type: 'UTILITY_ENTITY',
    relationships: {
      user: 'ManyToOne(User, onDelete: CASCADE)',
    },
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'user: User (ManyToOne, onDelete: CASCADE)',
      'type: string (100 chars) - Notification type',
      'title: string (150 chars, required)',
      'message: string (text, required)',
      'icon: string (nullable) - Icon identifier',
      'action: string (nullable) - Action link/command',
      'priority: "HIGH" | "NORMAL" | "LOW" (default: NORMAL)',
      'isRead: boolean (default: false)',
      'readAt: Date (timestamp, nullable)',
      'channels: { web: boolean, mobile: boolean, email: boolean }',
      'sentAt: Date (timestamp, nullable)',
      'metadata: Record<string, any> (JSON, nullable)',
      'timestamps: createdAt, updatedAt, deletedAt (soft delete)',
    ],
  },

  Payment: {
    filePath: '/backend/src/modules/payments/domain/payment.entity.ts',
    tableName: 'payments',
    className: 'Payment',
    description: 'Payment records for audit trail',
    primaryKey: 'id (UUID)',
    type: 'UTILITY_ENTITY',
    relationships: [],
    key_fields: [
      'id: UUID (PrimaryGeneratedColumn)',
      'supplier: string (required) - Supplier/vendor name',
      'amount: decimal(10,2) (required)',
      'paymentDate: Date (timestamp, required)',
      'timestamps: createdAt, updatedAt',
    ],
  },
} as const;

// ============================================================================
// 3. RELATIONSHIP GRAPH
// ============================================================================

export const RELATIONSHIPS_GRAPH = {
  core_flow: {
    description: 'Main business flow',
    path: 'Person → User → Customer/Seller → Transaction',
  },

  person_centric: {
    Person: {
      outbound: ['User (optional)', 'Company (via bankAccounts)'],
      inbound: ['Customer (OneToOne)', 'User (ManyToOne)'],
    },
  },

  user_centric: {
    User: {
      outbound: ['Person (optional)'],
      inbound: ['Customer (ManyToOne assignedSeller)', 'Seller (OneToOne)', 'Transaction (ManyToOne)', 'Notification (ManyToOne)'],
    },
  },

  customer_centric: {
    Customer: {
      outbound: ['Person (OneToOne)', 'User (ManyToOne assignedSeller)'],
      inbound: ['Transaction (ManyToOne)'],
    },
  },

  transaction_centric: {
    Transaction: {
      outbound: ['Customer (ManyToOne)', 'User (ManyToOne)', 'Ledger[] (OneToMany)', 'DebtCommitment[] (OneToMany)', 'Transaction (ManyToOne relatedTransaction)'],
      inbound: ['Ledger.transaction', 'DebtCommitment.transaction'],
    },
  },

  product_centric: {
    Product: {
      outbound: ['Unit (ManyToOne)', 'Category (ManyToOne)'],
      inbound: [],
    },
    Category: {
      outbound: ['Category (ManyToOne parent, self-referential)'],
      inbound: ['Category[] (OneToMany children)', 'Product[] (OneToMany)'],
    },
    Unit: {
      outbound: ['Unit (ManyToOne baseUnit, self-referential)'],
      inbound: ['Unit[] (OneToMany derivedUnits)', 'Product[] (OneToMany)'],
    },
  },

  accounting_centric: {
    Account: {
      outbound: [],
      inbound: ['JournalEntry (ManyToOne)'],
    },
    JournalEntry: {
      outbound: ['Account (ManyToOne)'],
      inbound: [],
    },
    Ledger: {
      outbound: ['Transaction (ManyToOne)'],
      inbound: [],
    },
  },

  seller_centric: {
    Seller: {
      outbound: ['User (OneToOne)'],
      inbound: ['Customer (ManyToOne assignedSeller)'],
    },
  },
} as const;

// ============================================================================
// 4. SHARED ENUMS REFERENCE
// ============================================================================

export const SHARED_ENUMS_REFERENCE = {
  'transaction.enums': {
    location: '@shared/enums/transaction.enums',
    enums: [
      'TransactionType',
      'TransactionStatus',
      'PaymentMethod',
      'DebtStatus',
    ],
  },
  'regions.enum': {
    location: '@shared/enums/regions.enum',
    enums: ['RegionEnum'],
    note: 'Used by Person entity',
  },
} as const;

// ============================================================================
// 5. DEPENDENCY TREE
// ============================================================================

export const DEPENDENCY_TREE = {
  level_0_independent: [
    'Company',
    'Region (enum)',
  ],

  level_1_base: [
    'Person (depends: RegionEnum)',
    'Unit (self-referential)',
    'Account',
    'Category (self-referential)',
  ],

  level_2_profiles: [
    'User (depends: Person)',
    'Customer (depends: Person, User)',
    'Seller (depends: User)',
  ],

  level_3_catalog: [
    'Product (depends: Unit, Category)',
    'Media (independent)',
  ],

  level_4_transactions: [
    'Transaction (depends: Customer, User)',
    'JournalEntry (depends: Account)',
    'Ledger (depends: Transaction)',
    'DebtCommitment (depends: Transaction)',
  ],

  level_5_utilities: [
    'Notification (depends: User)',
    'Payment (independent)',
  ],
} as const;

// ============================================================================
// 6. IMPORT HELPERS
// ============================================================================

/**
 * Use these typing helpers when working with entities
 */
export type EntityName = keyof typeof ENTITY_DEFINITIONS;

export interface EntityInfo {
  filePath: string;
  tableName: string;
  className: string;
  description: string;
  primaryKey: string;
  type: string;
}

export function getEntityInfo(entityName: EntityName): EntityInfo {
  const def = ENTITY_DEFINITIONS[entityName];
  return {
    filePath: def.filePath,
    tableName: def.tableName,
    className: def.className,
    description: def.description,
    primaryKey: def.primaryKey,
    type: def.type,
  };
}

// ============================================================================
// 7. QUICK REFERENCE - REQUESTED ENTITIES
// ============================================================================

export const REQUESTED_ENTITIES_QUICK_REF = {
  Company: {
    path: '/backend/src/modules/company/domain/company.entity.ts',
    class: 'Company',
    table: 'companies',
    summary: 'Legal company info with RUT, bank accounts, contact data',
  },

  Person: {
    path: '/backend/src/modules/person/domain/person.entity.ts',
    class: 'Person',
    table: 'persons',
    summary: 'Contact information for natural persons and companies',
    note: 'Referenced by User and Customer, embeds bank accounts as JSON',
  },

  User: {
    path: '/backend/src/modules/user/domain/user.entity.ts',
    class: 'User',
    table: 'users',
    summary: 'System authentication users with ADMIN/SELLER roles',
    roles: ['ADMIN', 'SELLER'],
  },

  Customer: {
    path: '/backend/src/modules/customer/domain/customer.entity.ts',
    class: 'Customer',
    table: 'customers',
    summary: 'Customer profile with credit limits, payment terms, assigned seller',
    note: 'ID is same as Person (OneToOne with CASCADE delete)',
  },

  Seller: {
    path: '/backend/src/modules/seller/domain/seller.entity.ts',
    class: 'Seller',
    table: 'sellers',
    summary: 'Seller profile with commission tracking',
  },

  Product: {
    path: '/backend/src/modules/product/domain/product.entity.ts',
    class: 'Product',
    table: 'products',
    summary: 'Product catalog with pricing, units, categories, images',
  },

  Category: {
    path: '/backend/src/modules/category/domain/category.entity.ts',
    class: 'Category',
    table: 'categories',
    summary: 'Hierarchical product categories (self-referential)',
  },

  Unit: {
    path: '/backend/src/modules/unit/domain/unit.entity.ts',
    class: 'Unit',
    table: 'units',
    summary: 'Units of measurement with conversion factors (MASS, VOLUME, COUNT)',
  },

  Account: {
    path: '/backend/src/modules/accounting/domain/account.entity.ts',
    class: 'Account',
    table: 'accounts',
    summary: 'Chart of Accounts (ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE)',
  },
} as const;

// ============================================================================
// 8. EXPORT ALL ENTITIES FOR MASS IMPORT
// ============================================================================

export const ALL_ENTITIES = {
  // Business Entities
  Company: ENTITY_DEFINITIONS.Company,
  Person: ENTITY_DEFINITIONS.Person,
  User: ENTITY_DEFINITIONS.User,
  Customer: ENTITY_DEFINITIONS.Customer,
  Seller: ENTITY_DEFINITIONS.Seller,

  // Catalog Entities
  Product: ENTITY_DEFINITIONS.Product,
  Category: ENTITY_DEFINITIONS.Category,
  Unit: ENTITY_DEFINITIONS.Unit,

  // Accounting Entities
  Account: ENTITY_DEFINITIONS.Account,
  JournalEntry: ENTITY_DEFINITIONS.JournalEntry,

  // Transaction Entities
  Transaction: ENTITY_DEFINITIONS.Transaction,
  Ledger: ENTITY_DEFINITIONS.Ledger,
  DebtCommitment: ENTITY_DEFINITIONS.DebtCommitment,

  // Utility Entities
  Media: ENTITY_DEFINITIONS.Media,
  Notification: ENTITY_DEFINITIONS.Notification,
  Payment: ENTITY_DEFINITIONS.Payment,
} as const;

export default {
  MODULES_WITH_ENTITIES,
  ENTITY_DEFINITIONS,
  RELATIONSHIPS_GRAPH,
  SHARED_ENUMS_REFERENCE,
  DEPENDENCY_TREE,
  REQUESTED_ENTITIES_QUICK_REF,
};
