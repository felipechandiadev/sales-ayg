# Despliegue y esquema de base de datos

El esquema de PostgreSQL lo define **únicamente** el historial de migraciones en `backend/src/database/migrations/`. La aplicación no modifica tablas al arrancar.

## Variables relevantes (backend)

| Variable | Valor | Efecto |
|---|---|---|
| `RUN_MIGRATIONS` | `true` | Aplica las migraciones pendientes al arrancar. |
| `DB_SYNCHRONIZE` | `true` | **Solo desarrollo.** TypeORM crea y modifica tablas según las entidades. Nunca en producción. |
| `CORS_ORIGINS` | lista separada por comas | Orígenes del navegador permitidos. Obligatoria en producción. |

## Base nueva

```bash
cd backend
npm run migration:run      # crea todas las tablas
npm run start              # con RUN_MIGRATIONS=true si quieres que arranque ya migrado
```

## Base existente (creada antes de las migraciones)

Estas bases tienen las tablas, pero no el registro de migraciones. Hay que marcar la migración base como aplicada **una sola vez**, después de verificar que el esquema coincide:

```bash
cd backend
npm run migration:generate -- src/database/migrations/Drift --check   # debe decir "No changes"
# Si lo confirma, registrar la migración base como aplicada, sin ejecutarla:
psql "$DATABASE_URL" -c "CREATE TABLE IF NOT EXISTS migrations (id SERIAL PRIMARY KEY, timestamp bigint NOT NULL, name varchar NOT NULL);" -c "INSERT INTO migrations (timestamp, name) VALUES (1794255043127, 'InitialSchema1794255043127');"
npm run migration:show     # debe listar InitialSchema como aplicada
```

Si `--check` reporta diferencias, no marcar nada: primero corregir el esquema de la base o revisar las entidades.

## Crear una migración nueva

```bash
cd backend
npm run migration:generate -- src/database/migrations/NombreDelCambio
# revisar el archivo generado antes de commitear
npm run migration:run
```

## Revertir

```bash
npm run migration:revert   # revierte la última migración aplicada
npm run migration:show     # lista migraciones aplicadas y pendientes
```

## Verificación en CI

El job de backend aplica todas las migraciones sobre una base vacía (`migcheck`) y después ejecuta `migration:generate --check`. Si una entidad cambió sin su migración, el paso falla.

## Design system (@felipechandiadev/ui)

web-admin consume el paquete como tarball versionado en `web-admin/vendor/`, no desde el repo de kai ni desde GitHub Packages. Así `npm ci` funciona en CI y en cualquier clon.

Para actualizar el paquete, con kai-ui-web al lado del repo de sales:

```bash
web-admin/scripts/vendor-ui.sh            # o: ... vendor-ui.sh /ruta/a/kai-ui-web
```

El script compila kai, genera `felipechandiadev-ui-<versión>.tgz`, borra el anterior y actualiza `package.json` y el lock. Revisa el diff y haz commit de los tres archivos juntos. El `.tgz` se marca como binario en `.gitattributes`.
