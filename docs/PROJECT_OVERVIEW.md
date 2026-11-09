> **Nota (actualizada):** la app de vendedor es hoy `web-seller` (Next.js). Las menciones a "Mobile Seller" / Expo describen una versión anterior y deben leerse como historia. La seguridad y los permisos por rol están en [SECURITY.md](SECURITY.md).

# Sales AYG - Documentación del Proyecto

## 📋 Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Arquitectura](#arquitectura)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Monorepo](#estructura-del-monorepo)
- [Aplicaciones Incluidas](#aplicaciones-incluidas)
  - [Backend](#backend)
  - [Mobile Seller](#mobile-seller)
  - [Web Admin](#web-admin)
- [Instalación y Setup](#instalación-y-setup)
- [Flujos de Trabajo](#flujos-de-trabajo)
- [Documentación Relacionada](#documentación-relacionada)

---

## 🎯 Descripción General

**Sales AYG** es un sistema integral de gestión de ventas para empresas arroceras, diseñado como un **monorepo** que integra tres aplicaciones independientes pero interconectadas:

1. **Backend REST API** - Servidor centralizado que gestiona datos y lógica de negocio
2. **Mobile Seller App** - Aplicación móvil para vendedores de campo
3. **Web Admin Panel** - Panel administrativo para gestión centralizada

El proyecto está optimizado para la industria agrícola chilena, con soporte para estándares locales (RUT, códigos de región, etc.).

---

## 🏗️ Arquitectura

### Estructura Monorepo

```
sales-ayg/
├── backend/          (NestJS REST API)
├── mobile-seller/    (React Native + Expo)
├── web-admin/        (Next.js)
└── doc/              (Documentación centralizada)
```

### Patrón de Comunicación

```
┌─────────────────────────────────────────────┐
│         Backend API (NestJS)                │
│  - REST Endpoints                           │
│  - JWT Authentication                       │
│  - Persistent Database (TypeORM)             │
└───────────────────┬───────────────────────┘
          │                      │
          │                      │
    ┌─────┴─────┐         ┌──────┴──────┐
    │            │         │             │
┌───▼──────┐  ┌──▼──────┐
│Mobile    │  │Web      │
│Seller    │  │Admin    │
│App       │  │Panel    │
│(Expo)    │  │(Next.js)│
└──────────┘  └─────────┘
```

### Flujo de Datos

- **Mobile ↔ Backend**: Sincronización de transacciones, consultas de inventario, autenticación
- **Web Admin ↔ Backend**: Gestión de empresas, clientes, productos, reportes
- **Offline-First (Mobile)**: La app móvil puede operar sin conexión con sincronización posterior

---

## 💻 Stack Tecnológico

### Tecnologías Generales

| Componente | Tecnología | Versión |
|-----------|-----------|---------|
| **Node.js Runtime** | Node.js | 18+ |
| **Language** | TypeScript | 5.x |
| **Package Manager** | npm | 9+ |

### Backend

| Responsabilidad | Tecnología |
|---|---|
| **Framework Web** | NestJS |
| **Database ORM** | TypeORM |
| **Database** | PostgreSQL |
| **Authentication** | JWT |
| **Validation** | class-validator |
| **Testing** | Jest |

### Mobile

| Responsabilidad | Tecnología |
|---|---|
| **Framework** | React Native 0.81.5 |
| **Runtime** | Expo 54.0.33 |
| **Navigation** | React Navigation |
| **State Management** | Zustand |
| **HTTP Client** | Axios |
| **Data Fetching** | React Query (@tanstack/react-query 5.90) |
| **Local Storage** | AsyncStorage |
| **UI Components** | React Native built-in |

### Web Admin

| Responsabilidad | Tecnología |
|---|---|
| **Framework** | Next.js 16.1.6 |
| **UI Library** | React 19.2.3 |
| **State Management** | Zustand 5.0.12 |
| **HTTP Client** | Axios |
| **Data Fetching** | React Query (@tanstack/react-query 5.90) |
| **Styling** | Tailwind CSS |
| **Authentication** | NextAuth 4.24.13 |
| **Maps** | Leaflet + React Leaflet |
| **Icons** | Lucide React |

---

## 📁 Estructura del Monorepo

### Backend (`/backend`)

```
backend/
├── src/
│   ├── main.ts              # Punto de entrada
│   ├── app.module.ts        # Módulo raíz
│   ├── modules/             # Módulos de negocio (Feature-Based DDD)
│   │   ├── auth/
│   │   ├── user/
│   │   ├── person/
│   │   ├── company/
│   │   ├── customer/
│   │   ├── product/
│   │   ├── unit/
│   │   ├── category/
│   │   ├── transaction/
│   │   ├── payments/
│   │   ├── accounting/
│   │   ├── regions/
│   │   └── seller/
│   ├── shared/              # Código compartido
│   │   ├── domain/
│   │   ├── enums/
│   │   ├── exceptions/
│   │   ├── guards/
│   │   ├── decorators/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── services/
│   │   └── utils/
│   └── types/
├── prisma/                  # Esquema y migraciones
├── test/                    # Tests E2E
├── package.json
├── tsconfig.json
└── jest.config.js
```

#### Arquitectura Backend: Feature-Based DDD

Cada módulo sigue la estructura:

```
modules/{feature}/
├── domain/
│   ├── {feature}.entity.ts           # Modelos y reglas de negocio
│   └── {feature}.interface.ts
├── application/
│   ├── {feature}.service.ts          # Casos de uso
│   └── dto/
│       ├── create-{feature}.dto.ts
│       └── update-{feature}.dto.ts
├── infrastructure/
│   └── {feature}.repository.ts       # Acceso a datos
├── presentation/
│   └── {feature}.controller.ts       # Endpoints HTTP
└── {feature}.module.ts
```

### Mobile Seller (`/mobile-seller`)

```
mobile-seller/
├── src/
│   ├── modules/             # Módulos de negocio
│   │   ├── auth/
│   │   ├── products/
│   │   ├── customers/
│   │   ├── sales/
│   │   ├── payments/
│   │   └── reports/
│   ├── shared/              # Componentes y hooks compartidos
│   │   ├── components/
│   │   ├── hooks/
│   │   └── utils/
│   ├── navigation/          # Configuración de navegación
│   ├── providers/           # Providers globales (QueryProvider, etc)
│   └── lib/                 # Utilidades y configuración
├── App.tsx                  # Punto de entrada
├── app.json                 # Configuración Expo
├── tsconfig.json
└── package.json
```

#### Arquitectura Mobile: Feature-Based Clean Architecture

```
modules/{feature}/
├── domain/
│   ├── {feature}.model.ts              # Modelos de negocio
│   └── {feature}.interface.ts          # Interfaces de repositorio
├── application/
│   └── {feature}.usecase.ts            # Casos de uso
├── infrastructure/
│   └── {feature}.repository.ts         # Llamadas API / Storage
├── presentation/
│   ├── screens/
│   │   └── {feature}.screen.tsx
│   ├── hooks/
│   │   └── {feature}.hook.ts
│   ├── components/
│   └── navigation.tsx
```

### Web Admin (`/web-admin`)

```
web-admin/
├── src/
│   ├── app/                 # App Router (rutas solo)
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── orders/
│   │   │   ├── products/
│   │   │   ├── customers/
│   │   │   └── reports/
│   │   ├── layout.tsx       # Layout raíz
│   │   └── page.tsx         # Home
│   ├── features/            # Lógica de negocio
│   │   ├── orders/
│   │   │   ├── actions/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── store/
│   │   │   ├── components/
│   │   │   ├── types/
│   │   │   └── utils/
│   │   ├── customers/
│   │   ├── products/
│   │   └── auth/
│   ├── shared/              # Código compartido
│   │   ├── components/      # Design System UI
│   │   ├── hooks/
│   │   ├── store/           # Estado global
│   │   ├── services/
│   │   ├── utils/
│   │   └── types/
│   ├── lib/                 # HTTP client y utilidades
│   ├── providers/           # Providers globales
│   ├── config/              # Configuración
│   └── styles/              # Estilos globales
├── public/                  # Assets públicos
├── next.config.ts
├── tailwind.config.js
└── package.json
```

#### Arquitectura Web Admin: Feature-First + Clean Architecture

**Principio Fundamental:** `/app` NO contiene lógica de negocio, solo rutas.

```
Flujo correcto:
Page (en /app) → Hook → Action → Service → Backend API
```

---

## 🚀 Aplicaciones Incluidas

### Backend

**Responsabilidad:** Servidor centralizado que gestiona:
- Autenticación y autorización (JWT)
- Gestión de datos (Empresas, Personas, Usuarios, Clientes)
- Catálogo de productos y unidades
- Transacciones (Ventas, Notas de Crédito, Pagos)
- Contabilidad y reportes
- Configuración de regiones/comunas

**Características:**
- ✅ REST API con validación
- ✅ Base de datos relacional (PostgreSQL/TypeORM)
- ✅ Autenticación JWT
- ✅ Soft Delete en entidades críticas
- ✅ Tests unitarios y E2E
- ✅ Modelos de negocio complejos

**Para saber más:** Ver [BACKEND_SERVICES.md](BACKEND_SERVICES.md) y [ENTITIES.md](ENTITIES.md)

### Mobile Seller

**Responsabilidad:** Aplicación móvil para vendedores que permite:
- Crear órdenes de venta en campo
- Gestionar clientes y consultar balances
- Registrar pagos y notas de crédito
- Sincronización offline-first con backend

**Características:**
- ✅ Funciona offline con sincronización posterior
- ✅ Escaneo de códigos de barras
- ✅ Almacenamiento local (SQLite/AsyncStorage)
- ✅ React Query para gestión de estado remoto
- ✅ Zustand para estado local
- ✅ Seguridad con JWT token

**Flujos Principales:**
1. Autenticación con JWT
2. Obtener catálogo de productos (con caché local)
3. Crear orden de venta
4. Sincronizar cuando hay conexión

**Para saber más:** Ver [MOBILE_SELLER_FEATURES.md](MOBILE_SELLER_FEATURES.md)

### Web Admin

**Responsabilidad:** Panel administrativo para:
- Gestionar empresas, personas y usuarios
- Catálogo de productos y unidades
- Gestionar clientes y créditos
- Reportes de ventas e ingresos
- Visualización en mapas (geolocalización)
- Gestión de transacciones

**Características:**
- ✅ Interfaz moderna con Tailwind CSS
- ✅ NextAuth para autenticación
- ✅ React Query para sincronización de datos
- ✅ Zustand para estado local
- ✅ Componentes reutilizables (Design System)
- ✅ Soporte para mapas interactivos

**Flujos Principales:**
1. Login/Logout con NextAuth
2. Dashboard con métricas
3. CRUD de recursos (clientes, productos, etc)
4. Reportes y estadísticas

---

## 💾 Modelo de Datos Central

### Entidades Principales

#### Company (Empresas)
```typescript
{
  id: UUID
  razonSocial: string          // Nombre legal
  rut: string (unique)         // RUT legal
  giro: string                 // Actividad económica
  direccionLegal: string
  telefono: string
  emailCorporativo: string
  bankAccounts: Bank[]
  logoUrl: string
  createdAt: timestamp
  updatedAt: timestamp
  deletedAt?: timestamp        // Soft delete
}
```

#### Person (Personas - Naturales o Empresas)
```typescript
{
  id: UUID
  personType: PersonType       // NATURAL | COMPANY
  nombre: string
  documentType: DocumentType   // RUN, RUT, PASSPORT, OTHER
  documentValue: string
  email: string
  telefono: string
  direccion: string
  ciudadRegion: string
  cuenta: {
    numeroCuenta: string
    tipoCuenta: AccountTypeName
    banco: BankName
    titular: string
  }
  createdAt: timestamp
  updatedAt: timestamp
  deletedAt?: timestamp
}
```

#### Transaction (Transacciones)
```typescript
{
  id: UUID
  type: SALE_ORDER | SALE | CUSTOMER_PAYMENT | CREDIT_NOTE
  personaId: UUID
  companyId: UUID
  fecha: timestamp
  estado: string
  montoTotal: decimal
  montoNeto: decimal
  iva: decimal
  moneda: string
  observaciones: string
  detalles: TransactionLine[]
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Product (Productos)
```typescript
{
  id: UUID
  nombre: string
  codigo: string (unique)
  descripcion: string
  categoryId: UUID
  precioUnitario: decimal
  moneda: string
  peso: decimal
  unidadId: UUID
  codigoBarras: string
  inventario: number
  estado: ACTIVO | INACTIVO
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Customer (Clientes)
```typescript
{
  id: UUID
  nombre: string
  tipo: NATURAL | EMPRESA
  rut: string
  email: string
  telefono: string
  direccion: string
  limiteCredito: decimal
  saldoPendiente: decimal
  estado: ACTIVO | INACTIVO
  createdAt: timestamp
  updatedAt: timestamp
}
```

---

## 🔐 Autenticación y Autorizacion

### Flujo JWT

1. **Login**: Usuario proporciona usuario/contraseña
   ```
   POST /auth/login
   { userName, pass }
   ```

2. **Token**: Backend emite JWT con claims del usuario
   ```json
   {
     "access_token": "eyJhbGc...",
     "user": {
       "id": "uuid",
       "userName": "seller1",
       "mail": "seller@ayg.cl",
       "rol": "SELLER"
     }
   }
   ```

3. **Request**: Cliente envía token en header Authorization
   ```
   Authorization: Bearer eyJhbGc...
   ```

4. **Validación**: Backend verifica token antes de procesar

### Roles

- **ADMIN**: Acceso total al backend y web admin
- **SELLER**: Acceso a mobile app, crear órdenes
- **CUSTOMER**: Acceso limitado (futura expansión)

---

## 🛠️ Instalación y Setup

### Requisitos Previos

```bash
# Verificar Node.js 18+
node --version

# Verificar npm 9+
npm --version
```

### Setup Backend

```bash
cd backend

# Instalar dependencias
npm install

# Configurar base de datos (ver .env.example)
# cp .env.example .env
# Actualizar DATABASE_URL

# Ejecutar migraciones TypeORM
npx prisma migrate dev

# (Opcional) Seed inicial
npm run seed

# Iniciar servidor desarrollo
npm run start:dev
# Disponible en http://localhost:3000
```

### Setup Mobile Seller

```bash
cd mobile-seller

# Instalar dependencias
npm install

# Iniciar Expo
npm start

# Opciones:
# - Presionar 'a' para Android
# - Presionar 'i' para iOS
# - Presionar 'w' para Web
```

### Setup Web Admin

```bash
cd web-admin

# Instalar dependencias
npm install

# Configurar variables de entorno
# cp .env.local.example .env.local

# Iniciar desarrollo
npm run dev
# Disponible en http://localhost:3000
```

---

## 🔄 Flujos de Trabajo

### Flujo de Venta (Vendedor de Campo)

```
1. Vendedor abre app → Login
2. Selecciona cliente (búsqueda/creación)
3. Agrega productos a orden:
   - Busca por nombre
   - Escanea código de barras
   - Especifica cantidad
4. Revisa total y términos de pago
5. Envía orden (sync inmediato si hay conexión, si no quedará pendiente)
6. Backend procesa y crea transacción
7. Vendedor recibe confirmación
```

### Flujo de Pago (Vendedor)

```
1. Vendedor consulta cliente → Ver balance pendiente
2. Registra pago recibido (monto, método, referencia)
3. App sincroniza
4. Backend actualiza deuda del cliente
```

### Flujo Administrativo (Web Admin)

```
1. Admin accede al panel
2. Revisa dashboard (métricas de ventas, deudas, etc)
3. Gestiona catálogo de productos
4. Consulta transacciones y genera reportes
5. Valida pagos pendientes
```

---

## 🧪 Testing

### Backend

```bash
cd backend

# Tests unitarios
npm run test

# Tests con cobertura
npm run test:cov

# Tests E2E
npm run test:e2e
```

---

## 📚 Documentación Relacionada

### Backend

- [BACKEND_SERVICES.md](BACKEND_SERVICES.md) - Endpoints y servicios REST
- [ENTITIES.md](ENTITIES.md) - Esquema de base de datos

### Mobile

- [MOBILE_SELLER_FEATURES.md](MOBILE_SELLER_FEATURES.md) - Funcionalidades y requisitos

### Estructura General

Ver el archivo de instrucciones en: `/.github/copilot-instructions.md`

---

## 📞 Convenciones de Código

### Backend (NestJS)

```typescript
// Módulo
modules/my-feature/
  domain/
    my-feature.entity.ts      // Modelado de negocio
  application/
    my-feature.service.ts
    dto/create-my-feature.dto.ts
  infrastructure/
    my-feature.repository.ts
  presentation/
    my-feature.controller.ts
  my-feature.module.ts
```

### Mobile (React Native)

```typescript
// Feature module
modules/my-feature/
  domain/
    my-feature.model.ts
    my-feature.interface.ts
  application/
    my-feature.usecase.ts
  infrastructure/
    my-feature.repository.ts
  presentation/
    screens/my-feature.screen.tsx
    hooks/use-my-feature.ts
    components/MyFeatureCard.tsx
```

### Web Admin (Next.js)

```typescript
// Feature
features/my-feature/
  actions/
    createMyFeature.action.ts
  hooks/
    useMyFeature.ts
  services/
    myFeature.service.ts
  store/
    myFeature.store.ts
  components/
    MyFeatureCard.tsx
  types/
    myFeature.types.ts
  utils/
    myFeatureHelpers.ts

// Pages (App Router)
app/
  (dashboard)/
    my-feature/
      page.tsx
      components/
        MyFeatureHeader.tsx
```

---

## 🤝 Contribuciones

### Ramas

- `main` - Producción
- `develop` - Desarrollo
- `feature/*` - Nuevas funcionalidades
- `hotfix/*` - Correcciones críticas

### Commit Messages

```
feat: agregar nueva característica
fix: corregir error
docs: actualizar documentación
refactor: reorganizar código
test: agregar o actualizar tests
```

---

## 📋 Estado Actual del Proyecto

### ✅ Completado

- ✅ Arquitectura de monorepo
- ✅ Backend REST API con NestJS
- ✅ Modelos de datos complejos (Company, Person, Transaction, etc)
- ✅ Autenticación JWT
- ✅ Framework para Mobile (React Native + Expo)
- ✅ Framework para Web Admin (Next.js)
- ✅ Documentación de entidades y servicios

### 🚧 En Progreso

- 🚧 Implementación de features en Mobile
- 🚧 Desarrollo de Web Admin
- 🚧 Sincronización offline-first
- 🚧 Reportes avanzados

### 📋 Próximas Prioridades

- 📋 Integración completa de transacciones
- 📋 Sistema de notificaciones push
- 📋 Análisis y reportes avanzados
- 📋 Optimización de performance
- 📋 Tests de carga

---

## 📝 License

Proyecto propietario de AYG. Todos los derechos reservados.

---

**Última actualización:** 24 de Marzo de 2026

Para más información o preguntas, contactar al equipo de desarrollo.
