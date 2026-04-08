# Entidades del Backend

Descripción detallada de todas las entidades del sistema organizadas por módulo.

---

## 1. Company (Módulo: company)

**Tabla:** `companies`

**Descripción:** Representa una empresa/arrocera con información legal e identificación fiscal.

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| razonSocial | varchar(255) | No | No | Nombre legal de la empresa |
| rut | varchar(15) | No | Sí | RUT legal único (ej: 76.XXX.XXX-X) |
| giro | text | Sí | No | Actividad económica según estándar de Chile |
| direccionLegal | text | No | No | Dirección completa registrada |
| telefono | varchar(50) | Sí | No | Teléfono oficial de contacto |
| emailCorporativo | varchar(100) | Sí | No | Email para estados de cuenta automáticos |
| bankAccounts | jsonb | No | No | Array de cuentas bancarias (formato JSONB) |
| logoUrl | text | Sí | No | URL para logos en reportes y facturas |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- Ninguna configurada

**Notas:**
- Usa soft delete via `DeleteDateColumn`
- Las cuentas bancarias se almacenan como JSONB para flexibilidad

---

## 2. CompanyAccount (Módulo: company)

**Tabla:** `company_accounts`

**Descripción:** Representa una cuenta bancaria corporativa de la empresa para recibir pagos de clientes y transacciones comerciales.

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| companyId | UUID | No | No | Referencia a la empresa (FK → companies.id) |
| accountNumber | varchar(50) | No | No | Número de cuenta bancaria (ej: 12345678901234) |
| bankName | varchar(100) | No | No | Nombre del banco (ej: Banco Chile, Santander, BCI) |
| accountHolder | varchar(150) | No | No | Nombre del titular de la cuenta |
| accountType | enum | No | No | Tipo: `Cuenta Corriente` \| `Cuenta de Ahorro` \| `Cuenta de Inversión` (default: `Cuenta Corriente`) |
| currency | enum | No | No | Moneda: `CLP` \| `UF` \| `USD` \| `EUR` (default: `CLP`) |
| isActive | boolean | No | No | Indica si la cuenta está activa para recibir pagos (default: true) |
| notes | text | Sí | No | Notas adicionales o información especial |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- `ManyToOne`: Belongs to `Company` (onDelete: CASCADE)

**Índices:**
- PK en `id`
- FK en `companyId`
- Combinado único: `(companyId, accountNumber)` para evitar duplicados

**Notas:**
- Usa soft delete via `DeleteDateColumn`
- Una empresa puede tener múltiples cuentas bancarias
- El número de cuenta es único por empresa (para evitar duplicados en la misma empresa)
- isActive permite marcar cuentas como inactivas sin eliminarlas
- Las cuentas eliminadas se soft delete (no se eliminan a nivel físico)

---

## 3. Person (Módulo: person)

**Tabla:** `persons`

**Descripción:** Representa una persona natural o empresa. Puede ser usada independientemente o asociada a un User.

**Enums:**
- `PersonType`: `NATURAL` | `COMPANY`
- `DocumentType`: `RUN` | `RUT` | `PASSPORT` | `OTHER`
- `AccountTypeName`: `CUENTA_CORRIENTE` | `CUENTA_AHORRO` | `CUENTA_VISTA` | `CUENTA_RUT` | `CUENTA_CHEQUERA` | `OTRO_TIPO`
- `BankName`: Lista de 15+ bancos chilenos

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| type | enum | No | No | Tipo: NATURAL o COMPANY (default: NATURAL) |
| firstName | varchar(100) | No | No | Nombre o nombres |
| lastName | varchar(100) | Sí | No | Apellido(s) |
| businessName | varchar(255) | Sí | No | Nombre del negocio (si es COMPANY) |
| documentType | enum | Sí | No | Tipo de documento: RUN, RUT, PASSPORT, OTHER |
| documentNumber | varchar(50) | Sí | Sí | Número de documento (indizado y único; usado para verificar duplicados al crear personas) |
| email | varchar(255) | Sí | No | Email de contacto |
| phone | varchar(50) | Sí | No | Número de teléfono |
| address | text | Sí | No | Dirección de residencia/negocio |
| region | enum(RegionEnum) | Sí | No | Región de Chile (de shared/enums) |
| commune | varchar(100) | Sí | No | Comuna/Municipio |
| bankAccounts | json | Sí | No | Array de cuentas bancarias con interfaz PersonBankAccount |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- Inversa (virtual): Múltiples `User` pueden tener referencia a esta Person

**Notas especiales:**
- La creación de un `User` ahora obliga a generar una `Person` asociada. Si el número de documento ya existe se retorna un `409 Conflict` desde `user.service.create`.

**PersonBankAccount (Interface):**
```typescript
{
  accountKey?: string;
  bankName: BankName;
  accountType: AccountTypeName;
  accountNumber: string;
  accountHolderName?: string;
  isPrimary?: boolean;
  notes?: string;
  currentBalance?: number;
}
```

**Notas:**
- Usa soft delete
- documentNumber está indizado para búsquedas
- Puede representar persona natural O empresa según `type`

---

## 4. User (Módulo: user)

**Tabla:** `users`

**Descripción:** Representa una cuenta de acceso al sistema con credenciales y rol asignado.

**Enum:**
- `UserRole`: `ADMIN` | `OPERATOR` (alias: SELLER)

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| userName | varchar | No | No | Nombre de usuario para login |
| pass | varchar | No | No | Contraseña (hash) |
| mail | varchar | No | No | Email del usuario |
| rol | enum | No | No | Rol: ADMIN o OPERATOR/SELLER (default: OPERATOR) |
| personId | UUID (FK) | Sí | No | Referencia opcional a Person (ManyToOne) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- `@ManyToOne() => Person` (optional, nullable)
  - Comportamiento on delete: SET NULL
  - Un User puede estar asociado a una Person (usuario del sistema)

**Notas:**
- Usa soft delete
- Person es opcional (un User puede no estar vinculado a una Person específica)
- No incluye createdAt/updatedAt (puede agregarse si se requiere auditoría)

---

## 5. Unit (Módulo: unit)

**Tabla:** `units`

**Descripción:** Representa una unidad de medida para productos (kg, sacos, litros, etc.) con capacidad de conversión jerárquica.

**Enum:**
- `UnitDimension`: `MASS` | `VOLUME` | `COUNT`

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| name | varchar(100) | No | No | Nombre descriptivo (ej: "Saco 25kg") |
| symbol | varchar(10) | No | Sí | Símbolo único (ej: "sk25", "kg") |
| dimension | enum | No | No | Dimensión: MASS, VOLUME, COUNT |
| conversionFactor | decimal(18,9) | No | No | Factor de conversión a unidad base |
| allowDecimals | boolean | No | No | Si permite valores decimales (default: true) |
| isBase | boolean | No | No | Indica si es unidad de referencia (default: false) |
| baseUnitId | UUID (FK) | Sí | No | Referencia a unidad base (relación recursiva) |
| active | boolean | No | No | Si está activa (default: true) |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- `@ManyToOne() => Unit` (baseUnit, optional)
  - Referencia a la unidad base para conversión
  - Comportamiento on delete: RESTRICT (no se puede eliminar si hay derivadas)
- `@OneToMany() => Unit` (derivedUnits)
  - Unidades derivadas de esta unidad base

**Índices:**
- `uq_units_symbol`: Índice único en `symbol`

**Notas:**
- Relación recursiva para jerarquía de unidades
- Usa decimal con alta precisión (18,9) para conversiones exactas
- Usa soft delete
- allowDecimals = false para paquetes/unidades discretas

---

## Diagrama de Relaciones

```
Person (1) ──── (N) User
  │
---

## 6. Customer (Módulo: customer)

**Tabla:** `customers`

**Descripción:** Representa un cliente de la arrocera. Extiende Person con capacidades comerciales. No todos los Person son Customer, pero todos los Customer deben ser Person.

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID (PK, FK) | No | Sí | Identificador único, compartido con Person (One-to-One) |
| creditLimit | decimal(12,2) | No | No | Límite de crédito permitido para el cliente (default: 0) |
| currentBalance | decimal(12,2) | No | No | Saldo actual/deuda del cliente (default: 0, persistido) |
| paymentTermsDays | integer | No | No | Días de plazo de pago (ej: 15, 30 días, default: 0) |
| assignedSellerId | UUID (FK) | Sí | No | Vendedor asignado del cliente (ManyToOne, nullable, para App Mobile) |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- `@OneToOne() => Person (id)` 
  - Relación 1:1 con la misma PK
  - Eager loaded por defecto
  - Comportamiento on delete: CASCADE
- `@ManyToOne() => User (assignedSeller)`
  - Vendedor responsable del cliente (opcional)
  - Comportamiento on delete: SET NULL
  - Usada para filtrar clientes en App Mobile

**Métodos del Service (CustomerService):**
- `createCustomer(data)`: Crea Person primero, luego Customer con ID compartido
- `updateBalance(customerId, amount, entityManager?)`: Actualiza saldo (para Motor de Transacciones)
- `checkCreditAvailability(customerId, requestedAmount)`: Valida si hay crédito disponible
- `getStatement(customerId)`: Retorna resumen de cuenta
- `findAllBySeller(sellerId)`: Obtiene clientes filtrados por vendedor (App Mobile)

**Métodos del Repositorio (CustomerRepository):**
- `findAllBySeller(sellerId)`: Query personalizado para filtrar por vendedor asignado

**Notas:**
- Usa soft delete
- Saldo es **persistido** en DB para que App Mobile sea rápida (no se calcula desde transactions)
- Relación 1:1 con Person permite que solo algunos Person sean Customers
- Importante: Transacciones atómicas entre crear Transaction + actualizar Customer.currentBalance

---

## Diagrama de Relaciones

```
Person (1) ──── (N) User
  │
  ├─> (1) (1) Customer (Customers son Persons especializadas)
  │
  └─> Puede o no tener múltiples usuarios del sistema

Unit (1) ──── (N) Unit (self-referencing)
  │
  └─> Cada unidad puede tener unidades derivadas

Customer (N) ──── (1) User (assignedSeller)
  │
  └─> Vendedor responsable del cliente en App Mobile
```

---

---

## 7. Product (Módulo: product)

**Tabla:** `products`

**Descripción:** Representa un producto que vende la arrocera con información de precificación, inventario y gestión de imágenes en Cloudflare R2.

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| name | varchar(255) | No | No | Nombre del producto (ej: "Arroz Grado 1 - Selección Especial") |
| description | text | Sí | No | Descripción detallada del producto |
| sku | varchar(50) | No | Sí | Código único de producto para inventario |
| barcode | varchar(100) | Sí | Sí | Código de barras escaneable (opcional) |
| pricePerUnit | decimal(12,2) | No | No | Precio basado en la unidad de medida (default: 0) |
| unitId | UUID (FK) | No | No | Referencia a la unidad de medida (Kg, Saco 25kg, etc.) |
| imageUrl | varchar | Sí | No | URL pública de la imagen en Cloudflare R2 (ej: https://r2.example.com/products/...) |
| imageKey | varchar | Sí | No | Nombre del archivo en el bucket R2 (para eliminar/actualizar) |
| active | boolean | No | No | Estado activo (default: true) |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |
| deletedAt | timestamp | Sí | No | Fecha de eliminación lógica (soft delete) |

**Relaciones:**
- `@ManyToOne() => Unit`
  - Cada producto pertenece a una unidad de medida
  - Eager loaded por defecto
  - Comportamiento on delete: RESTRICT

**Métodos del Service (ProductService):**
- `create(createDto, imageFile?)`: Crea producto y sube imagen a R2 si existe
- `findAll()`: Obtiene todos los productos activos
- `findOne(id)`: Obtiene producto específico con su unidad relacionada
- `update(id, updateDto, imageFile?)`: Actualiza producto, reemplaza imagen si se proporciona nueva
- `remove(id)`: Soft delete + elimina imagen de R2
- `deleteHard(id)`: Hard delete + elimina imagen de R2

**Métodos del Repositorio (ProductRepository):**
- Implementa CRUD básico con TypeORM

**Integración Cloudflare R2:**
- Las imágenes se almacenan en R2 con estructura de carpetas: `products/<timestamp>-<filename>`
- Las URLs públicas se retornan en el campo `imageUrl`
- Las claves se almacenan en `imageKey` para posterior eliminación
- Al eliminar producto, la imagen se limpia automáticamente de R2

**Variables de Entorno Necesarias:**
```env
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=your-bucket-name
R2_PUBLIC_DOMAIN=https://your-public-domain.com
```

**Notas:**
- Usa soft delete
- Precio con precisión decimal (12,2) para exactitud financiera
- Integración con StorageService (shared) para desacoplamiento de infraestructura en la nube
- Las imágenes se sirven directamente desde CDN de Cloudflare, ahorrando ancho de banda del servidor
- Validación de archivo en el FileInterceptor de NestJS

---

## Diagrama de Relaciones

```
Person (1) ──── (N) User
  │
  ├─> (1) (1) Customer (Customers son Persons especializadas)
  │
  └─> Puede o no tener múltiples usuarios del sistema

Unit (1) ──── (N) Unit (self-referencing)
  │
  ├─> Cada unidad puede tener unidades derivadas
  │
  └─> (1) ──── (N) Product

Customer (N) ──── (1) User (assignedSeller)
  │
  └─> Vendedor responsable del cliente en App Mobile
```

---

## Servicios Compartidos

**StorageService** (Ubicación: `/backend/src/shared/infrastructure/storage/storage.service.ts`)

Proporciona métodos para subir y eliminar archivos de Cloudflare R2:
- `uploadFile(file, folder)`: Sube archivo a R2, retorna URL pública y clave
- `deleteFile(key)`: Elimina archivo de R2 por clave
- Manejo de errores con BadRequestException
- Configuración automática del cliente S3 usando variables de entorno

---

## Enums Compartidos

**Ubicación:** `/backend/src/shared/enums/`

- `RegionEnum`: 16 regiones de Chile (shared)
- `ComunasAricaY Parinacota`, etc.: Comunas por región (shared)

---

## 8. Transaction (Módulo: transaction)

**Tabla:** `transactions`

**Descripción:** Registro inmutable de transacciones financieras (ventas, pagos, anulaciones). Sigue principios de contabilidad por doble partida.

**Enums:**
- `TransactionType`: `SALE_ORDER` | `SALE` | `CUSTOMER_PAYMENT` | `CASH_SETTLEMENT` | `VOID_ADJUSTMENT`
- `PaymentMethod`: `CASH` | `TRANSFER` | `CHECK` | `DEBIT` | `CREDIT` | `INTERNAL_CREDIT`

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| documentNumber | varchar(50) | No | Sí | Número de documento único (formato: PREFIX-000001) |
| type | varchar | No | No | Tipo de transacción (enum TransactionType) |
| customerId | UUID | No | No | FK a Customer |
| userId | UUID | No | No | FK a User que creó la transacción |
| amount | decimal(15,2) | No | No | Monto total de la transacción |
| paymentMethod | varchar | Sí | No | Método de pago (enum PaymentMethod) |
| metadata | json | Sí | No | Datos adicionales (items, netAmount, taxAmount, notes, reason) |
| relatedTransactionId | UUID | Sí | No | FK a Transaction relacionada (para pagos y anulaciones) |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| isVoided | boolean | No | No | Indica si la transacción fue anulada |

**Relaciones:**
- `ManyToOne` con Customer (eager: true)
- `ManyToOne` con User (eager: true)
- `ManyToOne` con Transaction (relatedTransaction, para pagos/anulaciones)
- `OneToMany` con DebtCommitment
- `OneToMany` con Ledger

**Índices:**
- `idx_transaction_document`: Único en documentNumber
- `idx_transaction_customer`: En customerId
- `idx_transaction_type`: En type

**Notas:**
- **Sistema inmutable**: No se eliminan registros, se anulan con VOID_ADJUSTMENT
- **SALE_ORDER**: Borrador de venta, no afecta contabilidad
- **SALE**: Venta confirmada, genera asientos contables y compromisos de deuda
- **CUSTOMER_PAYMENT**: Pago registrado, reduce cuentas por cobrar

---

## 9. DebtCommitment (Módulo: transaction)

**Tabla:** `debt_commitments`

**Descripción:** Compromisos de pago asociados a una venta. Permite trackear múltiples vencimientos y métodos de pago por transacción.

**Enums:**
- `DebtStatus`: `PENDING` | `PAID` | `VOIDED`

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| transactionId | UUID | No | No | FK a Transaction (venta que generó la deuda) |
| dueDate | date | No | No | Fecha de vencimiento del compromiso |
| amount | decimal(15,2) | No | No | Monto del compromiso |
| status | varchar | No | No | Estado del compromiso (enum DebtStatus) |
| paymentMethod | varchar | Sí | No | Método de pago comprometido |
| referenceNumber | varchar(100) | Sí | No | Número de referencia (ej: número de cheque) |
| paymentTransactionId | UUID | Sí | No | FK a Transaction de pago que liquidó este compromiso |
| createdAt | timestamp | No | No | Fecha de creación (auto) |
| updatedAt | timestamp | No | No | Fecha de última actualización (auto) |

**Relaciones:**
- `ManyToOne` con Transaction

**Índices:**
- `idx_debt_status`: En status
- `idx_debt_due_date`: En dueDate

**Notas:**
- Un compromiso PAID no puede volver a pagarse (validación en service)
- Los compromisos VOIDED se generan al anular una transacción de venta
- La suma de compromisos debe igualar Transaction.amount

---

## 10. Ledger (Módulo: transaction)

**Tabla:** `ledger`

**Descripción:** Libro mayor contable con asientos de doble partida. Registro inmutable de todos los movimientos contables.

| Campo | Tipo | Nullable | Unique | Descripción |
|-------|------|----------|--------|-------------|
| id | UUID | No | Sí | Identificador único (PK) |
| accountCode | varchar(20) | No | No | Código del plan de cuentas (ej: 1.1.01) |
| debit | decimal(15,2) | No | No | Monto del débito (0 si es crédito) |
| credit | decimal(15,2) | No | No | Monto del crédito (0 si es débito) |
| transactionId | UUID | No | No | FK a Transaction que generó el asiento |
| customerId | UUID | Sí | No | FK a Customer (para auxiliares de cuenta corriente) |
| description | text | Sí | No | Descripción del asiento contable |
| createdAt | timestamp | No | No | Fecha de creación (auto) |

**Relaciones:**
- `ManyToOne` con Transaction

**Índices:**
- `idx_ledger_account`: En accountCode
- `idx_ledger_transaction`: En transactionId
- `idx_ledger_customer`: En customerId

**Plan de Cuentas:**
- `1.1.01`: Cuentas por Cobrar (ACTIVO)
- `1.1.02`: Caja Vendedores (ACTIVO)
- `1.1.03`: Banco (ACTIVO)
- `1.1.04`: Cheques por Cobrar (ACTIVO)
- `2.1.01`: IVA Débito Fiscal 19% (PASIVO)
- `4.1.01`: Ventas (INGRESO)

**Notas:**
- **Doble partida**: Para cada transacción, la suma de débitos = suma de créditos
- **Inmutable**: No se modifican ni eliminan asientos, se revierten con nuevos asientos
- **Estado de cuenta**: Se reconstruye sumando movimientos en cuenta 1.1.01 por cliente
- Tasa IVA: 19% (constante VAT_RATE en account-codes.ts)

---

## Notas Generales

- Todas las entidades incluyen timestamps de auditoría: `createdAt`, `updatedAt`
- Todas las entidades excepto `User` y `Ledger` incluyen `deletedAt` para soft delete
- UUIDs se generan automáticamente con `PrimaryGeneratedColumn('uuid')`
- Relaciones están configuradas según el modelo DDD de la aplicación
- **Customer.currentBalance** es persistido en DB para performance en App Mobile
- **Product** integra con Cloudflare R2 para gestión de imágenes escalable
- **Transacciones financieras** son atómicas usando `DataSource.transaction`
- **Sistema contable inmutable**: Registro de auditoría completo, sin eliminaciones
