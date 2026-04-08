# III. ARQUITECTURA Y STACK TECNOLÓGICO

## 3.1 Stack Tecnológico Completo

| Capa | Componente | Tecnología | Versión |
|------|-----------|-----------|---------|
| **Backend API** | Framework REST | NestJS | v9+ |
| **ORM** | DB Abstraction | TypeORM | v0.3+ |
| **Base de Datos** | RDBMS Principal | PostgreSQL | 14+ |
| **Autenticación** | Token Auth | JWT + Bcrypt | RS256 |
| **Web Admin** | SPA Framework | Next.js | v14+ |
| **Mobile Seller** | Cross-platform | React Native + Expo | v50+ |
| **Almacenamiento Cloud** | Object Storage | CloudFlare R2 | S3 Compatible |
| **Offline Storage (Mobile)** | Local DB | IndexedDB + SQLite | Standard |

---

## 3.2 Arquitectura de Capas (DDD)

El backend sigue **Domain-Driven Design (DDD)** con arquitectura de capas:

- **Presentation Layer (Controllers):** Endpoints HTTP, validación de DTOs, serialización de respuestas
- **Application Layer (Services):** Casos de uso, orquestación de lógica de negocio, transacciones
- **Domain Layer (Entities):** Modelos de negocio puros, lógica de dominio, reglas invariantes
- **Infrastructure Layer (Repositories):** Persistencia, acceso a datos, implementación de interfaces de dominio

**Flujo de Datos:** HTTP Request → Controller → Service (Caso de Uso) → Domain Logic → Repository → PostgreSQL

---

## 3.3 Entidades Backend - Modelo de Datos Completo

A continuación se describe cada entidad con sus campos, tipos de datos, constraints y relaciones:

### 3.3.1 PERSON (Entidad Base de Identidad)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único, generado como UUID |
| `type` | ENUM | No | No | NATURAL \| JURIDICA (distingue personas naturales vs empresas) |
| `firstName` | VARCHAR(100) | No (N) | No | Primer nombre (natural) o nombre comercial (jurídica) |
| `lastName` | VARCHAR(100) | Sí | No | Apellido/segundo nombre (solo naturales) |
| `businessName` | VARCHAR(150) | Sí | No | Razón social (jurídicas) |
| `documentType` | ENUM | No | No | RUT \| RUN \| PASSPORT \| CI_EXTRANJERO |
| `documentNumber` | VARCHAR(20) | No | Sí | RUT sin guiones (XX.XXX.XXX-X → XXXXXXXX-X), único constraint documento |
| `email` | VARCHAR(100) | Sí | No | Email contacto principal |
| `phone` | VARCHAR(15) | Sí | No | Teléfono (formato +56 o sin código) |
| `address` | VARCHAR(200) | Sí | No | Dirección postal física |
| `region` | ENUM | No | No | RegionEnum (16 regiones Chile) |
| `commune` | ENUM | No | No | CommuneEnum (comuna dependiente de región) |
| `bankAccounts` | JSON | Sí | No | Array de cuentas bancarias [{bank, account, type}] |
| `createdAt` | TIMESTAMP | No | No | Timestamp de creación (auto) |
| `updatedAt` | TIMESTAMP | No | No | Timestamp de última actualización (auto on UPDATE) |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete (trazabilidad, si NULL = activo) |

**Relaciones:**
- `OneToOne ← User` (Un User referencia una Person, usuario del sistema)
- `OneToOne ← Customer` (Un Customer referencia una Person, pero sin acceso login)
- `OneToOne ← Seller.User` (Un Seller referencia un User que a su vez referencia Person)

---

### 3.3.2 USER (Credenciales y Autenticación)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `personId` | UUID (FK) | No | Sí | Referencia a Person (OneToOne) |
| `userName` | VARCHAR(50) | No | Sí | Nombre de usuario único (email o RUT) |
| `pass` | VARCHAR(255) | No | No | Contraseña hasheada con Bcrypt |
| `mail` | VARCHAR(100) | No | No | Email del usuario para notificaciones |
| `rol` | ENUM | No | No | ADMIN \| SELLER (rol RBAC) |
| `isActive` | BOOLEAN | No | No | true = activo, false = desactivado |
| `createdAt` | TIMESTAMP | No | No | Timestamp de creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp última actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `OneToOne → Person (personId)` (referencia la identidad)
- `OneToOne ← Seller` (un Seller tiene un User)

---

### 3.3.3 CUSTOMER (Clientes con Crédito)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `personId` | UUID (FK) | No | Sí | Referencia a Person (OneToOne) |
| `creditLimit` | DECIMAL(15,2) | No | No | $ Límite máximo de crédito asignado |
| `currentBalance` | DECIMAL(15,2) | No | No | $ Deuda actual (sum de facturas pendientes) |
| `paymentTermsDays` | INTEGER | No | No | Días para pago (Ej: 30 = neto 30) |
| `assignedSellerId` | UUID (FK) | Sí | No | Vendedor responsable (ManyToOne Seller) |
| `isBlocked` | BOOLEAN | No | No | true = bloqueado por morosidad |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `OneToOne → Person (personId)` (referencia identidad)
- `ManyToOne → Seller (assignedSellerId)` (1 vendedor puede tener N clientes)
- `OneToMany ← Transaction` (un cliente puede tener múltiples transacciones/ventas)
- `OneToMany ← Payment` (un cliente puede tener múltiples pagos)
- `OneToMany ← DebtCommitment` (deudas del cliente)

---

### 3.3.4 SELLER (Vendedores)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `userId` | UUID (FK) | No | Sí | Referencia a User (OneToOne, rol=SELLER) |
| `commissionPercentage` | DECIMAL(5,2) | No | No | % de comisión (Ej: 2.50) |
| `commissionHistory` | JSON | Sí | No | Array de comisiones by period [{month, percentage, amount}] |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `OneToOne → User (userId)` (credenciales con rol=SELLER, que a su vez referencia Person)
- `OneToMany ← Customer` (vendedor tiene muchos clientes asignados)
- `OneToMany ← Transaction` (vendedor crea muchas ventas)

---

### 3.3.5 PRODUCT (Catálogo de Productos)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `name` | VARCHAR(150) | No | No | Nombre descriptivo de producto |
| `description` | TEXT | Sí | No | Descripción detallada |
| `sku` | VARCHAR(50) | No | Sí | Código único Stock Keeping Unit |
| `barcode` | VARCHAR(20) | Sí | Sí | EAN/UPC código de barras |
| `price` | DECIMAL(12,2) | No | No | $ Precio unitario de venta |
| `categoryId` | UUID (FK) | Sí | No | Referencia a Category (ManyToOne) |
| `unitId` | UUID (FK) | No | No | Referencia a Unit (ManyToOne unidad medida) |
| `imageUrl` | VARCHAR(500) | Sí | No | URL CloudFlare R2 imagen producto |
| `imageKey` | VARCHAR(200) | Sí | No | Storage path en R2 (para delete) |
| `isActive` | BOOLEAN | No | No | true = disponible venta |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `ManyToOne → Category (categoryId)` (varios productos en una categoría)
- `ManyToOne → Unit (unitId)` (varios productos usan misma unidad)
- `OneToMany ← Media` (un producto puede tener múltiples imágenes)

---

### 3.3.6 CATEGORY (Categorías de Productos)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `name` | VARCHAR(100) | No | No | Nombre categoría (Ej: Arroz, Legumbres) |
| `description` | TEXT | Sí | No | Descripción de categoría |
| `parentId` | UUID (FK) | Sí | No | Self-join para jerarquía (subcategoría) |
| `isActive` | BOOLEAN | No | No | true = categoria disponible |
| `imagePath` | VARCHAR(300) | Sí | No | URL imagen categoría (CloudFlare R2) |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `ManyToOne → Category (parentId - Self-join)` (categorías anidadas)
- `OneToMany ← Category` (una categoría tiene muchas subcategorías)
- `OneToMany ← Product` (una categoría tiene muchos productos)

---

### 3.3.7 UNIT (Unidades de Medida)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `name` | VARCHAR(50) | No | Sí | Ej: kilogramo, litro, unidad, saco |
| `symbol` | VARCHAR(10) | No | Sí | Ej: kg, L, un, saco |
| `dimension` | ENUM | No | No | MASS \| VOLUME \| COUNT (clasificación) |
| `conversionFactor` | DECIMAL(10,4) | No | No | Factor conversión a unidad base |
| `allowDecimals` | BOOLEAN | No | No | true = permite .5, false = solo enteros |
| `isBase` | BOOLEAN | No | No | true = unidad base, factor=1 |
| `baseUnitId` | UUID (FK) | Sí | No | Self-join referencia unidad base |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |

**Relaciones:**
- `ManyToOne → Unit (baseUnitId - Self-join)` (unidades derivadas apuntan a base)
- `OneToMany ← Unit` (unidad base tiene unidades derivadas)
- `OneToMany ← Product` (múltiples productos usan una unidad)

---

### 3.3.8 TRANSACTION (Ventas/Transacciones)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | ID único |
| `documentNumber` | VARCHAR(20) | Sí (DRAFT) | Sí | VTA-00001 al confirmar, NULL en DRAFT |
| `type` | ENUM | No | No | SALE \| CREDIT_NOTE |
| `status` | ENUM | No | No | DRAFT \| CONFIRMED \| CANCELLED |
| `customerId` | UUID (FK) | No | No | Referencia customer (ManyToOne) |
| `userId` | UUID (FK) | No | No | Vendedor quién crea la venta |
| `amount` | DECIMAL(15,2) | No | No | $ Total incluyendo IVA |
| `netAmount` | DECIMAL(15,2) | No | No | $ Monto sin IVA (amount / 1.19) |
| `taxAmount` | DECIMAL(15,2) | No | No | $ IVA 19% |
| `dueDate` | DATE | No | No | Calculada: hoy + paymentTermsDays |
| `paymentMethod` | ENUM | No | No | CASH \| TRANSFER \| CHEQUE \| CREDIT |
| `metadata` | JSON | Sí | No | Datos adicionales {items, descuentos, notas} |
| `relatedTransactionId` | UUID (FK) | Sí | No | Para CREDIT_NOTE referencia SALE original |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `ManyToOne → Customer (customerId)` (cliente de venta)
- `ManyToOne → User (userId)` (vendedor creador)
- `OneToMany ← DebtCommitment` (crea deuda al confirmar)
- `OneToMany ← Ledger` (genera asientos contables)
- `ManyToOne → Transaction (relatedTransactionId)` (credit notes referencian sales)

---

### 3.3.9 DEBTCOMMITMENT (Compromisos de Deuda)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | ID único |
| `transactionId` | UUID (FK) | No | No | Venta que origina deuda |
| `customerId` | UUID (FK) | No | No | Cliente deudor |
| `amount` | DECIMAL(15,2) | No | No | $ Monto deuda (= transaction.amount) |
| `dueDate` | DATE | No | No | Fecha vencimiento |
| `status` | ENUM | No | No | PENDING \| PAID \| VOIDED |
| `paymentMethod` | ENUM | Sí | No | CASH \| TRANSFER \| CHEQUE \| LETTER |
| `referenceNumber` | VARCHAR(50) | Sí | No | Nº cheque/transferencia |
| `paymentTransactionId` | UUID (FK) | Sí | No | Payment que paga esta deuda |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |

**Relaciones:**
- `ManyToOne → Transaction (transactionId)` (deuda originada en venta)
- `ManyToOne → Customer (customerId)` (cliente deudor)
- `ManyToOne → Payment (paymentTransactionId)` (pago que cancela deuda)

---

### 3.3.10 PAYMENT (Pagos/Cobranzas)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | ID único |
| `customerId` | UUID (FK) | No | No | Cliente que paga |
| `supplier` | VARCHAR(100) | Sí | No | Banco/supplier del pago |
| `amount` | DECIMAL(15,2) | No | No | $ Monto pagado |
| `paymentDate` | DATE | No | No | Fecha registro del pago |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |

**Relaciones:**
- `ManyToOne → Customer (customerId)` (cliente que efectúa pago)
- `OneToMany ← DebtCommitment` (pago cancela deudas)

---

### 3.3.11 LEDGER (Libro Mayor Contable)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | ID único asiento |
| `accountCode` | VARCHAR(20) | No | No | Código cuenta (1.1.01, 2.1.01, etc) |
| `debit` | DECIMAL(15,2) | No | No | $ Débito (0 si no aplica) |
| `credit` | DECIMAL(15,2) | No | No | $ Crédito (0 si no aplica) |
| `transactionId` | UUID (FK) | Sí | No | Referencia venta/pago origen |
| `customerId` | UUID (FK) | Sí | No | Cliente afectado (si aplica) |
| `description` | VARCHAR(200) | No | No | Descripción del asiento |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |

**Relaciones:**
- `ManyToOne → Transaction (transactionId)` (asientos generados por venta/pago)
- `ManyToOne → Customer (customerId)` (cliente afectado si aplica)

---

### 3.3.12 COMPANY (Datos de la Empresa)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | ID único (solo 1 record) |
| `razonSocial` | VARCHAR(150) | No | No | Razón social legal |
| `rut` | VARCHAR(20) | No | Sí | RUT empresa sin guiones |
| `giro` | VARCHAR(100) | No | No | Giro/rubro empresa |
| `direccionLegal` | VARCHAR(200) | No | No | Dirección legal registrada |
| `bankAccounts` | JSON | Sí | No | Cuentas bancarias [{bank, account, type}] |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |

**Relaciones:**
- Ninguna (singleton, contiene config global)

---

### 3.3.13 MEDIA (Archivos y Multimedia)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|------------|
| `id` | UUID | No | Sí (PK) | Identificador único |
| `fileName` | VARCHAR(255) | No | No | Nombre original archivo |
| `fileKey` | VARCHAR(300) | No | Sí | Path en CloudFlare R2 (único) |
| `url` | VARCHAR(500) | No | No | URL pública CloudFlare R2 |
| `fileType` | VARCHAR(50) | No | No | MIME type (image/jpeg, application/pdf) |
| `fileSize` | BIGINT | No | No | Tamaño en bytes |
| `entityType` | VARCHAR(50) | No | No | Polimorfismo: PRODUCT, CUSTOMER, PERSON, TRANSACTION, etc |
| `entityId` | UUID | No | No | ID de entidad vinculada (sin FK directo) |
| `width` | INTEGER | Sí | No | Ancho imagen (px, solo imágenes) |
| `height` | INTEGER | Sí | No | Alto imagen (px, solo imágenes) |
| `thumbnailUrl` | VARCHAR(500) | Sí | No | URL thumbnail (generado automático) |
| `uploadedBy` | UUID (FK) | No | No | Usuario que suió archivo |
| `isPublic` | BOOLEAN | No | No | true = público, false = requiere auth |
| `createdAt` | TIMESTAMP | No | No | Timestamp creación |
| `updatedAt` | TIMESTAMP | No | No | Timestamp actualización |
| `deletedAt` | TIMESTAMP | Sí | No | Soft delete |

**Relaciones:**
- `ManyToOne → User (uploadedBy)` (usuario que subió archivo)
- `Polimórfica (entityType + entityId)` (vincula a Product, Customer, Person, Transaction, etc sin FK directo)

---

## Notas sobre Relaciones

Todas las tablas incluyen timestamps de auditoría (`createdAt`, `updatedAt`, `deletedAt`). Los `deletedAt` implementan soft-delete para cumplimiento fiscal. Las relaciones se implementan con Foreign Keys en la base de datos PostgreSQL.
