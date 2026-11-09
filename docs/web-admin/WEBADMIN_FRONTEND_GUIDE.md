# Web Admin - Guia Detallada del Frontend

## Objetivo

Este documento explica como esta construido actualmente el frontend de `web-admin`, cuales son sus capas principales, que patrones conviven hoy en el proyecto y deja recetas practicas para extenderlo sin romper su estructura.

No describe una arquitectura ideal teorica. Describe el estado real del codigo y, cuando corresponde, aclara los patrones que hoy ya existen en el repositorio.

---

## 1. Stack y base tecnica

`web-admin` esta construido con:

- `Next.js 16` con `App Router`
- `React 19`
- `TypeScript`
- `Tailwind CSS`
- `NextAuth` para autenticacion
- `@tanstack/react-query` para consulta y cache de datos en cliente
- `fetch` y `apiClient` para comunicacion con backend
- `zustand` instalado para estados locales por feature cuando se necesite

Scripts principales del proyecto:

```json
{
  "dev": "next dev -p 3021",
  "build": "next build",
  "start": "next start -p 3021",
  "lint": "eslint"
}
```

El frontend corre en el puerto `3021` y normalmente consume el backend NestJS configurado por `BACKEND_API_URL` o `NEXT_PUBLIC_API_URL`.

---

## 2. Estructura general real

Estructura superior de `src`:

```txt
src/
├── app/         -> rutas, layouts, route handlers y entrypoints de paginas
├── features/    -> modulos de negocio del frontend
├── hooks/       -> hooks globales puntuales
├── lib/         -> auth, api client y utilidades tecnicas
├── providers/   -> providers globales de React
├── shared/      -> componentes UI, utilidades y recursos reutilizables
├── types/       -> declaraciones compartidas
└── global.d.ts  -> tipos globales
```

### Lectura correcta de estas carpetas

- `app/` representa el sistema de ruteo de Next.js, no el negocio completo.
- `features/` contiene la mayor parte de la logica funcional reutilizable.
- `shared/` concentra el design system y utilidades comunes.
- `providers/` arma el contexto global de sesion, queries, toasts y errores.
- `lib/` contiene integraciones tecnicas transversales como auth y cliente HTTP.

---

## 3. Arquitectura real: que patrones conviven hoy

En el codigo actual no existe un solo flujo obligatorio. Conviven estos patrones:

### Patron A: Page -> Feature Component -> Hook -> Server Action -> Backend

Se ve por ejemplo en `company` y `sellers`.

```txt
app/admin/company/page.tsx
  -> features/company/components/CompanyPage.tsx
  -> features/company/hooks/useCompany.ts
  -> features/company/actions/company.action.ts
  -> fetch al backend
```

### Patron B: Page -> Feature Component -> Hook -> Service -> apiClient -> Backend

Se ve por ejemplo en `payments`.

```txt
app/admin/payments/page.tsx
  -> features/payments/components/PaymentsPage.tsx
  -> features/payments/hooks/usePayments.ts
  -> features/payments/services/payments.service.ts
  -> lib/api/client.ts
  -> backend
```

### Patron C: Route Handler de Next -> Backend protegido -> Frontend

Se usa para ciertos casos donde la app necesita actuar del lado servidor o proteger tokens de sesion.

```txt
app/api/transactions/[id]/route.ts
  -> getServerSession(authOptions)
  -> obtiene token
  -> fetch al backend
  -> responde JSON al cliente
```

### Conclusiones practicas

- La aplicacion es `feature-first`, pero no totalmente uniforme.
- Hay features que usan `server actions` con `fetch` directo.
- Hay features que usan `services` y `apiClient`.
- Hay rutas `app/api/*` que funcionan como proxy autenticado.
- Hay una fuerte base de componentes compartidos en `shared/components/ui`.

---

## 4. App Router: como esta organizado

La carpeta `app/` contiene:

- `layout.tsx` raiz de la aplicacion
- paginas publicas o de entrada
- layouts por seccion como `app/admin/layout.tsx`
- rutas API en `app/api/*`
- paginas concretas por modulo como `app/admin/company/page.tsx`

### Root layout

El layout raiz define metadata, viewport, fuentes, PWA y providers globales.

Ejemplo real simplificado:

```tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>
        <ToastProvider>
          <ErrorHandlerProvider>
            <AuthProvider>
              <NotificationsInitializer />
              {children}
            </AuthProvider>
          </ErrorHandlerProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
```

### Admin layout

El layout de administracion agrega la shell visual del sistema:

- `TopBar`
- `SideBar`
- dialogos globales como cambio de contrasena
- calculo de titulo segun pathname

Este layout es el que le da al panel su estructura persistente de navegacion.

---

## 5. Providers globales

Los providers estan en `src/providers`.

### Provider principal de autenticacion y queries

`AuthProvider` envuelve:

- `SessionProvider` de NextAuth
- `QueryClientProvider` de React Query
- `SessionSyncProvider`

Ejemplo real:

```tsx
const queryClient = new QueryClient();

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <SessionSyncProvider>{children}</SessionSyncProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
```

### Que resuelven estos providers

- sesion del usuario autenticado
- cache y refetch de consultas
- sincronizacion de sesion entre pantallas
- manejo transversal de errores y toasts
- inicializacion de notificaciones

---

## 6. Autenticacion

La autenticacion esta construida sobre `NextAuth` con `CredentialsProvider`.

### Flujo actual

```txt
Formulario de login
  -> NextAuth authorize()
  -> POST /auth/login en backend
  -> backend retorna user + access_token
  -> NextAuth guarda accessToken en JWT
  -> session callback expone accessToken al frontend
```

### Puntos clave del flujo

- El backend es quien valida usuario y contrasena.
- El frontend no autentica por si solo.
- El `accessToken` del backend se propaga a la sesion de NextAuth.
- Algunas rutas server-side usan `getServerSession` para recuperar ese token.

Ejemplo simplificado del `authorize` actual:

```tsx
const response = await fetch(`${backendUrl}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userName: credentials.userName,
    pass: credentials.password,
  }),
});
```

### Route handler de auth

La ruta:

```txt
app/api/auth/[...nextauth]/route.ts
```

simplemente exporta el handler de NextAuth para `GET` y `POST`.

---

## 7. Comunicacion con backend

El frontend `web-admin` no se conecta a base de datos. Toda la data de negocio viene del backend.

### 7.1 apiClient centralizado

`src/lib/api/client.ts` centraliza:

- URL base del backend
- headers JSON
- insercion opcional de token
- parseo de errores
- helpers `get`, `post`, `patch`, `delete`

Ejemplo real:

```ts
export const apiClient = new ApiClient(API_BASE_URL);

await apiClient.get('/payments');
await apiClient.post('/payments', data);
await apiClient.patch('/sellers/123/commission', payload, token);
```

### 7.2 Server actions con fetch directo

Hay features que usan acciones server-side sin pasar por `apiClient`.

Ejemplo real en `company.action.ts`:

```ts
export async function getCompanyAction() {
  const response = await fetch(`${BACKEND_API_URL}/companies`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    next: { revalidate: 0 },
  });

  return response.json();
}
```

### 7.3 Route handlers como proxy seguro

Hay rutas `app/api/*` que obtienen la sesion y reenvian la solicitud al backend.

Ejemplo real simplificado:

```ts
export async function GET(_: Request, { params }: { params: any }) {
  const session = await getServerSession(authOptions as any);
  const token = (session as any)?.user?.accessToken;

  const res = await fetch(`${API_URL}/transactions/${params.id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  });

  return NextResponse.json(await res.json());
}
```

### Que significa esto para el proyecto

Hoy el frontend tiene tres maneras reales de hablar con backend:

1. `services` usando `apiClient`
2. `server actions` usando `fetch`
3. `route handlers` usando `getServerSession` y `fetch`

---

## 8. Estructura de features

Las features viven en `src/features/*`.

Ejemplos reales:

- `company`
- `payments`
- `sellers`
- `sales`
- `reports`
- `customers`

### Estructura habitual encontrada

```txt
features/{feature}/
├── actions/
├── hooks/
├── services/
├── components/
├── types/
└── utils/
```

No todas las features usan todas las carpetas al mismo nivel de madurez, pero esa es la forma general del proyecto.

---

## 9. Ejemplo real 1: feature company

Esta feature muestra muy bien el patron con `server action`.

### Flujo real

```txt
app/admin/company/page.tsx
  -> renderiza CompanyPage dentro de Suspense

features/company/components/CompanyPage.tsx
  -> usa useCompany()

features/company/hooks/useCompany.ts
  -> useQuery({ queryFn: getCompanyAction })

features/company/actions/company.action.ts
  -> fetch directo a /companies
```

### Entrada de pagina

```tsx
export default function CompanyAdminPage() {
  return (
    <Suspense fallback={<DotProgress />}>
      <CompanyPage />
    </Suspense>
  );
}
```

### Hook real

```tsx
export function useCompany() {
  const { data, isLoading, error, isError } = useQuery({
    queryKey: ['company'],
    queryFn: async () => getCompanyAction(),
    staleTime: 5 * 60 * 1000,
  });

  return {
    company: data || null,
    isLoading,
    isError,
    error,
  };
}
```

### Componente de feature

```tsx
export default function CompanyPage() {
  const { company, isLoading, isError } = useCompany();

  if (isLoading) return <DotProgress />;
  if (isError || !company) return <Alert variant="error">Error</Alert>;

  return (
    <div className="space-y-6">
      <CompanyHeader company={company} />
      <CompanyInfoSection company={company} />
      <CompanyAccountsSection companyId={company.id} />
    </div>
  );
}
```

### Que enseña este ejemplo

- la pagina de `app/` es delgada
- la composicion real vive en `features/`
- la consulta se encapsula en un hook
- React Query hace cache, loading y error handling

---

## 10. Ejemplo real 2: feature payments

Esta feature muestra el patron con `service` y `apiClient`.

### Flujo real

```txt
app/admin/payments/page.tsx
  -> PaymentsPage

features/payments/components/PaymentsPage.tsx
  -> usePayments()
  -> paymentsService.createPayment()

features/payments/hooks/usePayments.ts
  -> queryFn: paymentsService.getPayments()

features/payments/services/payments.service.ts
  -> apiClient.get('/payments')
  -> apiClient.post('/payments', data)
```

### Servicio real

```ts
export const paymentsService = {
  async getPayments(): Promise<Payment[]> {
    return apiClient.get('/payments');
  },

  async createPayment(data: CreatePaymentDTO): Promise<Payment> {
    return apiClient.post('/payments', data);
  },
};
```

### Hook real

```tsx
export function usePayments() {
  const query = useQuery<Payment[]>({
    queryKey: ['payments'],
    queryFn: () => paymentsService.getPayments(),
    initialData: [],
  });

  return {
    payments: query.data ?? [],
    ...query,
  };
}
```

### Componente real

```tsx
export function PaymentsPage() {
  const { payments, isLoading, error, refetch } = usePayments();

  const handleCreatePayment = async (payload: CreatePaymentDTO) => {
    await paymentsService.createPayment(payload);
    await refetch();
  };

  return (
    <>
      <PaymentsTable rows={payments} />
      <CreatePaymentDialog onSubmit={handleCreatePayment} />
    </>
  );
}
```

### Que enseña este ejemplo

- hay features donde el `service` es la fuente principal de integracion
- algunos componentes ejecutan mutaciones directamente contra el service
- `refetch()` se usa para refrescar luego de crear registros

---

## 11. Shared UI y design system

La carpeta `src/shared/components/ui` es una de las piezas mas importantes del frontend.

Incluye componentes como:

- `Button`
- `IconButton`
- `Card`
- `Alert`
- `Badge`
- `TextField`
- `Select`
- `AutoComplete`
- `Tabs`
- `Dialog`
- `DataGrid`
- `DotProgress`
- `TopBar`
- `SideBar`
- `FileUploader`
- `LocationPicker`

Tambien existe documentacion interna en:

```txt
src/shared/components/ui/DOCUMENTATION.md
```

### Rol de esta carpeta

- centraliza la UI reutilizable
- evita repetir estilos en cada feature
- mantiene consistencia visual
- encapsula patrones comunes de formularios, tablas y dialogos

### Ejemplo real: estados de carga

Muchas pantallas usan `DotProgress` como loader central.

```tsx
if (isLoading) {
  return <DotProgress />;
}
```

### Ejemplo real: uploader multimedia

El componente `MultimediaUploader` ya resuelve:

- seleccion de archivos
- validacion basica de tipo y tamano
- preview con `URL.createObjectURL`
- variantes `default`, `avatar` y `banner`

Ejemplo de uso:

```tsx
<MultimediaUploader
  uploadPath="/products/media"
  label="Subir imagenes"
  accept="image/*,video/*"
  maxFiles={5}
  onChange={(files) => setFiles(files)}
/>
```

Nota: hoy la prop `uploadPath` existe en la interfaz del componente, pero el manejo visible en el componente esta mas enfocado en seleccion y preview del archivo que en la subida directa al backend.

---

## 12. Estado y cache

El manejo de estado actual se reparte asi:

### React Query

Se usa para:

- lectura de datos remotos
- cache por `queryKey`
- `isLoading`, `isError`, `error`
- refetch manual

Ejemplos de keys reales:

- `['company']`
- `['payments']`
- `['sellers', limit, offset]`

### useState y useMemo

Se usan dentro de componentes para:

- filtros locales
- dialogs abiertos/cerrados
- inputs temporales
- transformaciones de listas para la UI

### Zustand

Esta instalado como dependencia, pero en lo revisado no es el patron dominante actual. Se reserva para estados compartidos de feature cuando haga falta.

---

## 13. Tipos y utilidades

Cada feature tiende a modelar sus contratos en `types/`.

Ejemplo de uso:

- `Company`
- `UpdateCompanyDTO`
- `Payment`
- `CreatePaymentDTO`
- `Seller`

Las utilidades de dominio viven normalmente en `utils/` de cada feature o en `shared/utils` cuando son generales.

Ejemplo real en `company.service.ts`:

```ts
formatRUT(rut: string): string
getCompanyDisplayName(company: Company | null): string
getCompanyPhone(company: Company | null): string
getCompanyEmail(company: Company | null): string
```

En este caso ese archivo se llama `service`, pero funcionalmente contiene helpers de formato y presentacion, no llamadas HTTP. Ese detalle tambien muestra que el repo no es completamente uniforme todavia.

---

## 14. PWA, metadata y concerns globales

El layout raiz tambien resuelve capacidades globales del producto:

- metadata de Next.js
- viewport mobile
- iconos y manifest PWA
- registro de service worker
- fuentes Google

Eso significa que `web-admin` no es solo un dashboard React; tambien esta preparado como aplicacion instalable.

---

## 15. Recetas practicas para escribir nuevas piezas

Esta seccion deja ejemplos listos para usar siguiendo los patrones que hoy existen en el proyecto.

### Receta 1: crear una nueva pagina administrativa delgada

Objetivo: mantener `app/` ligera y dejar la logica real en `features/`.

```tsx
// src/app/admin/invoices/page.tsx
'use client';

import { Suspense } from 'react';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import InvoicesPage from '@/features/invoices/components/InvoicesPage';

export default function InvoicesAdminPage() {
  return (
    <Suspense fallback={<DotProgress />}>
      <InvoicesPage />
    </Suspense>
  );
}
```

### Receta 2: crear una feature con hook + service + apiClient

Este es el patron mas claro cuando la logica cliente necesita consultas y mutaciones simples.

```ts
// src/features/invoices/services/invoices.service.ts
import { apiClient } from '@/lib/api/client';
import type { Invoice, CreateInvoiceDTO } from '../types/invoice.types';

export const invoicesService = {
  async getInvoices(): Promise<Invoice[]> {
    return apiClient.get('/invoices');
  },

  async createInvoice(payload: CreateInvoiceDTO): Promise<Invoice> {
    return apiClient.post('/invoices', payload);
  },
};
```

```tsx
// src/features/invoices/hooks/useInvoices.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { invoicesService } from '../services/invoices.service';

export function useInvoices() {
  const query = useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoicesService.getInvoices(),
    initialData: [],
  });

  return {
    invoices: query.data ?? [],
    ...query,
  };
}
```

```tsx
// src/features/invoices/components/InvoicesPage.tsx
'use client';

import Alert from '@/shared/components/ui/Alert/Alert';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import { useInvoices } from '../hooks/useInvoices';

export default function InvoicesPage() {
  const { invoices, isLoading, error } = useInvoices();

  if (isLoading) return <DotProgress />;
  if (error) return <Alert variant="error">No se pudieron cargar las facturas.</Alert>;

  return <pre>{JSON.stringify(invoices, null, 2)}</pre>;
}
```

### Receta 3: crear una feature con hook + server action

Este patron ya existe y es util cuando se quiere ejecutar la consulta del lado servidor via action.

```ts
// src/features/invoices/actions/invoices.action.ts
'use server';

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3020';

export async function getInvoicesAction() {
  const response = await fetch(`${BACKEND_API_URL}/invoices`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error('No se pudieron obtener las facturas');
  }

  return response.json();
}
```

```tsx
// src/features/invoices/hooks/useInvoices.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getInvoicesAction } from '../actions/invoices.action';

export function useInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: () => getInvoicesAction(),
  });
}
```

### Receta 4: crear un route handler como proxy autenticado

Usar este patron cuando el navegador no deberia manejar directamente la llamada o cuando se necesita leer la sesion server-side.

```ts
// src/app/api/invoices/[id]/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions as any);
  const token = (session as any)?.user?.accessToken;

  if (!token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const response = await fetch(`${API_URL}/invoices/${params.id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  });

  return NextResponse.json(await response.json(), { status: response.status });
}
```

### Receta 5: crear una pantalla con DataGrid y componentes shared

```tsx
'use client';

import Card from '@/shared/components/ui/Card/Card';
import Alert from '@/shared/components/ui/Alert/Alert';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import DataGrid from '@/shared/components/ui/DataGrid/DataGrid';
import { useInvoices } from '../hooks/useInvoices';

export function InvoicesTablePage() {
  const { invoices, isLoading, error } = useInvoices();

  if (isLoading) return <DotProgress />;
  if (error) return <Alert variant="error">Error cargando facturas.</Alert>;

  return (
    <Card>
      <DataGrid rows={invoices} columns={[]} />
    </Card>
  );
}
```

### Receta 6: usar el uploader multimedia existente

```tsx
'use client';

import { useState } from 'react';
import { MultimediaUploader } from '@/shared/components/ui/FileUploader/MultimediaUploader';

export function ProductMediaSection() {
  const [files, setFiles] = useState<File[]>([]);

  return (
    <MultimediaUploader
      uploadPath="/products"
      label="Fotos del producto"
      accept="image/*"
      maxFiles={4}
      onChange={setFiles}
    />
  );
}
```

---

## 16. Reglas practicas para mantener coherencia

Si vas a extender `web-admin`, estas reglas resumen bien como trabajar sobre lo ya existente:

1. Deja las paginas de `app/` lo mas delgadas posible.
2. Mueve composicion y comportamiento reutilizable a `features/`.
3. Usa `shared/components/ui` antes de crear UI nueva.
4. Para lecturas cliente, `React Query` ya es el mecanismo dominante.
5. Si la integracion necesita token server-side, crea `app/api/*` como proxy.
6. Si una feature ya usa `actions`, no mezcles sin razon un segundo patron dentro del mismo flujo.
7. Si una feature ya usa `services` y `apiClient`, manten ese estilo dentro de esa feature.
8. Modela contratos en `types/` y evita `any` innecesario.

---

## 17. Observaciones importantes del estado actual

Hay varios puntos que conviene conocer para leer bien el codigo:

- El README del proyecto describe una arquitectura mas estricta que la implementacion real actual.
- En algunas features el nombre `service` representa helpers de UI o formato, no siempre integracion HTTP.
- Algunas mutaciones se hacen desde componentes llamando services directamente.
- Algunas consultas usan `server actions`, otras usan `services` cliente.
- El proyecto tiene una base compartida fuerte, pero todavia no esta 100% homogeneizado.

Eso no impide trabajar bien, pero si obliga a mirar primero como esta hecha cada feature antes de extenderla.

---

## 18. Resumen ejecutivo

`web-admin` esta hecho como una aplicacion Next.js con App Router, autenticacion con NextAuth, queries cliente con React Query y una capa compartida de UI bastante amplia.

La arquitectura general es `feature-first`, pero en la practica conviven tres estilos de integracion con backend:

1. hooks + server actions
2. hooks + services + apiClient
3. route handlers server-side como proxy autenticado

La mejor forma de trabajar en este frontend es:

- leer primero la feature concreta
- respetar el patron que ya usa esa feature
- reutilizar shared UI
- mantener `app/` delgada
- centralizar contratos y comportamiento en `features/`
