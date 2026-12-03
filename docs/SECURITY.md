# Seguridad y permisos

Este documento describe cómo se autentica y autoriza la API (`backend/`) y qué puede hacer cada rol. Refleja el comportamiento implementado; si cambia, actualizar también los tests de `backend/test/authz.e2e-spec.ts`.

## Autenticación

- **Por defecto, toda ruta exige un JWT válido.** Lo aplica un guard global (`JwtAuthGuard`, registrado como `APP_GUARD` en `backend/src/app.module.ts`).
- Una ruta solo es pública si lleva `@Public()`. Hoy son:
  - `POST /auth/login`
  - `GET /media/health` y `GET /media/health/check`
  - `GET /regions` y `GET /regions/:regionKey/communes` (catálogo que el servidor de web-admin pide sin token)
- El login tiene dos límites (`@nestjs/throttler`, solo en `POST /auth/login`):
  - 5 intentos por minuto para una cuenta desde una IP: frena adivinar una contraseña.
  - 30 intentos por minuto desde una IP, entre cuentas: frena el barrido de cuentas.
  Al superarlo responde `429`. Una cuenta bloqueada no impide entrar a otra desde la misma IP.
- **Sesión con refresh token.** El token de acceso dura **15 minutos** (`JWT_ACCESS_TTL`) y el refresh token **7 días** (`REFRESH_TOKEN_TTL_DAYS`).
  - El refresh token es aleatorio (384 bits) y en la base solo se guarda su hash SHA-256 (`refresh_tokens`).
  - `POST /auth/refresh` lo cambia por un par nuevo: el usado queda revocado (rotación).
  - Si un token ya revocado se presenta de nuevo, se revoca toda la familia (todas las rotaciones de ese inicio de sesión): se asume que alguien lo copió.
  - Se revocan todos los refresh tokens del usuario al cambiar su contraseña; `POST /auth/logout` revoca la sesión; al borrar al usuario se eliminan en cascada.
  - Un usuario dado de baja pierde acceso a los 15 minutos como máximo (su access token vigente vence solo) y no puede renovar.
  - `POST /auth/refresh` no lleva límite por IP: el token no se adivina y los frontends renuevan desde un mismo servidor.
- **NextAuth (web-admin y web-seller).** El JWT de NextAuth guarda ambos tokens en su cookie cifrada y renueva el access token al leer la sesión si venció (`lib/auth/refresh-token.ts`). Como el backend cierra la familia ante un token reutilizado, el resultado de cada rotación se recuerda un minuto para que peticiones simultáneas no reutilicen el token viejo. Si el backend no responde, la sesión se conserva y se reintenta; si lo rechaza, la sesión se cierra. `SessionProvider` relee la sesión cada 4 minutos para que la cookie reciba el token renovado.
- Cabeceras HTTP de seguridad con `helmet`.
- CORS: los orígenes se leen de `CORS_ORIGINS` (lista separada por comas). En producción, sin esa variable no se permite ningún origen del navegador.

## Autorización por rol

Hay dos roles: `ADMIN` y `SELLER`. Un `ADMIN` pasa todas las restricciones. Las rutas sin `@Roles` las puede usar cualquier usuario autenticado.

| Área | SELLER | ADMIN |
|---|---|---|
| Login y cambio de contraseña propio | Sí | Sí |
| Usuarios, empresas, cuentas de empresa, personas, pagos a proveedores (A/P), contabilidad | No | Sí |
| Vendedores (listado, comisiones, cuentas bancarias) | No | Sí |
| Metas, planes de comisión, liquidaciones, tablero y simulador | No | Sí |
| Sus propias metas (`/seller-goals/me`) y liquidaciones aprobadas o pagadas (`/commission-statements/me`) | Solo las propias | Sí |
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

## Subidas de archivos

- Tamaño máximo: 15 MB por archivo (`backend/src/shared/constants/upload.ts`). Mayor tamaño responde `413`.
- Tipos permitidos: JPEG, PNG, WEBP, GIF y PDF. Otro tipo responde `400`.
- El contenido real debe coincidir con el tipo declarado, comprobado por los primeros bytes del archivo (`shared/utils/file-signature.util.ts`). Si no coincide, responde `400`.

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

## Contraseñas

- Se guardan con bcrypt (`shared/utils/password.util.ts`). Alta, actualización y cambio de contraseña siempre guardan un hash.
- Las cuentas creadas antes del cambio tenían texto plano. Se aceptan una vez; en ese mismo login se reemplazan por un hash. No hace falta migración.

## Pendientes conocidos

- **Folio de factura:** es obligatorio, único entre ventas (el servidor responde 409 si ya existe) y con formato validado. Falta el índice único en la base: antes hay que revisar y resolver folios duplicados que ya existan.
- **Límite de login por IP:** 5 intentos por minuto. Una oficina detrás de una sola IP puede alcanzarlo; revisar el valor con el uso real.
- **Auditoría:** las acciones sensibles aún no quedan registradas (módulo previsto, no implementado).


## Auditoría

Tabla `audit_logs`, solo de agregar: triggers de la base rechazan `UPDATE`, `DELETE` y `TRUNCATE`. No hay borrado automático; conviene revisar su tamaño cada año.

**Qué se registra** (acción `area.verbo`, quién, sobre qué registro, contexto e IP):
- **Accesos:** `auth.login`, `auth.login_failed` (con el motivo, nunca la contraseña), `auth.logout`, `auth.password_change`, `auth.refresh_reuse`.
- **Dinero:** notas de venta y su conversión, ventas, cobros, anulaciones, notas de crédito, rendiciones de caja y liquidaciones de comisión.
- **Usuarios y permisos:** alta, cambio y baja de usuarios; cambio de comisión y de cuentas bancarias del vendedor; planes de comisión.
- **No se registra:** clientes, productos, precios, cuentas contables ni empresa (maestros).

**Cómo se marca una ruta nueva:** `@Audit({ action, entityType, fields })` (`modules/audit/application/audit.decorator.ts`). `fields` son las claves del cuerpo que se guardan como contexto; las claves que parecen contraseñas o tokens se descartan siempre. El registro se escribe antes de responder y solo si la ruta termina con éxito. Si la auditoría falla, la operación sigue y el error queda en el log del servidor.

**Quién consulta:** solo administradores, `GET /audit` (filtros `actorId`, `action` por prefijo, `entityType`, `entityId`, `from`, `to`; paginado, máximo 100) y la pantalla Auditoría de web-admin.

**Límites conocidos:** las operaciones rechazadas no dejan registro (salvo los inicios de sesión fallidos), y el registro no está dentro de la transacción de la operación: una caída entre ambas puede dejar una operación sin registro.
