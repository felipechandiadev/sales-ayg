# Seguridad y permisos

Este documento describe cómo se autentica y autoriza la API (`backend/`) y qué puede hacer cada rol. Refleja el comportamiento implementado; si cambia, actualizar también los tests de `backend/test/authz.e2e-spec.ts`.

## Autenticación

- **Por defecto, toda ruta exige un JWT válido.** Lo aplica un guard global (`JwtAuthGuard`, registrado como `APP_GUARD` en `backend/src/app.module.ts`).
- Una ruta solo es pública si lleva `@Public()`. Hoy son:
  - `POST /auth/login`
  - `GET /media/health` y `GET /media/health/check`
  - `GET /regions` y `GET /regions/:regionKey/communes` (catálogo que el servidor de web-admin pide sin token)
- El login tiene límite de intentos: 5 por minuto por IP (`@nestjs/throttler`, solo en `POST /auth/login`). Al superarlo responde `429`.

## Autorización por rol

Hay dos roles: `ADMIN` y `SELLER`. Un `ADMIN` pasa todas las restricciones. Las rutas sin `@Roles` las puede usar cualquier usuario autenticado.

| Área | SELLER | ADMIN |
|---|---|---|
| Login y cambio de contraseña propio | Sí | Sí |
| Usuarios, empresas, cuentas de empresa, personas, pagos a proveedores (A/P), contabilidad | No | Sí |
| Vendedores (listado, comisiones, cuentas bancarias) | No | Sí |
| Perfil de vendedor | Solo el propio | Sí |
| Catálogo: productos, categorías, unidades (lectura) | Sí | Sí |
| Catálogo: crear, editar, borrar, subir imagen | No | Sí |
| Clientes: crear, listar, ver, editar, estado de cuenta | Solo los asignados a él (al crear, quedan asignados a él) | Todos |
| Clientes: borrar | No | Sí |
| Ventas, notas de venta y cobros de **sus** clientes | Sí, solo lo propio | Todo |
| Listado general de transacciones, notas de crédito, pagos recibidos | No | Sí |
| Anular transacción, nota de crédito, exportar notas a Excel | No | Sí |
| Caja de vendedores y resumen de ventas | Solo lo propio | Todo |
| Notificaciones | Solo las propias | Solo las propias |
| Media: subir archivos | Sí | Sí |
| Media: borrar | No | Sí |

Reglas que el servidor aplica aunque el cliente envíe otro valor:
- El `sellerId` de la query de clientes se ignora para vendedores.
- El `userId` de la query de ventas y del resumen se ignora para vendedores.
- Un vendedor que pide un registro ajeno (cliente, deuda, transacción, notificación) recibe `404`, para no confirmar que existe.

## Cómo marcar una ruta

```ts
import { Public } from '@shared/decorators/public.decorator';
import { Roles } from '@shared/decorators/roles.decorator';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Roles(UserRole.ADMIN)          // solo administradores
@Get('reportes')
reportes() { ... }

@Public()                       // sin token (usar con cuidado)
@Get('catalogo-publico')
catalogo() { ... }

@Get('mis-datos')
misDatos(@CurrentUser() user: AuthContext) { ... }   // user.userId, user.role
```

Una ruta nueva **queda protegida por defecto**. Si necesita acceso público o por rol, hay que marcarla de forma explícita.

## Frontends

- Las acciones de servidor de web-admin y web-seller deben enviar el token de la sesión: `authorizationHeaders()` (`lib/auth/server-auth.ts`).
- Las imágenes y los archivos protegidos no se pueden poner directamente en `<img src>` o `<iframe src>`, porque el navegador no envía el token. Hay que descargarlos con `fetch` y el token, y mostrar una URL local (`shared/utils/media-blob.ts`).

## Pruebas

`backend/test/authz.e2e-spec.ts` verifica:
- Que todas las rutas registradas respondan `401` sin token, salvo las públicas. Así una ruta nueva sin protección rompe el CI.
- Que un vendedor reciba `403` en las rutas de administrador.
- Que un vendedor no vea datos de otro vendedor (clientes, ventas, perfil, notificaciones).
- El límite de intentos de login.

Requiere PostgreSQL: `TEST_DB_HOST=... TEST_DB_NAME=<base con "test" en el nombre> npx jest --runInBand`.

## Pendientes conocidos

- **Contraseñas en texto plano.** El login compara `foundUser.pass !== credentials.pass` y no hay hash. Es el riesgo de seguridad más grave que queda; requiere migración de contraseñas existentes.
- **Login carga todos los usuarios** para buscar uno (`listUsersService.execute()`).
- **Folio de factura:** es obligatorio y se valida el formato, pero aún falta el índice único en la base (hay que revisar duplicados existentes primero).
