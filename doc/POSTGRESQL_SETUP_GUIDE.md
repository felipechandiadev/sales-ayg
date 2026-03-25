# PostgreSQL Setup Guide for Sales-AYG Backend

## Sistema Operativo: macOS + PostgreSQL

### 1. Instalación de PostgreSQL (si aún no está instalado)

#### Opción A: Usando Homebrew (recomendado)
```bash
# Instalar PostgreSQL
brew install postgresql@15

# Iniciar el servicio
brew services start postgresql@15

# Verificar instalación
psql --version
```

#### Opción B: Usando PostgreSQL.app
- Descargar desde https://www.postgresql.app
- Instalar y ejecutar la aplicación
- Se ejecuta automáticamente al iniciar el sistema

---

## 2. Verificar que PostgreSQL está corriendo

```bash
# Verificar estado del servicio
brew services list

# Conectar a PostgreSQL
psql -h localhost -U postgres
```

Si ves el prompt `postgres=#`, ¡PostgreSQL está funcionando!

---

## 3. Configurar Sales-AYG Database

### Opción A: Usar el script automático (recomendado)

```bash
cd /Users/felipe/dev/sales-ayg/backend
./scripts/setup-postgres.sh
```

Este script:
- ✅ Verifica que PostgreSQL esté corriendo
- ✅ Crea la base de datos `sales-ayg`
- ✅ Instala la extensión `uuid-ossp` (para UUIDs)
- ✅ Muestra las credenciales de conexión

### Opción B: Setup manual

```bash
# Conectar como superusuario
psql -h localhost -U postgres

# En el prompt de psql, ejecutar:
CREATE DATABASE "sales-ayg";
\connect sales-ayg
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
\q
```

---

## 4. Configurar variables de entorno

Edita `/backend/.env`:

```env
# Database Configuration (PostgreSQL)
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=sales-ayg
```

---

## 5. Iniciar el backend

```bash
cd /Users/felipe/dev/sales-ayg/backend

# Instalar dependencias (si es primera vez)
npm install

# Compilar TypeScript
npm run build

# Iniciar en desarrollo
npm run start:dev

# O en producción
npm run start
```

El backend debería iniciar sin errores de conexión y TypeORM debería sincronizar todas las tablas automáticamente (porque `synchronize: true` en `app.module.ts`).

---

## 6. Verificar conexión

```bash
# Ver tablas creadas
psql -h localhost -U postgres -d sales-ayg -c "\dt"

# Ver esquema completo
psql -h localhost -U postgres -d sales-ayg -c "\d"

# Ver extensiones instaladas
psql -h localhost -U postgres -d sales-ayg -c "\dx"
```

---

## 7. Comandos útiles de PostgreSQL

```bash
# Conectar a la base de datos
psql -h localhost -U postgres -d sales-ayg

# Ver todas las bases de datos
psql -h localhost -U postgres -l

# Comando interactivo en psql prompt:
\dt              # Listar todas las tablas
\d {table_name}  # Ver estructura de tabla
\du              # Ver usuarios
\l               # Listar bases de datos
\q               # Salir
```

---

## 8. Ventajas de PostgreSQL vs MySQL

| Característica | PostgreSQL | MySQL |
|----------------|-----------|-------|
| **Tipos de datos** | JSON, Arrays, JSONB, Range, HStore | JSON básico |
| **Performance JSON** | JSONB (indexable y optimizado) | JSON (sin index) |
| **Transacciones** | ACID completo, mejor soporte | Depend. del storage engine |
| **CTE (WITH)** | Soporte nativo | Limitado |
| **Full-text search** | Nativo y potente | Básico |
| **Extensiones** | PostGIS, pgvector, etc. | Limitadas |
| **JSONB Operators** | Muchos (`->`, `->>`, etc.) | Limitados |
| **Arrays** | Soporte nativo | No tiene |

---

## 9. Configuración adicional (opcional)

### Habilitar PostgreSQL para conectarse remotamente

Editar `/usr/local/var/postgres/postgresql.conf`:

```conf
# Descomenta y cambia a:
listen_addresses = 'localhost'  # Cambiar a '*' para remote access
```

Y editar `/usr/local/var/postgres/pg_hba.conf`:

```conf
# Cambiar de 'peer' a 'md5' o 'scram-sha-256':
local   all             all                                     scram-sha-256
```

Luego reiniciar PostgreSQL:
```bash
brew services restart postgresql@15
```

---

## 10. Troubleshooting

### "psql: error: could not connect to server"
```bash
# Iniciar PostgreSQL
brew services start postgresql@15

# O si no usa Homebrew:
# Abre PostgreSQL.app desde Applications
```

### "database "sales-ayg" does not exist"
```bash
# Crear la base de datos
createdb -h localhost -U postgres sales-ayg
```

### "FATAL: Ident authentication failed for user postgres"
```bash
# En el prompt de psql:
psql -h localhost -U postgres

# Cambiar contraseña si es necesario
\password postgres
```

### Ver logs de PostgreSQL
```bash
# En macOS con Homebrew:
tail -f /usr/local/var/log/postgres.log

# O usar el servicio:
brew services log postgresql@15
```

---

## 11. Backup y Restore

```bash
# Hacer backup de la base de datos
pg_dump -h localhost -U postgres sales-ayg > backup.sql

# Restaurar desde backup
psql -h localhost -U postgres sales-ayg < backup.sql

# Backup solo de estructura
pg_dump -h localhost -U postgres -s sales-ayg > schema.sql
```

---

## 12. Próximos pasos

1. ✅ Asegurate de que PostgreSQL esté corriendo
2. ✅ Ejecuta el script de setup: `./scripts/setup-postgres.sh`
3. ✅ Verifica el archivo `.env` con las credenciales correctas
4. ✅ Inicia el backend: `npm run start:dev`
5. ✅ Verifica que las tablas se crearon: `psql -h localhost -U postgres -d sales-ayg -c "\dt"`

---

**Soporte:** Si tienes problemas, revisa:
- Logs del backend: `npm run start:dev`
- Conexión a PostgreSQL: `psql -h localhost -U postgres -d sales-ayg`
- Variables de entorno en `.env`
