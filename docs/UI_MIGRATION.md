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

- Recorrido de las rutas de `src/app/admin/**` con sesión: respuesta 200 y sin errores de página, a 1440 y 390 px.
- Clon limpio de la rama, `npm ci` y `npm run build` sin el repo de kai.
- Lint de web-admin en 208 advertencias y 0 errores (ratchet en `ci.yml`).

## Pendientes conocidos

- En 390 px las tablas anchas hacen scroll horizontal y la columna de acciones queda fuera de vista (grid de kai).
- La paginación del DataGrid no se probó con más de una página: el seed tiene pocos registros.
- La impresión de nota de venta no se probó visualmente: el seed no tiene notas.
- `useProductImages` llama a la API sin token (401). Es previo a la migración.
- La carga inicial de notificaciones falla con "Failed to fetch" en el entorno de prueba. Es de configuración de URL.
- `web-seller` no migra en este plan.
