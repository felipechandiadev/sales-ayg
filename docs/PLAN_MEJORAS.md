# Plan de mejoras (puntos débiles)

Cada fase es una rama y un PR propios, con CI en verde antes de pasar a la siguiente. Orden por riesgo y dependencia. "Decisión" marca lo que necesita respuesta del negocio antes de ejecutar.

## Estado (diciembre 2026)

| Fase | Estado |
|---|---|
| 0 a 4 | Hechas y en `main` |
| 5 Refresh token | Hecha: access 15 min, refresh 7 días con rotación y revocación |
| 6 Auditoría | Hecha: accesos, dinero y usuarios; consulta solo administradores; sin borrado |
| 7 Tipos y lint | Hecha en lo mecánico: quedan los avisos de `react-hooks` y `<img>` en los frontends, y los `any` de DTO, seeds y controladores de ventas (ver `TECH_DEBT.md`) |
| 8 Interfaz | Hecha |
| 9 Documentación | Hecha para lo ya cerrado; repetir al cerrar las fases 5 y 6 |

## Fase 0 — Integrar lo pendiente (0,5 día)
1. Revisar los 27 commits de `fix/reports-auth-customer-detail` (`/code-review`).
2. Abrir PR a `main`, esperar CI, integrar.
3. Crear las ramas siguientes desde `main` actualizado.
**Listo cuando:** `main` contiene todo y la rama antigua se archiva.

## Fase 1 — Folios de factura únicos (0,5–1 día)
1. Consulta SQL que liste folios duplicados por empresa/tipo.
2. **Decisión:** cómo resolver cada duplicado (renumerar, anular o dejar uno).
3. Script de saneamiento con respaldo previo y modo simulación.
4. Migración que crea el índice único (parcial, si hay folios nulos).
5. Test e2e: dos ventas con el mismo folio → la segunda devuelve 409 y la base lo respalda.
**Listo cuando:** la migración aplica sobre una copia de producción y el CI de migraciones pasa.

## Fase 2 — Tests del flujo crítico (2–3 días)
1. e2e venta → pago → asiento contable: saldo del cliente, asientos balanceados (debe = haber), numeración.
2. e2e anulación y nota de crédito: los asientos se revierten y el saldo vuelve.
3. e2e pago parcial, sobrepago y pagos concurrentes sobre la misma deuda.
4. Tests unitarios de `accounting.listener` y del libro mayor.
5. Reportar cobertura en CI (sin umbral al inicio, luego un umbral que solo sube).
**Listo cuando:** el flujo completo está cubierto y un cambio que rompa el balance contable falla en CI.

## Fase 3 — Código muerto de asientos (0,5 día)
1. Confirmar con `grep` y cobertura que `create-sale-entries.service.ts` y `create-payment-entries.service.ts` no tienen llamadores.
2. **Decisión:** confirmar la eliminación.
3. Eliminarlos, quitarlos del módulo y limpiar imports. Typecheck y tests.
**Hacer después de la Fase 2**, para que los tests demuestren que nada depende de ellos.

## Fase 4 — Consultas sin límite y paginación (2–3 días)
1. Listar los 14 servicios con `find` sin tope y clasificarlos: catálogo acotado (se deja) o crece sin control (se corrige).
2. Para los que crecen: paginación con `take/skip` y tope máximo en el DTO.
3. Libro mayor y estado de cuenta: calcular saldo corrido y totales con agregación SQL (funciones de ventana), luego paginar.
4. Adaptar las pantallas de web-admin que los consumen.
5. Exportaciones (Excel/CSV): mantener sin paginar, pero con flujo en streaming o límite documentado.
**Listo cuando:** ninguna consulta de crecimiento libre queda sin límite y los totales coinciden con los de antes (test de regresión con datos del seed).

## Fase 5 — Sesión con refresh token (1–2 días)
1. **Decisión:** duración del access token (p. ej. 15–60 min) y del refresh (p. ej. 7–30 días).
2. Backend: endpoint `POST /auth/refresh`, refresh token rotativo guardado con hash, revocación al cambiar contraseña o dar de baja.
3. NextAuth en web-admin y web-seller: renovar en el callback `jwt`, cerrar sesión si el refresh falla.
4. Tests e2e: renovación correcta, refresh reutilizado → rechazado, usuario dado de baja → rechazado.
5. Actualizar `SECURITY.md`.

## Fase 6 — Módulo de auditoría (3–5 días)
1. **Decisión:** qué acciones se registran (login, anulaciones, cambios de comisión, ajustes de caja, borrados…) y quién puede consultar.
2. Entidad `audit_log` (usuario, acción, entidad, id, antes/después, IP, fecha) y migración.
3. Servicio de registro + interceptor o decorador `@Audit()` en las rutas elegidas.
4. Endpoint de consulta con filtros y paginación, solo ADMIN.
5. Reemplazar la página "Próximamente" de `/admin/audit` por la tabla con filtros.
6. Tests de registro y de autorización.

## Fase 7 — Deuda de tipos y lint (continua, 1 día por tanda)
1. Atacar primero los `any` en DTOs de respuesta y `metadata` JSON (backend), luego formularios y DataGrid.
2. Corregir los hooks marcados (`set-state-in-effect`, `exhaustive-deps`).
3. Tras cada tanda, bajar los `--max-warnings` de CI al valor real y actualizar `TECH_DEBT.md`.
4. Dividir `useNotificationsSocket.ts` (440 líneas).
**Meta sugerida:** bajar ~30 % por tanda hasta llegar a 0 en backend.

## Fase 8 — Pendientes menores de interfaz (1 día)
1. `UserProfileDropdown` en `TopBar` y descomentar el bloque.
2. Descarga de recibos de cobro en `web-seller/.../cobranza/page.tsx`.
3. Revisar el comentario "CRÍTICO" de `auth-options.ts` (token guardado) y confirmar que se cumple.

## Fase 9 — Documentación (0,5 día, al cerrar cada fase)
1. Actualizar `IMPLEMENTATION_ROADMAP.md` (hoy desactualizado).
2. Escribir `CHANGELOG.md` desde el historial de git.
3. Mantener `TECH_DEBT.md` y `SECURITY.md` al día en cada PR.

## Decisiones que necesito de ti
| # | Decisión | Bloquea |
|---|---|---|
| 1 | Cómo resolver los folios duplicados | Fase 1 |
| 2 | Confirmar eliminar los servicios de asientos sin uso | Fase 3 |
| 3 | Duración de access y refresh token | Fase 5 |
| 4 | Acciones a auditar y quién consulta | Fase 6 |

## Orden recomendado
0 → 1 → 2 → 3 → 4 → 5 → 6, con la 7, 8 y 9 en paralelo o al final. Las fases 0, 2, 4, 7, 8 y 9 no necesitan decisiones y puedo empezarlas de inmediato.
