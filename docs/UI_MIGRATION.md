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

## Resuelto en la última tanda

- **Orden de listados.** Clientes ordena en el servidor (lista blanca de campos, desempate por id). Las tablas en memoria ordenan desde la cabecera con `sort-rows.ts`. Verificado en navegador en cuentas por cobrar, ventas por vendedor y clientes.
- **Categoría principal por vendedor.** La analítica la calcula desde las líneas de venta; coincide con una agregación SQL independiente.
- **Reporte de caja y analítica.** Ambos endpoints existen, son solo para admin y están probados contra la base (`reports.e2e-spec.ts`).
- **Fechas de documentos** en `dd-MM-yyyy` con hora de Santiago, sin hora cruda.
- **Etiquetas accesibles** en todos los botones de solo icono (barrido de 29 rutas).
- **Reporte de ventas por vendedor vacío.** El enlace usaba el id del vendedor y el backend filtra por usuario.
- **URLs del backend.** Un solo lugar (`lib/api/config.ts`).
- **Columnas en teléfono y pie de paginación.** Corregidos en kai 1.4.4.

## Pendientes conocidos

- **Orden en memoria.** Solo es correcto mientras la tabla tenga la lista completa. Si una tabla pasa a paginarse en el servidor, debe ordenar en el backend.
- **`web-seller`** no migra en este plan.
- **Seed.** Las ventas de demo se reparten entre el día 1 y hoy; no se crean ventas futuras.
