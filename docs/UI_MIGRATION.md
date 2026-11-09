# Migración de la UI de web-admin a @felipechandiadev/ui

web-admin usa el design system `@felipechandiadev/ui` (repo `kai-ui-web`) para los primitivos. Este documento explica qué viene del paquete, qué se queda en sales y cómo actualizarlo.

## Qué viene del paquete

| Pieza | Import | Notas |
|---|---|---|
| Botones, alertas, badges, switches, tabs, cards, selects, autocomplete | `@felipechandiadev/ui` | Mismas props que las copias anteriores (superconjunto). |
| `IconButton` | `@felipechandiadev/ui` | Nombres de icono **Lucide** (`icon="Pencil"`). |
| `TextField` | `@felipechandiadev/ui` | Iconos con `startAdornment` / `endAdornment` (nodos React). |
| `Dialog`, `DeleteDialog`, `PrintDialog` | `@felipechandiadev/ui` | Ancho responsive; `DeleteDialog` para eliminar. |
| `DataGrid` | `@felipechandiadev/ui` | Búsqueda, orden, paginación, exportación y columna de acciones. |
| `Toast`, `ToastViewport` | `@felipechandiadev/ui` | Se usan a través de `ToastProvider` (`showToast`). |
| `NavProvider` | `@felipechandiadev/ui` | Contexto que requieren Tabs y DataGrid. Se monta en `src/providers/NavigationProvider.tsx`. |

## Qué se queda en sales

- `ChangePasswordDialog` (usa next-auth).
- `TopBar`, `SideBar`, `FileUploader` (multimedia): componentes de dominio, según el `ADAPTACION.md` de kai.
- Paleta de marca de sales: `--color-primary: #1C2046` en `globals.css`. Los tokens del paquete se importan antes del `:root` propio, así que la paleta de sales prevalece.

## Decisiones tomadas

- **Iconos Lucide.** Se retiraron las fuentes Material Symbols. El mapa Material → Lucide está en `web-admin/scripts/icon-map.json`; `node scripts/check-lucide-names.mjs` verifica que cada nombre exista.
- **Paquete vendorizado.** El paquete se usa como `web-admin/vendor/felipechandiadev-ui-<versión>.tgz`. No depende del repo de kai ni de GitHub Packages, así que `npm ci` funciona en CI.
- **Lucide 1.x.** `lucide-react` está en `^1.8` porque el paquete lo pide como peer; con 0.575 npm rechaza la instalación.
- **Render dinámico.** El layout raíz usa `force-dynamic`. El proveedor de navegación necesita `useSearchParams` sin fallback de Suspense.

## Cómo actualizar el paquete

```bash
web-admin/scripts/vendor-ui.sh            # o: web-admin/scripts/vendor-ui.sh /ruta/a/kai-ui-web
```

Revisa el diff de `package.json`, `package-lock.json` y el nuevo `.tgz`, y haz commit de los tres juntos. Después corre lint, tests y build.

## Verificación hecha

- Recorrido de las 29 rutas de `/admin` con sesión a 1440 y 390 px: 58 de 58 en 200, sin errores de página, sin desbordamiento de página en teléfono.
- Datos reales (seed base: 50 clientes, 20 notas de venta, 20 ventas): paginación por URL, búsqueda, diálogo de impresión de nota de venta y exportación a Excel funcionan.
- Clon limpio de la rama, `npm ci` y `npm run build` sin el repo de kai.
- Lint de web-admin en 206 advertencias y 0 errores; backend en 271 (ratchets en `ci.yml`).
- Tests: web-admin 20 (Vitest), backend 72 (Jest contra Postgres).
- Tiempo de respuesta con `force-dynamic` (5 cargas con sesión, mediana): `/admin` 8 ms, `/admin/customers` 16 ms con 50 clientes. Es un costo despreciable para una app detrás de login.

## Problemas encontrados al cerrar la migración

- **Token en las llamadas del servidor y del navegador.** `apiClient` no enviaba la sesión en 18 llamadas: 401 en imágenes de producto, cuentas de empresa y pagos. Ahora resuelve el token según el entorno (`src/lib/api/access-token.ts`).
- **Reportes.** Leían el token de `localStorage` (nunca se guarda ahí) y un objeto de filtros nuevo en cada render causaba un bucle de peticiones.
- **`searchParams` sin await.** En Next 15+ es una promesa. Clientes, unidades y categorías ignoraban la paginación y la búsqueda por URL.
- **Listado de clientes en el backend.** No paginaba y devolvía el tamaño de página como total. Ahora acepta `paged=1` y devuelve `{ data, total, limit, offset }`.
- **Columnas en teléfono.** `useScreenSize` de kai calcula `isMobile` solo en el primer evento `resize`; por eso la página nunca ocultaba columnas en un teléfono recién cargado. El hook de sales usa `matchMedia`.

## Pendientes conocidos

- **Orden de los listados.** La URL cambia (`sort=asc&sortField=…`), pero el backend de clientes no ordena y el grid no reordena en el cliente. Hace falta orden en el backend de cada listado.
- **Reportes de caja y de analítica por vendedor.** `/transactions/cash-flow` y `/analytics/salesperson` no existen en el backend (400 y 404). Hay que implementarlos o retirar esas páginas.
- **Pie de paginación del grid de kai.** Su fila no hace `flex-wrap`: en teléfono las flechas quedan fuera de pantalla y hay que desplazar el área. Corregirlo es un cambio en `kai-ui-web`.
- **`useScreenSize` de kai.** No calcula `isMobile` al montar. Corregirlo es un cambio en `kai-ui-web`.
- **Columnas de fecha** muestran la hora cruda (`20-11-2026 00:00:00`).
- **Botones de editar y eliminar** de las tablas no tienen etiqueta accesible.
- **`sitemap.ts`** apunta a `localhost:3001`: plantilla heredada, no afecta a la app.
- **`web-seller`** no migra en este plan.
