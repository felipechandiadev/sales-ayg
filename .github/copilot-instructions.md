# Copilot Instructions

This repository is a **MONOREPO** with multiple independent projects:

- **/backend** - NestJS REST API (Node.js/TypeScript)
- **/web-admin** - Admin web interface (optional)

Each project has independent architecture rules. **Copilot must apply rules only to the appropriate project.**

---

## Backend NestJS (`/backend`)

### Scope

These rules apply **ONLY** to NestJS backend code:

- ✅ **Applies to:** `/backend/src/modules/` (business logic)
- ❌ **Does NOT apply to:** `/backend/test`, `/backend/config`, `/backend/scripts`, `/backend/prisma`, `/backend/migrations`, `/backend/dist`

### Architecture: Feature-Based DDD

1. **Organization:** By business domain (Feature), NOT by technical type
2. **Business modules location:** `/backend/src/modules/`

### Mandatory Module Structure

Each feature module must have:

```
modules/<feature>/
  domain/
    *.entity.ts          (Domain models + business logic)
  application/
    *.service.ts        (Use cases + business logic)
    dto/
      *.dto.ts          (Data transfer objects with validation)
  infrastructure/
    *.repository.ts     (Data persistence)
  presentation/
    *.controller.ts     (HTTP endpoints)
  <feature>.module.ts
```

### Shared Code

All shared code must go under `/backend/src/shared/`:

```
shared/
  domain/         (Interfaces, base classes)
  enums/          (Global enums: regions, comunas)
  guards/         (Auth guards)
  decorators/     (Custom decorators)
  utils/          (Helper functions)
  interceptors/   (Response/request interceptors)
  pipes/          (Validation pipes)
  exceptions/     (Custom exceptions)
```

### Layer Responsibilities

**Domain Layer:**
- Contains entities and business rules
- Pure business logic (no side effects)
- Cannot depend on: Controllers, Services, Repositories, external frameworks

**Application Layer:**
- Contains services with business logic orchestration
- Implements use cases
- Can only depend on: Domain
- Cannot depend on: UI, Infrastructure, presentation

**Infrastructure Layer:**
- Handles: API calls, database access, external services
- Implements repository interfaces defined in domain
- Can depend on: Domain only

**Presentation Layer:**
- Contains controllers
- Only handles: HTTP requests, DTOs, routing
- Cannot contain business logic
- Can only depend on: Application

### Dependency Flow

```
Presentation → Application → Domain
Infrastructure → Domain
```

**NEVER:**
- Domain → Infrastructure
- Domain → Presentation
- Application → Presentation

### Additional Rules for NestJS

- MANDATORY — Application layer: Use-case services
  - The `application/` layer MUST implement each business use case as a separate service (one service = one use case). Do NOT consolidate multiple use cases into a single "mega-service" file per module. Organize services by responsibility (for example: `products-read.service.ts`, `products-write.service.ts`, or `createProduct.service.ts`). This is required to preserve Single Responsibility, enable focused unit testing, and keep dependency injection explicit.

- DTOs must use class-validator for validation
- Controllers must NOT contain business logic
- Repositories must be defined as interfaces in domain
- Never create global folders: `/services`, `/controllers`, `/entities`, `/dto`
- Use path aliases: `@modules/*`, `@shared/*`

---

## Web Admin Next.js (`/web-admin`)

### Scope

These rules apply **ONLY** to Next.js frontend code:

- ✅ **Applies to:** `/web-admin/src/` (all application code)
- ❌ **Does NOT apply to:** `/backend` or any other directory

### CRITICAL RULE

**GitHub Copilot is STRICTLY PROHIBITED from:**
- Creating files outside `/web-admin`
- Modifying code outside `/web-admin`
- Moving files outside `/web-admin`
- Affecting other applications (`/backend`)

**All frontend web logic MUST live within `/web-admin`**

---

## Web Seller Next.js (`/web-seller`)

### Scope

These rules apply **ONLY** to the `web-seller` app:

- ✅ **Applies to:** `/web-seller/src/` (frontend logic)
- ❌ **Does NOT apply to:** `/backend` or `/web-admin` logic

### Backend connection rules for web-seller

- Todo el acceso a datos de negocio debe hacerse a través de **backend**.
- No crear endpoints de negocio ni rutas de API en `web-seller` (`/app/api/*` está prohibido para lógica de negocio).
- La comunicación debe usar:
  - `server actions` (principal) o
  - `hooks` + `services` (client state) dentro de `src/features/*`.
- Los hooks pueden usar `fetch(`${process.env.NEXT_PUBLIC_API_URL}/...`)` o `BACKEND_API_URL`.
- Autenticación debe resolverse en backend:
  - `/api/auth/[...nextauth]` (NextAuth) usa el backend para validar credenciales y obtener token (no mocks permanentes).
  - `NEXTAUTH_URL`, `NEXTAUTH_SECRET` y `BACKEND_API_URL` deben estar configuradas en `.env`.
- No almacenar credenciales en el frontend. El flujo debe ser:
  - `LoginForm` -> signIn('credentials') -> backend auth -> token JWT/session.
  - `server action` y `hook` en `web-seller` consumen el token desde el backend (o NextAuth session) para llamadas a APIs.

### Environment variables for web-seller

- `.env.example` y `.env.local` deben incluir:
  - `NEXT_PUBLIC_API_URL` (URL pública del backend)
  - `BACKEND_API_URL` (URL backend para servicios internos)
  - `NEXTAUTH_URL` (URL app seller `/login`)
  - `NEXTAUTH_SECRET` (secreto para NextAuth)

### Architecture: Feature-First + Clean Architecture + App Router

The application follows **Feature-First Organization** with **Clean Architecture** adapted to Next.js App Router.

### Fundamental Principle

**The folder `/web-admin/src/app` does NOT represent the application.**

It represents **ONLY the routing system of the framework**.

Therefore, `/web-admin/src/app` **MUST NOT contain:**
- Business logic
- HTTP calls
- Mutations
- API access
- Global state
- Domain validations
- Stores
- Application logic

**All business logic MUST live in `/web-admin/src/features/*`**

### Mandatory Project Structure

```
web-admin/
└── src/
    ├── app/              (Routes only - NO business logic)
    ├── features/         (Business modules)
    ├── shared/           (Shared resources)
    ├── providers/        (Global providers)
    ├── lib/              (HTTP clients, utilities)
    ├── config/           (Configuration)
    └── styles/           (Global styles)
```

---

### App Router (`/app`)

The `/app` folder **MUST contain ONLY:**
- `page.tsx` - Páginas de rutas
- `layout.tsx` - Layouts
- `loading.tsx` - Estados de carga
- `error.tsx` - Manejo de errores
- `route.ts` - API routes
- Componentes específicos SOLO de esa página

**Uso de `route.ts` (Next API routes):**
- ✅ Solo para casos de plataforma (ej: auth callbacks, webhooks, integraciones técnicas específicas)
- ❌ NO para duplicar endpoints de negocio que ya existen en `/backend`
- ✅ Para negocio del sistema, la comunicación debe ser: `Hook -> Server Action -> Service -> apiClient -> Backend`

**El `/app` NO contiene:**
- ❌ Lógica de negocio
- ❌ Estado global
- ❌ Hooks reutilizables
- ❌ Server Actions compartidas
- ❌ Services
- ❌ Stores
- ❌ Lógica de fetching

Se pueden crear componentes page-específicos en: `app/(dashboard)/orders/components/`

**NUNCA poner lógica de negocio en pages.**

---

### Features (`/features`)

**Toda funcionalidad del negocio vive en: `/features`**

Cada feature es autocontenida y debe crearse en:

```
/features/{feature-name}
```

Ejemplos:
- `/features/orders`
- `/features/users`
- `/features/auth`
- `/features/products`
- `/features/customers`

#### Feature Internal Structure (Estructura Interna Obligatoria)

```
features/{feature}/
├── actions/          (Server Actions .action.ts)
│   ├── createOrder.action.ts
│   ├── updateOrder.action.ts
│   └── deleteOrder.action.ts
├── hooks/            (React Hooks - useOrdersQuery, useCreateOrder, etc)
│   ├── useOrders.ts
│   ├── useCreateOrder.ts
│   └── useOrderDetail.ts
├── services/         (HTTP API calls - orders.service.ts)
│   └── orders.service.ts
├── store/            (Zustand/Context - global state de la feature)
│   └── orders.store.ts
├── components/       (Componentes reutilizables de la feature)
│   ├── OrderCard.tsx
│   ├── OrderForm.tsx
│   └── OrderTable.tsx
├── types/            (TypeScript types e interfaces)
│   └── order.types.ts
└── utils/            (Helpers específicos de la feature)
    └── orderHelpers.ts
```

---

### Rules for Each Layer

#### 1️⃣ Actions (`/features/{feature}/actions`)

**Server Actions MUST:**
- Vivir en: `features/{feature}/actions/`
- Nombrar archivos: `{action}.action.ts`
- Ser importadas SOLO desde:
  - Pages en `/app`
  - Hooks dentro de la feature
  - Otros actions

**Ejemplos de nombres:**
- `createOrder.action.ts`
- `updateOrderStatus.action.ts`
- `deleteOrder.action.ts`
- `loginUser.action.ts`

**❌ NO deben:**
- Existir en `/app` directamente
- Ser importadas desde components
- Existir fuera de una feature

---

#### 2️⃣ Hooks (`/features/{feature}/hooks`)

**Todos los hooks reutilizables DEBEN:**
- Vivir en: `features/{feature}/hooks/`
- Llamar **services** para fetching
- Llamar **actions** para mutaciones
- Usar **React Query** para data fetching
- Manejar loading & error states
- Retornar datos e interfaces simples al UI

**Ejemplos:**
```typescript
// features/orders/hooks/useOrders.ts
export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersService.getOrders()
  });
}

// features/orders/hooks/useCreateOrder.ts
export function useCreateOrder() {
  return useMutation({
    mutationFn: (data) => createOrderAction(data)
  });
}
```

**❌ NUNCA:**
- Definir hooks reutilizables en `/app`
- Llamar services directamente desde components
- Hacer fetch dentro de componentes

---

#### 3️⃣ Services (`/features/{feature}/services`)

**HTTP communication MUST:**
- Vivir en: `features/{feature}/services/`
- Usar `apiClient` desde `/lib/api/client`
- Contener SOLO lógica de acceso a datos
- Retornar datos sin transformación de UI

**Ejemplo:**
```typescript
// features/orders/services/orders.service.ts
import { apiClient } from '@/lib/api/client';

export const ordersService = {
  async getOrders(token: string) {
    return apiClient.get('/orders', token);
  },
  
  async getOrderById(id: string, token: string) {
    return apiClient.get(`/orders/${id}`, token);
  },
  
  async createOrder(data: CreateOrderDTO, token: string) {
    return apiClient.post('/orders', data, token);
  }
};
```

**❌ NUNCA:**
- Llamar services directamente desde components
- Hacer fetch en pages o components
- Services usados por components directamente
- Services compartidas sin estar en `/shared/services`

**✅ Services SOLO pueden ser usados por:**
- Hooks
- Actions
- Otros services

---

#### 4️⃣ Store (`/features/{feature}/store`)

**Feature-specific state MUST:**
- Vivir en: `features/{feature}/store/`
- Usar Zustand o Context API
- Contener SOLO estado de la feature
- Ser específico de cada feature (NO compartido)

**Ejemplo con Zustand:**
```typescript
// features/orders/store/orders.store.ts
import { create } from 'zustand';

interface OrdersStore {
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  filters: OrderFilters;
  setFilters: (filters: OrderFilters) => void;
}

export const useOrdersStore = create<OrdersStore>((set) => ({
  selectedOrderId: null,
  setSelectedOrderId: (id) => set({ selectedOrderId: id }),
  filters: {},
  setFilters: (filters) => set({ filters }),
}));
```

**Uso:**
```typescript
// features/orders/hooks/useOrders.ts
export function useOrders() {
  const store = useOrdersStore();
  // usar store.selectedOrderId, etc
}
```

**❌ NO:**
- State global en pages
- Múltiples stores por feature (consolidar en uno)

---

#### 5️⃣ Components (`/features/{feature}/components`)

**Feature Components MUST:**
- Vivir en: `features/{feature}/components/`
- Importar hooks desde `../hooks/`
- NUNCA hacer fetch directo
- NUNCA importar services directamente
- Ser reutilizables dentro de la feature

**Flujo correcto:**
```typescript
// features/orders/components/OrderForm.tsx
'use client';

import { useCreateOrder } from '../hooks/useCreateOrder';

export function OrderForm() {
  const { mutate, isPending } = useCreateOrder();
  
  const handleSubmit = async (data) => {
    mutate(data);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
    </form>
  );
}
```

**❌ NUNCA:**
```typescript
// ❌ MAL - hacer fetch directo
const OrderForm = () => {
  const handleSubmit = async (data) => {
    const response = await fetch('/api/orders', { method: 'POST', body: JSON.stringify(data) });
  }
}

// ❌ MAL - importar service directamente
import { ordersService } from '../services/orders.service';
const OrderForm = () => {
  const handleSubmit = async (data) => {
    await ordersService.createOrder(data); // ❌ NUNCA
  }
}
```

**✅ CORRECTO:**
```typescript
// ✅ BIEN - usar hook
import { useCreateOrder } from '../hooks/useCreateOrder';
const OrderForm = () => {
  const { mutate } = useCreateOrder();
  const handleSubmit = (data) => mutate(data);
}
```

---

#### 6️⃣ Types (`/features/{feature}/types`)

**TypeScript types MUST:**
- Vivir en: `features/{feature}/types/`
- Ser específicos de la feature
- Exportar DTOs, Interfaces, Enums

**Ejemplo:**
```typescript
// features/orders/types/order.types.ts

export interface Order {
  id: string;
  customerId: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface CreateOrderDTO {
  customerId: string;
  items: OrderItem[];
  notes?: string;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}
```

---

#### 7️⃣ Utils (`/features/{feature}/utils`)

**Helper functions MUST:**
- Vivir en: `features/{feature}/utils/`
- Ser específicos de la feature
- Ser funciones puras sin dependencias

**Ejemplo:**
```typescript
// features/orders/utils/orderHelpers.ts

export const calculateOrderTotal = (items: OrderItem[]): number => {
  return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
};

export const formatOrderStatus = (status: OrderStatus): string => {
  const statusMap = {
    pending: 'Pendiente',
    confirmed: 'Confirmada',
    shipped: 'Enviada',
    delivered: 'Entregada',
    cancelled: 'Cancelada',
  };
  return statusMap[status];
};
```

---

---

### Shared (`/shared`)

Reusable elements across multiple features must live in:

```
/shared
```

Structure:
```
/shared/
├── components/       (Shared UI components)
├── hooks/            (Shared hooks)
├── store/            (Global state)
├── services/         (Shared services)
├── utils/            (Shared utilities)
└── types/            (Shared TypeScript types)
```

**If a component is used by more than one feature:**
- It MUST be moved from the feature to `shared`

---

### Global State (`/shared/store`)

Application-wide state must live in:

```
/shared/store
```

Examples:
- `auth.store.ts`
- `ui.store.ts`
- `theme.store.ts`

---

### Providers (`/providers`)

Global providers must live in:

```
/providers
```

Examples:
- `QueryProvider.tsx`
- `ThemeProvider.tsx`
- `AuthProvider.tsx`

These providers must be used in:

```
/app/layout.tsx
```

---

### HTTP Clients (`/lib`)

Global HTTP client instances must live in:

```
/lib
```

Examples:
- `api/client.ts` (✅ Already configured)

**Services MUST consume this from `/lib/api/client`**

**Regla obligatoria de comunicación con backend:**
- Los componentes y hooks NO deben llamar `fetch` directo al backend.
- El acceso al backend debe pasar siempre por Server Actions de la feature.
- Las Server Actions deben consumir Services, y los Services deben usar `apiClient`.

---

### Correct Dependency Flow

A page in:

```
/app/*
```

**MUST consume:**

```
Page → Hook → Action → Service → apiClient
```

**NEVER:**

```
Page → Service (directly)
Page → API fetch (directly)
Hook → Backend fetch (directly)
Hook → apiClient (directly)
Next route.ts duplicating backend business endpoints
```

---

### Dependency Rule

**`/app` knows about `/features`**

**`/features` does NOT know about `/app`**

---

### Path Aliases

Use path aliases for clean imports:

- Web Admin: `@/features/*`, `@/shared/*`, `@/lib/*`, `@/app/*`

Update `tsconfig.json` with:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/features/*": ["./src/features/*"],
      "@/shared/*": ["./src/shared/*"],
      "@/lib/*": ["./src/lib/*"],
      "@/app/*": ["./src/app/*"]
    }
  }
}
```

---

## 8. DESIGN SYSTEM / UI COMPONENTS (MANDATORY)

### Overview

The application uses a **comprehensive Design System** with reusable UI components:

**Location:** `/src/shared/components/ui/`

**Components Include:**
- Form Controls: `TextField`, `AutoComplete`, `Select`, `NumberStepper`, `Switch`, `RangeSlider`
- Display Components: `Badge`, `Alert`, `Card`, `DataGrid`, `Dialog`, `Tabs`, `DotProgress`
- Layout Components: `TopBar`, `SideBar`, `Button`, `IconButton`
- Specialized Components: `FileUploader`, `LocationPicker`, and more

**Documentation:** Complete prop documentation and examples in `/src/shared/components/ui/DOCUMENTATION.md`

### CRITICAL RULE: No Native HTML Elements

**❌ PROHIBITED:**
```typescript
// ❌ WRONG - using native HTML elements
export function ProductCard() {
  return (
    <div className="p-4 border">
      <h3>Product Name</h3>
      <p>Price: $100</p>
      <button>Add to Cart</button>
    </div>
  );
}
```

**✅ REQUIRED:**
```typescript
// ✅ CORRECT - using Design System components
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Badge } from '@/shared/components/ui/Badge';

export function ProductCard() {
  return (
    <Card>
      <Badge variant="solid">In Stock</Badge>
      <h3>Product Name</h3>
      <p>Price: <Badge variant="outlined">$100</Badge></p>
      <Button>Add to Cart</Button>
    </Card>
  );
}
```

### Component Classification

Components fall into **3 categories** based on scope:

#### 1. Global UI Components (`/src/shared/components/ui/`)

**Purpose:** Design System primitives used across the entire application

**Location:** `/src/shared/components/ui/`

**Rules:**
- ✅ Available to all features
- ✅ No feature-specific logic
- ✅ Reusable and generic
- ✅ Fully styled and self-contained
- ❌ NEVER modify based on feature requirements
- ❌ NEVER add business logic

**Import Example:**
```typescript
// ✅ CORRECT
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { TextField } from '@/shared/components/ui/TextField';
```

#### 2. Feature-Specific Components (`/src/features/{feature}/components/`)

**Purpose:** Reusable components within a single feature that compose Design System components

**Location:** `/src/features/{feature}/components/`

**Examples:**
- `/src/features/orders/components/OrderCard.tsx`
- `/src/features/products/components/ProductForm.tsx`
- `/src/features/auth/components/LoginForm.tsx`

**Rules:**
- ✅ MUST compose global UI components
- ✅ Can contain feature-specific logic
- ✅ Reusable within the feature
- ✅ Can call feature hooks
- ❌ NEVER use native HTML elements
- ❌ NEVER duplicate global components
- ❌ NEVER import from other features

**Implementation Example:**
```typescript
// /src/features/orders/components/OrderForm.tsx
'use client';

import { useCreateOrder } from '../hooks/useCreateOrder';
import { Card } from '@/shared/components/ui/Card';
import { TextField } from '@/shared/components/ui/TextField';
import { Select } from '@/shared/components/ui/Select';
import { Button } from '@/shared/components/ui/Button';

export function OrderForm() {
  const { mutate, isPending } = useCreateOrder();
  
  return (
    <Card>
      <form onSubmit={(e) => {
        e.preventDefault();
        mutate(new FormData(e.currentTarget));
      }}>
        <TextField name="customer" label="Customer" />
        <Select name="status" label="Status" options={orderStatuses} />
        <Button type="submit" disabled={isPending}>Create Order</Button>
      </form>
    </Card>
  );
}
```

#### 3. Page-Specific Components (`/app/{route}/components/`)

**Purpose:** Components used only on a specific page

**Location:** `/app/{route}/components/`

**Rules:**
- ✅ Page-exclusive components
- ✅ Can use feature components
- ✅ Can use global UI components
- ❌ NEVER reusable across pages
- ❌ NEVER contain business logic

**Implementation Example:**
```typescript
// /app/orders/components/OrdersHeader.tsx
import { Button } from '@/shared/components/ui/Button';
import { OrderForm } from '@/features/orders/components/OrderForm';

export function OrdersHeader() {
  return (
    <div className="flex justify-between items-center">
      <h1>Orders Management</h1>
      <OrderForm />
    </div>
  );
}
```

### UI Component Usage Rules

#### When to Create New UI Components

**Create a new global component ONLY if:**
- Used by 2+ features
- Generic and reusable
- Part of Design System
- Documented with props and examples

**Create a feature component if:**
- Used within 1 feature only
- Composes multiple global components
- Contains feature-specific logic

**Create page component if:**
- Page-specific only
- Not reused elsewhere

#### Component Composition Pattern

**REQUIRED Pattern:**
```
Pages → Feature Components → Global UI Components
```

**Example Flow:**
```typescript
// 1. Global UI Component (Design System)
export const Button = ({ label, onClick }) => <button onClick={onClick}>{label}</button>;

// 2. Feature Component (composes UI)
export const OrderForm = () => (
  <form onSubmit={(e) => mutate()}>
    <Button label="Save Order" />
  </form>
);

// 3. Page Component (uses feature components)
export default function OrdersPage() {
  return <OrderForm />;
}
```

### Styling Rules

**Global Components:**
- Use Tailwind CSS classes
- Support theme colors (`primary`, `secondary`, `success`, `error`, etc)
- Maintain visual consistency

**Feature Components:**
- Compose global components
- Tailwind only for layout/spacing
- Feature styling through component props

**Example:**
```typescript
// ❌ WRONG - native styling
function ProductCard() {
  return <div style={{padding: '16px'}} />;
}

// ✅ CORRECT - Tailwind + Design System
function ProductCard() {
  return <Card className="p-4" />;
}
```

### Importing UI Components

**ALWAYS import from `/src/shared/components/ui/`:**

```typescript
// ✅ CORRECT
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { TextField } from '@/shared/components/ui/TextField';

// ❌ WRONG
import Button from '@/ui/Button'; // Wrong path
import { Button } from '../../../ui/Button'; // Relative path
```

---

### PROHIBITIONS

**Copilot MUST NOT:**
- ❌ Create logic inside pages
- ❌ Create services inside components
- ❌ Create hooks inside `app/`
- ❌ Execute mutations directly from components
- ❌ Call services directly from components
- ❌ Make fetch/HTTP calls from pages or components
- ❌ Mix logic between features
- ❌ Duplicate components already existing in `shared`
- ❌ Work outside `/web-admin` directory
- ❌ Create TypeORM/database connections in frontend
- ❌ Access database directly (use backend API only)
- ❌ Use native HTML elements (`<div>`, `<button>`, `<input>`, `<p>`, etc.) in component files
- ❌ Create custom styled components instead of using Design System components
- ❌ Import UI components from wrong locations (e.g., `@/ui/` instead of `@/shared/components/ui/`)
- ❌ Create page-specific components outside `/app/{route}/components/` directories
- ❌ Create reusable components inside feature folders if they're used by multiple features

---

### Correct Feature Example

Example for `orders` feature:

```
/features/orders/
├── actions/
│   ├── createOrder.action.ts
│   ├── updateOrder.action.ts
│   └── deleteOrder.action.ts
├── hooks/
│   ├── useOrders.ts
│   ├── useCreateOrder.ts
│   └── useOrderDetail.ts
├── services/
│   └── orders.service.ts
├── store/
│   └── orders.store.ts
├── components/
│   ├── OrderList.tsx
│   ├── OrderForm.tsx
│   └── OrderTable.tsx
├── types/
│   └── order.types.ts
└── utils/
    └── orderHelpers.ts
```

**Usage in page:**

```tsx
// /app/orders/page.tsx
'use client';

import { useOrders } from '@/features/orders/hooks/useOrders';
import { OrderList } from '@/features/orders/components/OrderList';

export default function OrdersPage() {
  const { orders, loading } = useOrders();
  
  return (
    <div>
      <h1>Órdenes</h1>
      <OrderList orders={orders} loading={loading} />
    </div>
  );
}
```

**Hook structure:**

```typescript
// /features/orders/hooks/useOrders.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { ordersService } from '../services/orders.service';

export function useOrders() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders'],
    queryF: () => ordersService.getOrders(),
  });
  
  return {
    orders: data || [],
    loading: isLoading,
    error,
  };
}
```

**Service structure:**

```typescript
// /features/orders/services/orders.service.ts
import { apiClient } from '@/lib/api/client';
import type { Order, CreateOrderDTO } from '../types/order.types';

export const ordersService = {
  async getOrders(): Promise<Order[]> {
    return apiClient.get('/orders');
  },
  
  async getOrderById(id: string): Promise<Order> {
    return apiClient.get(`/orders/${id}`);
  },
  
  async createOrder(data: CreateOrderDTO): Promise<Order> {
    return apiClient.post('/orders', data);
  },
};
```

---

## NEXT.JS SPECIFIC RULES

### 1. Client Components

Mark components as `'use client'` ONLY when needed:
- ✅ Using hooks (useState, useEffect, useQuery)
- ✅ Using context
- ✅ Using action forms
- ❌ Static pages (SSR preferred)

### 2. Server Actions

All mutations MUST go through Server Actions:
```typescript
// /features/orders/actions/createOrder.action.ts
'use server';

import { ordersService } from '../services/orders.service';

export async function createOrderAction(data: CreateOrderDTO) {
  return await ordersService.createOrder(data);
}
```

### 3. App Router Structure

```
/app
├── page.tsx           (Dashboard / Home)
├── layout.tsx         (Root layout with providers)
├── (dashboard)/       (Route group)
│   ├── layout.tsx
│   ├── orders/
│   │   ├── page.tsx
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── components/
│   │       ├── OrdersHeader.tsx
│   │       └── OrdersFilters.tsx
│   ├── products/
│   │   └── page.tsx
│   └── customers/
│       └── page.tsx
├── api/
│   └── [route]/
│       └── route.ts
└── error.tsx          (Global error handler)
```

### 4. Metadata

- Use `generateMetadata` for dynamic pages
- Define metadata in `layout.tsx` for static pages
- Always use meaningful titles and descriptions

### 5. Layouts

- ✅ Use nested layouts for route groups
- ✅ Place providers in root `layout.tsx`
- ❌ Don't repeat providers in child layouts
- ❌ Don't put business logic in layouts

---

## Global Rules (All Projects)

### Code Quality

- Use TypeScript with strict mode enabled
- All code must be typed (no `any` without justification)
- Use meaningful variable/function names
- Follow SOLID principles

### Imports

Use path aliases for clean, maintainable imports:

- Backend: `@modules/*`, `@shared/*`
- Web Admin: `@/features/*`, `@/shared/*`, `@/lib/*`, `@/app/*`

### Documentation

- Document complex business logic
- Keep comments up-to-date with code changes
- Use clear commit messages

---

## Backend-Specific: Entity Documentation Rule

**CRITICAL:** Whenever an entity in `/backend/src/modules/*/domain/*.entity.ts` is modified, created, or deleted:

1. The file `/doc/ENTITIES.md` MUST be updated immediately
2. Follow this format for each entity:
   - **Entity Name** (Module: module-name)
   - **Table:** `table_name`
   - **Description:** Clear business description
   - **Enums:** All custom enums with values
   - **Fields Table:** Field | Type | Nullable | Unique | Description
   - **Relations:** All @ManyToOne, @OneToMany, @ManyToMany with FK details
   - **Indices:** Custom database indices
   - **Notes:** Implementation details, constraints, soft delete status

3. Keep documentation synchronized with code at all times
4. Update relationship diagrams if entity relationships change

---

## Backend-Specific: Service Documentation Rule

**CRITICAL:** Whenever a service, controller, or endpoint in `/backend/src/modules/*/` is modified, created, or deleted:

1. The file `/doc/BACKEND_SERVICES.md` MUST be updated immediately
2. Follow this format for each service:
   - **Service Name** and base route
   - **Purpose:** Clear description of service functionality
   - **Endpoints Table:** Method | Endpoint | Auth | Description
   - **Request/Response Examples:** Complete JSON examples with actual data
   - **Business Logic Explanation:** Flow descriptions for complex operations
   - **Error Codes:** Common errors with causes
   - **Notes:** Special considerations, validations, side effects

3. Update the Table of Contents when adding/removing services
4. Keep all examples in Spanish to match the system language
5. Include authentication requirements (JWT Bearer Token)
6. Document any atomic operations or transaction boundaries

---

## Backend-Specific: Date/Time Handling with Luxon (Santiago, Chile Timezone)

### CRITICAL: All Dates Must Use Luxon Utility

**Location:** `/backend/src/shared/utils/date-time.util.ts`

The backend uses **Luxon** library for consistent date/time handling across all services. All dates are managed in **Santiago, Chile timezone (America/Santiago)** to ensure correct local time handling.

### Why Luxon?

- ✅ Timezone-aware date handling (mandatory for in Chile operations)
- ✅ Immutable DateTime objects (prevents bugs)
- ✅ Clean, chainable API (more readable than native Date)
- ✅ Proper handling of DST (Daylight Saving Time)
- ✅ Type-safe with TypeScript support

### Core Utilities

#### 1. `DateTimeUtil` - Main Date/Time Class

**Use for all date operations in services.**

```typescript
import { DateTimeUtil } from '@shared/utils/date-time.util';

// Get current time in Santiago
const now = DateTimeUtil.now(); // DateTime in America/Santiago

// Get ISO string for database (always UTC)
const isoString = DateTimeUtil.nowISO(); // "2026-03-27T23:30:45.123Z"

// Format for display
const formatted = DateTimeUtil.format(new Date(), 'dd/MM/yyyy HH:mm');
// Returns: "27/03/2026 23:30"

// Create from ISO
const dt = DateTimeUtil.fromISO('2026-03-27T12:00:00Z');

// Add duration
const tomorrow = DateTimeUtil.plus(DateTimeUtil.now(), { days: 1 });
const nextMonth = DateTimeUtil.plus(DateTimeUtil.now(), { months: 1 });

// Subtract duration
const yesterday = DateTimeUtil.minus(DateTimeUtil.now(), { days: 1 });

// Get start/end of day
const startOfDay = DateTimeUtil.startOfDay(); // 00:00:00
const endOfDay = DateTimeUtil.endOfDay(); // 23:59:59

// Compare dates
DateTimeUtil.isBefore(date1, date2);
DateTimeUtil.isAfter(date1, date2);
DateTimeUtil.isEqual(date1, date2);
DateTimeUtil.daysBetween(date1, date2);

// Get components
DateTimeUtil.getDayName(dateObj); // "Friday"
DateTimeUtil.getMonthName(dateObj); // "March"
DateTimeUtil.getAge(birthDate); // 28
```

#### 2. `TimestampUtil` - Quick Timestamp Operations

**Use for creating timestamps in services.**

```typescript
import { TimestampUtil } from '@shared/utils/date-time.util';

// Get current timestamp (ISO string, UTC)
const timestamp = TimestampUtil.now(); // "2026-03-27T23:30:45.123Z"

// For response DTOs
const responseTimestamp = TimestampUtil.nowForResponse();

// For logging/audit trails
const logTimestamp = TimestampUtil.nowForLogs();

// Format timestamp for display
const displayDate = TimestampUtil.toDisplay(timestamp);
// Returns: "27/03/2026 23:30"

// Long format
const longDate = TimestampUtil.toDisplayLong(timestamp);
// Returns: "Friday, 27 March 2026 23:30:45"
```

### Usage Patterns in Services

#### Pattern 1: Creating Timestamps in Database Records

```typescript
// ✅ CORRECT - Use TimestampUtil for timestamps
import { TimestampUtil } from '@shared/utils/date-time.util';

async execute(data: CreateDto) {
  const entity = this.repo.create({
    ...data,
    createdAt: TimestampUtil.now(), // ISO string in UTC
    metadata: {
      uploadedAt: TimestampUtil.now(),
    }
  });
  return this.repo.save(entity);
}

// ❌ WRONG - Do NOT use new Date()
async execute(data: CreateDto) {
  const entity = this.repo.create({
    createdAt: new Date().toISOString(), // ❌ NO
    metadata: { uploadedAt: new Date() }, // ❌ NO
  });
}
```

#### Pattern 2: Date Calculations (Due Dates, Expiry, etc.)

```typescript
// ✅ CORRECT - Use DateTimeUtil for calculations
import { DateTimeUtil } from '@shared/utils/date-time.util';

async execute(term: PaymentTermDto) {
  const dueDate = DateTimeUtil.plus(
    DateTimeUtil.now(),
    { days: term.delayDays || 30 }
  ).toJSDate(); // Convert to Date for database
  
  return this.debtRepo.create({
    dueDate, // Date object for database
    amount: term.amount,
  });
}

// ❌ WRONG - Do NOT use millisecond calculations
async execute(term: PaymentTermDto) {
  const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // ❌ NO
}
```

#### Pattern 3: Date Filtering in Queries

```typescript
//  ✅ CORRECT - Use DateTimeUtil for comparisons
import { DateTimeUtil } from '@shared/utils/date-time.util';

async execute(fromDate?: Date, toDate?: Date) {
  return entries.filter((entry) => {
    if (fromDate && DateTimeUtil.isBefore(entry.createdAt, fromDate)) return false;
    if (toDate && DateTimeUtil.isAfter(entry.createdAt, toDate)) return false;
    return true;
  });
}

// ❌ WRONG - Do NOT use new Date() comparisons
async execute(fromDate?: Date, toDate?: Date) {
  return entries.filter((entry) => {
    const entryDate = new Date(entry.createdAt);
    if (fromDate && entryDate < new Date(fromDate)) return false; // ❌ NO
  });
}
```

#### Pattern 4: Formatting Dates for Display

```typescript
// ✅ CORRECT - Use DateTimeUtil.format()
import { DateTimeUtil } from '@shared/utils/date-time.util';

async execute() {
  return transactions.map(t => ({
    id: t.id,
    date: DateTimeUtil.format(t.createdAt, 'dd/MM/yyyy HH:mm'),
    amount: t.amount,
  }));
}

// ❌ WRONG - Do NOT use toISOString().split()
async execute() {
  return transactions.map(t => ({
    date: new Date(t.createdAt).toISOString().split('T')[0], // ❌ NO
  }));
}
```

#### Pattern 5: Start/End of Day for Daily Reports

```typescript
// ✅ CORRECT - Use startOfDay() / endOfDay()
import { DateTimeUtil } from '@shared/utils/date-time.util';

async execute(date: Date) {
  const startOfDay = DateTimeUtil.startOfDay(date);
  const endOfDay = DateTimeUtil.endOfDay(date);
  
  const dailyTransactions = await this.transactionRepo.find({
    where: {
      createdAt: Between(
        startOfDay.toISO(),
        endOfDay.toISO()
      )
    }
  });
}

// ❌ WRONG - Do NOT manually calculate midnight
async execute(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0); // ❌ NO
}
```

### Important Notes

1. **Database Storage:** All timestamps are stored as UTC in PostgreSQL
   - DB stores: `2026-03-27T23:30:45.123Z`
   - Displayed in Santiago: `27/03/2026 20:30` (UTC-3)

2. **TypeORM Compatibility:**
   - Always call `.toJSDate()` or `.toISO()` when passing to TypeORM
   - TypeORM handles UTC conversion automatically

3. **API Responses:**
   - Return ISO strings (UTC) from APIs: `"2026-03-27T23:30:45.123Z"`
   - Frontend converts to local timezone using its own library
   - Never return already-formatted local dates in APIs

4. **Initialization:**
   - DateTimeUtil is auto-initialized in `src/main.ts`
   - No need to manually call `DateTimeUtil.initialize()` in services

5. **Timezone Details:**
   - Santiago uses: **America/Santiago**
   - Currently at: **UTC-3** (March during standard time)
   - Has DST but handled automatically by Luxon

### Examples in Existing Services

These services have been updated to use Luxon properly:
- `update-commission.service.ts` - Timestamps in commission history
- `media-write.service.ts` - Upload timestamps
- `get-salesperson-cash.service.ts` - Date formatting
- `convert-quotation-to-sale.service.ts` - Due date calculations
- `accounting.listener.ts` - Audit trail timestamps

Use these as reference implementations when adding new date operations.

---

## Summary

| Aspect | Backend | Web Admin |
|--------|---------|-----------|
| **Language** | TypeScript (NestJS) | TypeScript (Next.js) |
| **Architecture** | Feature-Based DDD | Feature-First + Clean Arch |
| **Module Location** | `/backend/src/modules/` | `/web-admin/src/features/` |
| **Layers** | Domain, Application, Infrastructure, Presentation | Actions, Hooks, Services, Store, Components |
| **Business Logic** | Services in Application | Hooks in Features |
| **HTTP/Storage** | Repositories in Infrastructure | Services in Features |
| **UI** | Controllers in Presentation | Pages in App Router |
| **Dependency Flow** | Presentation → Application → Domain | Page → Hook → Action → Service |
| **Routing** | Controllers with decorators | Next.js App Router |
| **State Management** | N/A | Zustand/Context (feature or shared) |
| **Date/Time Handling** | Luxon (America/Santiago) | User's local timezone |
