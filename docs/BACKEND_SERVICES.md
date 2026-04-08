# Documentación de Servicios del Backend

## Descripción General

Este documento proporciona una guía completa de todos los servicios del backend, sus endpoints, funcionalidades y patrones de uso.

**URL Base:** `http://localhost:3000` (desarrollo)

---

## Tabla de Contenidos

1. [Servicio de Autenticación](#servicio-de-autenticación)
2. [Servicio de Personas](#servicio-de-personas)
3. [Servicio de Usuarios](#servicio-de-usuarios)
4. [Servicio de Empresas](#servicio-de-empresas)
5. [Servicio de Unidades](#servicio-de-unidades)
6. [Servicio de Clientes](#servicio-de-clientes)
7. [Servicio de Productos](#servicio-de-productos)
8. [Servicio de Regiones](#servicio-de-regiones)
9. [Servicio de Transacciones](#servicio-de-transacciones)

---

## Servicio de Autenticación

**Módulo:** `auth`  
**Ruta Base:** `/auth`

### Propósito
Maneja la autenticación basada en JWT para NextAuth y App Mobile. Valida credenciales de usuario y emite tokens.

### Endpoints

| Método | Endpoint | Descripción | Cuerpo de Solicitud | Respuesta |
|--------|----------|-------------|------------------|----------|
| POST | `/auth/login` | Autenticación de usuario | `{ userName, pass }` | `{ access_token, user: { id, userName, mail, rol } }` |

### Detalles

#### POST /auth/login
**Propósito:** Autenticar usuario con credenciales y recibir token JWT

**Solicitud:**
```json
{
  "userName": "admin",
  "pass": "password123"
}
```

**Respuesta (Éxito - 201):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "userName": "admin",
    "mail": "admin@arrocera.com",
    "rol": "ADMIN"
  }
}
```

**Respuesta (Error - 401):**
```json
{
  "statusCode": 401,
  "message": "Credenciales inválidas",
  "timestamp": "2026-02-19T22:30:00.000Z",
  "path": "/auth/login"
}
```

**Seguridad:** Todas las solicitudes posteriores deben incluir el header `Authorization: Bearer <access_token>`

---

## Servicio de Personas

**Módulo:** `person`  
**Ruta Base:** `/persons`

### Propósito
Gestiona personas naturales y personas jurídicas con información de contacto, documentos de identificación y cuentas bancarias.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/persons` | Crear nueva persona | No |
| GET | `/persons` | Obtener todas las personas | Sí |
| GET | `/persons/:id` | Obtener persona específica | Sí |
| PATCH | `/persons/:id` | Actualizar persona | Sí |
| DELETE | `/persons/:id` | Eliminar persona (soft delete) | Sí |

### Estructura de la Entidad

**Campos de Persona:**
- `id` (UUID) - Identificador único
- `type` (enum) - NATURAL o COMPANY
- `firstName` (string) - Nombre o nombre principal
- `lastName` (string, opcional) - Apellido
- `businessName` (string, opcional) - Razón social
- `documentType` (enum) - RUN, RUT, PASAPORTE, OTRO
- `documentNumber` (string) - Número de identificación
- `email` (string, opcional) - Email de contacto
- `phone` (string, opcional) - Teléfono de contacto
- `address` (string, opcional) - Dirección física
- `region` (enum) - Región de Chile
- `commune` (string, opcional) - Comuna
- `bankAccounts` (array, opcional) - Detalles de cuentas bancarias

### Detalles

#### POST /persons
**Crear nueva persona**

**Solicitud:**
```json
{
  "type": "NATURAL",
  "firstName": "Juan",
  "lastName": "Pérez",
  "documentType": "RUT",
  "documentNumber": "12345678-9",
  "email": "juan@example.com",
  "phone": "+56912345678",
  "address": "Calle Principal 123",
  "region": "Metropolitana",
  "commune": "Santiago"
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "type": "NATURAL",
    "firstName": "Juan",
    "lastName": "Pérez",
    ...
    "createdAt": "2026-02-19T22:30:00.000Z",
    "updatedAt": "2026-02-19T22:30:00.000Z"
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /persons
**Obtener todas las personas**

**Respuesta (200):**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "type": "NATURAL",
      "firstName": "Juan",
      ...
    },
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "type": "COMPANY",
      "businessName": "Arrocera XYZ",
      ...
    }
  ],
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /persons/:id
**Obtener persona específica**

**Respuesta (200):**
```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "type": "NATURAL",
    "firstName": "Juan",
    ...
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### PATCH /persons/:id
**Actualizar detalles de la persona**

**Solicitud:** (Cualquier campo es opcional)
```json
{
  "email": "newemail@example.com",
  "phone": "+56987654321"
}
```

#### DELETE /persons/:id
**Eliminación lógica (marca timestamp deletedAt)**

**Respuesta (200):**
```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "deletedAt": "2026-02-19T22:30:00.000Z"
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

---

## Servicio de Usuarios

**Módulo:** `user`  
**Ruta Base:** `/users`

### Propósito
Gestiona usuarios del sistema (administradores, operadores/vendedores) con credenciales de autenticación y referencias opcionales a personas.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/users` | Crear nuevo usuario | Sí (ADMIN) |
| GET | `/users` | Obtener todos los usuarios | Sí |
| GET | `/users/:id` | Obtener usuario específico | Sí |
| PATCH | `/users/:id` | Actualizar usuario | Sí |
| DELETE | `/users/:id` | Eliminar usuario (soft delete) | Sí (ADMIN) |

### Estructura de la Entidad

**Campos de Usuario:**
- `id` (UUID) - Identificador único
- `userName` (string) - Nombre de usuario para login
- `pass` (string) - Contraseña (hasheada)
- `mail` (string) - Correo electrónico
- `rol` (enum) - ADMIN o SELLER
- `person` (opcional) - Referencia a entidad Person
- `deletedAt` (opcional) - Timestamp de eliminación lógica

### Detalles

#### POST /users
**Crear nuevo usuario del sistema**

**Nota:** el flujo obliga a crear una persona asociada en el mismo momento. El cliente debe enviar los datos de la persona dentro de la misma petición; si el DNI ya existe en otra persona, se retornará un error *409 Conflict* indicando duplicidad.

**Regla de negocio:** cuando el campo `rol` se establece en `SELLER`, el backend crea automáticamente un registro relacionado en `sellers` con comisión inicial `0.00` y un historial de comisión vacío.

**Solicitud:**
```json
{
  "userName": "seller01",
  "pass": "SecurePassword123",
  "mail": "seller@arrocera.com",
  "rol": "SELLER",
  "person": {
    "firstName": "Juan",
    "lastName": "Pérez",
    "documentType": "RUT",
    "documentNumber": "12345678-9",
    "phone": "+56912345678"
  }
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "770e8400-e29b-41d4-a716-446655440002",
    "userName": "seller01",
    "mail": "seller@arrocera.com",
    "rol": "SELLER",
    "person": { /* datos de person */ }
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /users
**Listar todos los usuarios del sistema**

**Respuesta (200):** Retorna array de usuarios

#### GET /users/:id
**Obtener detalles del usuario con persona relacionada**

#### PATCH /users/:id
**Actualizar información del usuario**

**Solicitud:** (Campos opcionales)
```json
{
  "mail": "newemail@arrocera.com",
  "rol": "ADMIN"
}
```

#### DELETE /users/:id
**Eliminación lógica del usuario**

---

## Servicio de Empresas

**Módulo:** `company`  
**Ruta Base:** `/companies`

### Propósito
Gestiona la información de la arrocera incluyendo identificación legal y detalles bancarios.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/companies` | Crear empresa | Sí (ADMIN) |
| GET | `/companies` | Listar todas las empresas | Sí |
| GET | `/companies/:id` | Obtener detalles de empresa | Sí |
| PATCH | `/companies/:id` | Actualizar empresa | Sí (ADMIN) |
| DELETE | `/companies/:id` | Eliminar empresa (soft delete) | Sí (ADMIN) |

### Estructura de la Entidad

**Campos de Empresa:**
- `id` (UUID) - Identificador único
- `razonSocial` (string) - Nombre legal de la empresa
- `rut` (string, único) - RUT (Impuesto chileno)
- `giro` (string) - Línea de negocio
- `direccionLegal` (string) - Domicilio legal
- `telefono` (string) - Número de teléfono
- `emailCorporativo` (string) - Email corporativo
- `bankAccounts` (array) - Información bancaria
- `logoUrl` (string, opcional) - URL del logo

### Detalles

#### POST /companies
**Registrar empresa**

**Solicitud:**
```json
{
  "razonSocial": "Arrocera Central S.A.",
  "rut": "12345678-9",
  "giro": "Producción y distribución de arroz",
  "direccionLegal": "Av. Principal 456, Santiago",
  "telefono": "+56212345678",
  "emailCorporativo": "info@arroceracentral.cl",
  "bankAccounts": [
    {
      "bankName": "Banco de Chile",
      "accountType": "Cuenta Corriente",
      "accountNumber": "123456789"
    }
  ]
}
```

#### GET /companies
**Listar todas las empresas registradas**

#### GET /companies/:id
**Obtener detalles específicos de empresa**

#### PATCH /companies/:id
**Actualizar información de empresa**

#### DELETE /companies/:id
**Eliminación lógica de empresa**

---

## Servicio de Unidades

**Módulo:** `unit`  
**Ruta Base:** `/units`

### Propósito
Gestiona unidades de medida para productos (kg, sacos, litros, paquetes) con jerarquías de conversión.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/units` | Crear nueva unidad | Sí (ADMIN) |
| GET | `/units` | Listar todas las unidades | Sí |
| GET | `/units/:id` | Obtener detalles de unidad | Sí |
| PATCH | `/units/:id` | Actualizar unidad | Sí (ADMIN) |
| DELETE | `/units/:id` | Eliminar unidad (soft delete) | Sí (ADMIN) |

### Estructura de la Entidad

**Campos de Unidad:**
- `id` (UUID) - Identificador único
- `name` (string) - Nombre completo de la unidad (ej: "Saco 25kg")
- `symbol` (string, único) - Símbolo corto (ej: "sk25", "kg")
- `dimension` (enum) - MASS, VOLUME o COUNT
- `conversionFactor` (decimal) - Factor de conversión a unidad base
- `allowDecimals` (boolean) - Permitir cantidades decimales
- `isBase` (boolean) - Es esta la unidad base
- `active` (boolean) - Estado activo
- `baseUnit` (FK opcional) - Unidad padre para conversión
- `derivedUnits` (opcional) - Unidades derivadas de esta

### Detalles

#### POST /units
**Crear nueva unidad de medida**

**Solicitud:**
```json
{
  "name": "Saco 25kg",
  "symbol": "sk25",
  "dimension": "MASS",
  "conversionFactor": 25,
  "allowDecimals": false,
  "isBase": false,
  "active": true,
  "baseUnitId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Respuesta (201):** Unidad creada con ID

#### GET /units
**Listar todas las unidades disponibles con jerarquías**

**Respuesta:** Muestra unidades agrupadas por dimensión con relaciones de conversión

#### GET /units/:id
**Obtener unidad específica con unidades derivadas**

#### PATCH /units/:id
**Actualizar propiedades de unidad**

#### DELETE /units/:id
**Eliminación lógica de unidad (si no tiene conversiones activas)**

**Nota:** Las unidades no pueden ser eliminadas si tienen conversiones activas en el sistema.

---

## Servicio de Clientes

**Módulo:** `customer`  
**Ruta Base:** `/customers`

### Propósito
Gestiona relaciones con clientes con gestión de crédito, seguimiento de saldo y asignación de vendedor para App Mobile.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/customers` | Registrar nuevo cliente | Sí |
| GET | `/customers` | Listar clientes (filtrado por rol vendedor) | Sí |
| GET | `/customers/:id` | Obtener detalles del cliente | Sí |
| GET | `/customers/:id/statement` | Obtener estado de cuenta | Sí |
| PATCH | `/customers/:id` | Actualizar información del cliente | Sí |
| DELETE | `/customers/:id` | Eliminar cliente (soft delete) | Sí (ADMIN) |

### Estructura de la Entidad

**Campos de Cliente:**
- `id` (UUID, compartido con Person) - Identificador único
- `person` (FK 1:1) - Datos de persona asociada
- `creditLimit` (decimal) - Crédito máximo permitido
- `currentBalance` (decimal) - **Saldo persistido** deuda actual
- `paymentTermsDays` (integer) - Plazo de pago (15, 30, etc.)
- `assignedSeller` (FK opcional a User) - Vendedor responsable
- `timestamps` - createdAt, updatedAt, deletedAt

### Características Principales

**Estrategia de Saldo Persistido:** 
- `currentBalance` es **persistido en BD** para performance en App Mobile
- Actualizado atómicamente cuando se crean transacciones
- Evita búsquedas costosas en tabla de transacciones

**Asignación de Vendedor:**
- Si el rol del usuario es SELLER, automáticamente filtra a sus clientes asignados
- Usuarios ADMIN ven todos los clientes

### Detalles

#### POST /customers
**Registrar nuevo cliente**

**Solicitud:** Combina campos de Person + Customer
```json
{
  "personType": "NATURAL",
  "firstName": "Roberto",
  "lastName": "González",
  "documentType": "RUT",
  "documentNumber": "18765432-1",
  "email": "roberto@example.com",
  "phone": "+56987654321",
  "address": "Camino Rural 789",
  "region": "Metropolitana",
  "commune": "Maipú",
  "creditLimit": 5000000,
  "paymentTermsDays": 30,
  "assignedSellerId": "770e8400-e29b-41d4-a716-446655440002"
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "880e8400-e29b-41d4-a716-446655440003",
    "person": { /* datos de person */ },
    "creditLimit": 5000000,
    "currentBalance": 0,
    "paymentTermsDays": 30,
    "assignedSeller": { /* datos de usuario */ }
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /customers
**Listar clientes**

**Parámetros de Consulta:**
- `role`: Si es SELLER, automáticamente filtra a clientes asignados
- `search` (opcional): texto libre que busca en nombre, apellido, razón social o DNI
- `limit` (opcional): número máximo de registros devueltos
- `offset` (opcional): desplazamiento para paginación
- `sellerId` (opcional): filtrar clientes asignados a un vendedor específico

**Respuesta (200):** Array de objetos cliente

#### GET /customers/:id
**Obtener detalles de cuenta del cliente**

**Respuesta (200):**
```json
{
  "data": {
    "id": "880e8400-e29b-41d4-a716-446655440003",
    "person": { /* datos completos de person */ },
    "creditLimit": 5000000,
    "currentBalance": 1250000,
    "paymentTermsDays": 30,
    "availableCredit": 3750000,
    "assignedSeller": { /* info del vendedor */ }
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /customers/:id/statement
**Obtener estado de cuenta**

**Respuesta (200):**
```json
{
  "data": {
    "customerId": "880e8400-e29b-41d4-a716-446655440003",
    "customerName": "Roberto González",
    "creditLimit": 5000000,
    "currentBalance": 1250000,
    "availableCredit": 3750000,
    "paymentTermsDays": 30,
    "lastTransactionDate": "2026-02-18T10:30:00.000Z",
    "accountStatus": "ACTIVO"
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### PATCH /customers/:id
**Actualizar información del cliente**

**Solicitud:** (Campos opcionales)
```json
{
  "creditLimit": 6000000,
  "paymentTermsDays": 45,
  "assignedSellerId": "new-seller-id"
}
```

#### DELETE /customers/:id
**Eliminación lógica del perfil del cliente**

---

## 7. Servicio de Productos

**Módulo:** `product`  
**Ruta Base:** `/products`

### Propósito
Gestiona el catálogo de productos con información de precios, unidades de medida e integración con Cloudflare R2 para almacenamiento de imágenes de productos.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| POST | `/products` | Crear nuevo producto con imagen | Sí |
| GET | `/products` | Listar todos los productos | No |
| GET | `/products/:id` | Obtener detalles de producto | No |
| PATCH | `/products/:id` | Actualizar producto | Sí |
| DELETE | `/products/:id` | Eliminar producto (soft delete) | Sí |

### Estructura de la Entidad

**Campos de Producto:**
- `id` (UUID) - Identificador único
- `name` (string) - Nombre del producto
- `description` (text, opcional) - Descripción detallada
- `sku` (string, único) - Código de producto para inventario
- `pricePerUnit` (decimal) - Precio según unidad de medida
- `unit` (FK) - Referencia a la unidad (Kg, Saco, etc.)
- `imageUrl` (string, opcional) - URL pública en Cloudflare R2
- `imageKey` (string, opcional) - Clave del archivo en R2
- `active` (boolean) - Estado del producto
- `timestamps` - createdAt, updatedAt, deletedAt

### Detalles

#### POST /products
**Crear nuevo producto con imagen**

**Solicitud:** (multipart/form-data)
```
{
  "name": "Arroz Grado 1 - Selección Especial",
  "description": "Arroz de excelente calidad, apto para consumo directo",
  "sku": "ARZ-G1-SS",
  "barcode": "1234567890123",
  "pricePerUnit": 1250.50,
  "unitId": "550e8400-e29b-41d4-a716-446655440000",
  "image": [archivo binario]
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "990e8400-e29b-41d4-a716-446655440004",
    "name": "Arroz Grado 1 - Selección Especial",
    "description": "Arroz de excelente calidad, apto para consumo directo",
    "sku": "ARZ-G1-SS",
    "barcode": "1234567890123",
    "pricePerUnit": 1250.50,
    "unit": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Kilogramo",
      "symbol": "kg"
    },
    "imageUrl": "https://your-r2-domain.com/products/1708345200000-arroz-grado-1.jpg",
    "imageKey": "products/1708345200000-arroz-grado-1.jpg",
    "active": true,
    "createdAt": "2026-02-19T22:30:00.000Z",
    "updatedAt": "2026-02-19T22:30:00.000Z"
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /products
**Listar todos los productos disponibles**

**Respuesta (200):** Array de objetos producto con información de unidad

#### GET /products/:id
**Obtener detalles específicos del producto**

**Respuesta (200):**
```json
{
  "data": {
    "id": "990e8400-e29b-41d4-a716-446655440004",
    "name": "Arroz Grado 1 - Selección Especial",
    "description": "Arroz de excelente calidad, apto para consumo directo",
    "sku": "ARZ-G1-SS",
    "barcode": "1234567890123",
    "pricePerUnit": 1250.50,
    "unit": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Kilogramo",
      "symbol": "kg",
      "dimension": "MASS"
    },
    "imageUrl": "https://your-r2-domain.com/products/1708345200000-arroz-grado-1.jpg",
    "active": true
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### PATCH /products/:id
**Actualizar información del producto**

**Solicitud:** (multipart/form-data - campos opcionales)
```
{
  "name": "Arroz Grado 1 Premium",
  "pricePerUnit": 1350.00,
  "barcode": "9999999999999",      
  "image": [archivo binario opcional]
}
```

**Campos adicionales:**
- `barcode` (string opcional) para actualizar el código de barras.

**Nota:** Si se proporciona una nueva imagen, la anterior se elimina automáticamente de Cloudflare R2.

**Campos adicionales:**
- `barcode` (string opcional): código de barras del producto.

#### DELETE /products/:id
**Eliminación lógica del producto**

**Respuesta (200):**
```json
{
  "data": {
    "id": "990e8400-e29b-41d4-a716-446655440004",
    "message": "Producto eliminado exitosamente"
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

**Nota:** La imagen se elimina automáticamente de Cloudflare R2.

### Características Principales

**Integración Cloudflare R2:**
- Almacenamiento escalable de imágenes en la nube
- URLs públicas optimizadas con CDN global
- Eliminación automática de imágenes al actualizar o eliminar productos
- Estructuración de carpetas por tipo: `products/<timestamp>-<filename>`

**Validación:**
- SKU único en el sistema
- Precio con precisión decimal
- Unidad de medida debe existir en la BD
- Imágenes validadas por FileInterceptor

---

## 8. Servicio de Regiones

**Módulo:** `regions`  
**Ruta Base:** `/regions`

### Propósito
Proporciona acceso de solo lectura a las regiones y municipios de Chile para selección de dirección.

### Endpoints

| Método | Endpoint | Descripción | Autenticación Requerida |
|--------|----------|-------------|------------------------|
| GET | `/regions` | Listar todas las regiones | No |
| GET | `/regions/:region/comunas` | Obtener comunas de región | No |

### Estructura de Datos

**Regiones:** 16 regiones administrativas de Chile

**Comunas:** Municipios dentro de cada región

### Detalles

#### GET /regions
**Listar todas las regiones disponibles**

**Respuesta (200):**
```json
{
  "data": [
    { "id": 1, "name": "Arica y Parinacota" },
    { "id": 2, "name": "Tarapacá" },
    { "id": 13, "name": "Metropolitana de Santiago" },
    ...
  ],
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

#### GET /regions/:region/comunas
**Obtener todas las comunas (municipios) en una región**

**Respuesta (200):**
```json
{
  "data": {
    "region": "Metropolitana de Santiago",
    "comunas": [
      "Santiago",
      "Providencia",
      "Ñuñoa",
      "Maipú",
      "Puente Alto",
      ...
    ]
  },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

---

## Formato Global de Respuesta

Todas las respuestas de API siguen una estructura de envoltorio unificada:

### Respuesta de Éxito
```json
{
  "data": { /* datos específicos del endpoint */ },
  "timestamp": "2026-02-19T22:30:00.000Z"
}
```

### Respuesta de Error
```json
{
  "statusCode": 400,
  "message": "Descripción del error",
  "timestamp": "2026-02-19T22:30:00.000Z",
  "path": "/endpoint"
}
```

---

## Header de Autenticación

Todos los endpoints marcados como **Autenticación Requerida** necesitan este header:

```
Authorization: Bearer <jwt_token>
```

**Ejemplo:**
```bash
curl -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  http://localhost:3000/customers
```

---

## Códigos de Error

| Código | Significado |
|--------|------------|
| 200 | OK - Solicitud exitosa |
| 201 | Creado - Recurso creado exitosamente |
| 400 | Solicitud Incorrecta - Entrada inválida |
| 401 | No Autorizado - Token ausente/inválido |
| 403 | Prohibido - Permisos insuficientes |
| 404 | No Encontrado - Recurso no encontrado |
| 500 | Error Interno del Servidor |

---

## Límite de Velocidad

Actualmente no implementado. El deployment de producción debe incluir limitación de velocidad por IP/usuario.

---

## Servicio de Transacciones

**Módulo:** `transaction`  
**Ruta Base:** `/transactions`  
**Requiere Autenticación:** ✅ Sí (JWT Bearer Token)

### Propósito
Motor transaccional para operaciones financieras con contabilidad por doble partida. Registra ventas, pagos, compromisos de deuda y genera libros contables inmutables.

### Características
- **Inmutabilidad**: No se eliminan registros, se anulan con VOID_ADJUSTMENT
- **Atomicidad**: Todas las operaciones usan transacciones de base de datos
- **Doble Partida**: Cada transacción genera asientos balanceados (débitos = créditos)
- **Trazabilidad**: Histórico completo de movimientos por cliente

### Endpoints

| Método | Endpoint | Auth | Descripción |
|--------|----------|------|-------------|
| POST | `/transactions/sale-order` | ✅ | Crear nota de venta (borrador) |
| POST | `/transactions/sale` | ✅ | Crear venta confirmada (afecta contabilidad) |
| POST | `/transactions/payment` | ✅ | Registrar pago de cliente |
| POST | `/transactions/void` | ✅ | Anular una transacción |
| GET | `/transactions` | ✅ | Listar todas las transacciones |
| GET | `/transactions/:id` | ✅ | Obtener una transacción con relaciones |
| GET | `/transactions/customer/:customerId/statement` | ✅ | Obtener estado de cuenta de cliente |
| GET | `/transactions/customer/:customerId/pending-debts` | ✅ | Obtener deudas pendientes de cliente |

---

### POST /transactions/sale-order
**Propósito:** Crear una nota de venta (borrador) que NO afecta la contabilidad ni genera compromisos de deuda.

**Solicitud:**
```json
{
  "customerId": "uuid-del-cliente",
  "userId": "uuid-del-vendedor",
  "amount": 119000,
  "paymentMethod": "INTERNAL_CREDIT",
  "metadata": {
    "items": [
      {
        "productId": "uuid-producto",
        "productName": "Arroz Grado 1",
        "quantity": 50,
        "unitPrice": 2000,
        "total": 100000
      }
    ],
    "netAmount": 100000,
    "taxAmount": 19000,
    "notes": "Nota de venta para aprobación"
  }
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "uuid-transaccion",
    "documentNumber": "NV-000001",
    "type": "SALE_ORDER",
    "customerId": "uuid-del-cliente",
    "userId": "uuid-del-vendedor",
    "amount": 119000,
    "paymentMethod": "INTERNAL_CREDIT",
    "metadata": { ... },
    "createdAt": "2026-02-19T10:00:00Z",
    "isVoided": false,
    "customer": { ... },
    "user": { ... }
  },
  "timestamp": "2026-02-19T10:00:00.000Z"
}
```

**Notas:**
- No genera asientos en Ledger
- No crea DebtCommitments
- No afecta Customer.currentBalance
- Útil para cotizaciones y notas de venta pre-aprobación

---

### POST /transactions/sale
**Propósito:** Crear una venta confirmada que registra ingresos, IVA, cuentas por cobrar y compromisos de deuda.

**Solicitud:**
```json
{
  "customerId": "uuid-del-cliente",
  "userId": "uuid-del-vendedor",
  "amount": 595000,
  "paymentTerms": [
    {
      "dueDate": "2026-03-01",
      "amount": 297500,
      "paymentMethod": "CHECK",
      "metadata": {
        "bank": "Banco de Chile",
        "checkNumber": "12345678"
      }
    },
    {
      "dueDate": "2026-03-15",
      "amount": 297500,
      "paymentMethod": "INTERNAL_CREDIT"
    }
  ],
  "metadata": {
    "items": [
      {
        "productId": "uuid",
        "productName": "Arroz Grado 1",
        "quantity": 250,
        "unitPrice": 2000,
        "total": 500000
      }
    ],
    "netAmount": 500000,
    "taxAmount": 95000,
    "notes": "Venta confirmada con 2 vencimientos"
  }
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "uuid-transaccion",
    "documentNumber": "VTA-000001",
    "type": "SALE",
    "amount": 595000,
    "createdAt": "2026-02-19T10:05:00Z",
    "debtCommitments": [
      {
        "id": "uuid-commitment-1",
        "dueDate": "2026-03-01",
        "amount": 297500,
        "status": "PENDING",
        "paymentMethod": "CHECK",
        "referenceNumber": "12345678"
      },
      {
        "id": "uuid-commitment-2",
        "dueDate": "2026-03-15",
        "amount": 297500,
        "status": "PENDING",
        "paymentMethod": "INTERNAL_CREDIT"
      }
    ],
    "ledgerEntries": [
      {
        "accountCode": "4.1.01",
        "debit": 0,
        "credit": 500000,
        "description": "Venta VTA-000001"
      },
      {
        "accountCode": "2.1.01",
        "debit": 0,
        "credit": 95000,
        "description": "IVA Venta VTA-000001"
      },
      {
        "accountCode": "1.1.04",
        "debit": 297500,
        "credit": 0,
        "description": "Cta. Cte. VTA-000001 - Vence 2026-03-01"
      },
      {
        "accountCode": "1.1.01",
        "debit": 297500,
        "credit": 0,
        "description": "Cta. Cte. VTA-000001 - Vence 2026-03-15"
      }
    ]
  },
  "timestamp": "2026-02-19T10:05:00.000Z"
}
```

**Flujo Contable:**
1. CRÉDITO en cuenta 4.1.01 (Ventas) por netAmount
2. CRÉDITO en cuenta 2.1.01 (IVA) por taxAmount
3. DÉBITO en cuenta 1.1.01 o 1.1.04 (A/R o Cheques) por cada compromiso de pago
4. Incrementa Customer.currentBalance por amount total

**Validaciones:**
- La suma de paymentTerms.amount debe igualar amount total
- customerId debe existir
- userId debe existir

---

### POST /transactions/payment
**Propósito:** Registrar un pago de cliente que reduce su deuda y actualiza el saldo.

**Solicitud:**
```json
{
  "debtCommitmentId": "uuid-del-compromiso",
  "customerId": "uuid-del-cliente",
  "userId": "uuid-del-vendedor",
  "amount": 297500,
  "paymentMethod": "TRANSFER",
  "metadata": {
    "bank": "Banco Santander",
    "notes": "Transferencia recibida"
  }
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "uuid-pago",
    "documentNumber": "COB-000001",
    "type": "CUSTOMER_PAYMENT",
    "amount": 297500,
    "paymentMethod": "TRANSFER",
    "relatedTransactionId": "uuid-venta-original",
    "ledgerEntries": [
      {
        "accountCode": "1.1.03",
        "debit": 297500,
        "credit": 0,
        "description": "Pago recibido COB-000001"
      },
      {
        "accountCode": "1.1.01",
        "debit": 0,
        "credit": 297500,
        "description": "Pago aplicado COB-000001"
      }
    ]
  },
  "timestamp": "2026-02-19T10:10:00.000Z"
}
```

**Flujo Contable:**
1. DÉBITO en cuenta correspondiente al método de pago:
   - CASH → 1.1.02 (Caja Vendedores)
   - TRANSFER → 1.1.03 (Banco)
   - CHECK → 1.1.04 (Cheques por Cobrar)
2. CRÉDITO en cuenta 1.1.01 (Cuentas por Cobrar)
3. Reduce Customer.currentBalance por amount
4. Marca DebtCommitment.status = PAID

**Validaciones:**
- debtCommitmentId debe existir y estar PENDING
- amount no puede exceder DebtCommitment.amount
- No se puede pagar un compromiso ya PAID o VOIDED

---

### POST /transactions/void
**Propósito:** Anular una transacción existente revirtiendo sus asientos contables.

**Solicitud:**
```json
{
  "transactionId": "uuid-transaccion-a-anular",
  "userId": "uuid-del-usuario",
  "reason": "Error en cantidad de producto"
}
```

**Respuesta (201):**
```json
{
  "data": {
    "id": "uuid-anulacion",
    "documentNumber": "ANU-000001",
    "type": "VOID_ADJUSTMENT",
    "amount": 595000,
    "relatedTransactionId": "uuid-transaccion-anulada",
    "metadata": {
      "reason": "Error en cantidad de producto"
    },
    "ledgerEntries": [
      // Asientos invertidos de la transacción original
    ]
  },
  "timestamp": "2026-02-19T10:15:00.000Z"
}
```

**Efectos:**
- Marca Transaction.isVoided = true en la original
- Marca DebtCommitment.status = VOIDED en compromisos asociados
- Invierte asientos contables (débitos ↔ créditos)
- Revierte Customer.currentBalance

---

### GET /transactions
**Propósito:** Listar todas las transacciones del sistema ordenadas por fecha descendente.

**Respuesta (200):**
```json
{
  "data": [
    {
      "id": "uuid",
      "documentNumber": "VTA-000005",
      "type": "SALE",
      "amount": 495000,
      "customer": { ... },
      "user": { ... },
      "createdAt": "2026-02-19T10:00:00Z"
    }
  ],
  "timestamp": "2026-02-19T10:20:00.000Z"
}
```

---

### GET /transactions/:id
**Propósito:** Obtener una transacción específica con todas sus relaciones.

**Respuesta (200):**
```json
{
  "data": {
    "id": "uuid",
    "documentNumber": "VTA-000001",
    "type": "SALE",
    "amount": 595000,
    "customer": { ... },
    "user": { ... },
    "debtCommitments": [...],
    "ledgerEntries": [...],
    "createdAt": "2026-02-19T10:00:00Z"
  },
  "timestamp": "2026-02-19T10:25:00.000Z"
}
```

---

### GET /transactions/customer/:customerId/statement
**Propósito:** Reconstruir el estado de cuenta de un cliente desde el libro mayor (cuenta 1.1.01).

**Respuesta (200):**
```json
{
  "data": {
    "customer": {
      "id": "uuid",
      "name": "Cliente Ejemplo S.A.",
      "currentBalance": 595000
    },
    "balance": 595000,
    "movements": [
      {
        "date": "2026-02-19T10:05:00Z",
        "documentNumber": "VTA-000001",
        "type": "SALE",
        "debit": 595000,
        "credit": 0,
        "balance": 595000
      },
      {
        "date": "2026-02-19T10:10:00Z",
        "documentNumber": "COB-000001",
        "type": "CUSTOMER_PAYMENT",
        "debit": 0,
        "credit": 297500,
        "balance": 297500
      }
    ]
  },
  "timestamp": "2026-02-19T10:30:00.000Z"
}
```

**Nota:** El balance se reconstruye sumando (débitos - créditos) de cuenta 1.1.01 con customerId.

---

### GET /transactions/customer/:customerId/pending-debts
**Propósito:** Listar compromisos de deuda pendientes de un cliente ordenados por fecha de vencimiento.

**Respuesta (200):**
```json
{
  "data": [
    {
      "id": "uuid-commitment",
      "dueDate": "2026-03-01",
      "amount": 297500,
---

### GET /transactions/pending-payments-summary
**Propósito:** Resumen agrupado por cliente de deudas pendientes (total y próxima fecha de vencimiento).

**Respuesta (200):**
```json
{
  "data": [
    {
      "customerId": "uuid-cliente",
      "customerName": "Cliente Ejemplo",
      "totalPending": 450000,
      "nextDue": "2026-03-10T00:00:00Z"
    }
  ],
  "timestamp": "2026-02-23T15:00:00.000Z"
}
```

---

### GET /transactions/sales-summary?from=YYYY-MM-DD
**Propósito:** Resumen de monto total de ventas por día a partir de la fecha indicada.

**Respuesta (200):**
```json
{
  "data": [
    { "date": "2026-02-23", "total": 1250000 }
  ],
  "timestamp": "2026-02-23T15:01:00.000Z"
}
```

---

### GET /products/barcode/:code
**Propósito:** Buscar un producto activo por su código de barras.

**Respuesta (200):**
```json
{
  "data": null | { "id": "uuid", "name": "Arroz" },
  "timestamp": "..."
}
```
---

### GET /transactions/sale-orders
**Propósito:** Obtener todas las notas de venta (tipo `SALE_ORDER`) en orden descendente.

**Respuesta (200):**
```json
{
  "data": [
    {
      "id": "uuid",
      "documentNumber": "NV-000123",
      "type": "SALE_ORDER",
      "amount": 150000,
      "customer": { "id": "...", "name": "Cliente" },
      "user": { "id": "...", "name": "Vendedor" },
      "createdAt": "2026-02-23T12:00:00Z"
    }
  ],
  "timestamp": "2026-02-23T12:01:00.000Z"
}
```

---

### GET /transactions/sales
**Propósito:** Obtener todas las ventas confirmadas (`SALE`).

**Respuesta (200):** similar al endpoint anterior pero con `type: SALE`.

---

### GET /transactions/credit-notes
**Propósito:** Obtener todas las notas de crédito (`CREDIT_NOTE`) emitidas.

**Respuesta (200):** similar al anterior con `type: CREDIT_NOTE`.
      "status": "PENDING",
      "paymentMethod": "CHECK",
      "referenceNumber": "12345678",
      "transaction": {
        "documentNumber": "VTA-000001",
        "type": "SALE"
      }
    }
  ],
  "timestamp": "2026-02-19T10:35:00.000Z"
}
```

---

### Tipos de Transacción

| Tipo | Prefijo | Descripción | Afecta Contabilidad | Crea Compromisos |
|------|---------|-------------|---------------------|------------------|
| SALE_ORDER | NV | Nota de venta (borrador) | ❌ | ❌ |
| SALE | VTA | Venta confirmada | ✅ | ✅ |
| CUSTOMER_PAYMENT | COB | Pago de cliente | ✅ | ❌ |
| CASH_SETTLEMENT | LIQ | Liquidación de caja | ✅ | ❌ |
| VOID_ADJUSTMENT | ANU | Anulación de transacción | ✅ (Invierte) | ❌ |

---

### Plan de Cuentas

| Código | Nombre | Tipo | Uso |
|--------|--------|------|-----|
| 1.1.01 | Cuentas por Cobrar | ACTIVO | Crédito interno, deuda a futuro |
| 1.1.02 | Caja Vendedores | ACTIVO | Efectivo recibido por vendedores |
| 1.1.03 | Banco | ACTIVO | Transferencias y depósitos |
| 1.1.04 | Cheques por Cobrar | ACTIVO | Cheques a fecha recibidos |
| 2.1.01 | IVA Débito Fiscal | PASIVO | IVA 19% recaudado en ventas |
| 4.1.01 | Ventas | INGRESO | Ingresos por ventas (neto sin IVA) |

---

### Errores Comunes

| Código | Mensaje | Causa |
|--------|---------|-------|
| 404 | Cliente no encontrado | customerId inválido |
| 404 | Compromiso de deuda no encontrado | debtCommitmentId inválido |
| 400 | La suma de los términos de pago no coincide | paymentTerms no suma amount |
| 400 | Este compromiso ya fue pagado | Intentar pagar compromiso PAID |
| 400 | El monto de pago excede el compromiso de deuda | amount > DebtCommitment.amount |

---

## Rate Limiting

Actualmente no implementado. El deployment de producción debe incluir limitación de velocidad por IP/usuario.

---

## Base de Datos

**Tipo:** SQLite (desarrollo)  
**Ubicación:** `/backend/data/db.sqlite`  
**Sincronización automática:** Habilitada (esquema se sincroniza con definiciones de entidades)

---

## Historial de Versiones

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0.0 | 2026-02-19 | Lanzamiento inicial del backend con servicios principales |

