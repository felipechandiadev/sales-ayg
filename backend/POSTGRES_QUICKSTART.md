# Sales-AYG Backend - PostgreSQL Setup

## ⚡ Quick Start

### 1. Asegurate que PostgreSQL esté corriendo

```bash
# macOS con Homebrew
brew services start postgresql@15
psql --version
```

### 2. Configurar base de datos

```bash
# Ejecutar script de setup (automático)
cd backend
./scripts/setup-postgres.sh
```

O manual:
```bash
psql -h localhost -U postgres -c 'CREATE DATABASE "sales-ayg";'
```

### 3. Copiar variables de entorno

```bash
cp .env.example .env
```

**Variables críticas en `.env`:**
```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=sales-ayg
```

### 4. Instalar dependencies

```bash
npm install
```

### 5. Iniciar backend

```bash
npm run start:dev
```

✅ Las tablas se sincronizarán automáticamente con TypeORM

---

## 📁 Database Setup Files

- **Script AutoSetup:** `./scripts/setup-postgres.sh`
- **Guía Completa:** `../doc/POSTGRESQL_SETUP_GUIDE.md`
- **Env Config:** `.env` (y `.env.example`)

---

## 🔍 Verificar Setup

```bash
# Ver tablas creadas
psql -h localhost -U postgres -d sales-ayg -c "\dt"

# Ver logs del backend durante init
npm run start:dev  # Busca "TypeOrmModule initialized" o errores
```

---

## 📊 PostgreSQL Ventajas

- ✅ JSONB para notificaciones y metadata
- ✅ Arrays nativos para datos complejos
- ✅ UUID-ossp para IDs globales
- ✅ Mejor performance que MySQL
- ✅ ACID transactions completas
- ✅ PostGIS para datos geoespaciales (si necesitas)

---

## ⚠️ Troubleshooting

❌ **"could not connect to server"**
```bash
brew services start postgresql@15
```

❌ **"database does not exist"**
```bash
createdb -h localhost -U postgres sales-ayg
```

❌ **"TypeOrmModule initialization failed"**
- Verifica `.env`: DATABASE_* variables
- Verifica PostgreSQL está corriendo
- Revisa terminal para ver el error completo

---

## 📖 Documentación

- Instalación completa: `../doc/POSTGRESQL_SETUP_GUIDE.md`
- Variables de entorno: `../doc/ENV_CONFIGURATION_GUIDE.md`
- Migración completada: `../doc/BACKEND_MIGRATION_SUMMARY.md`

---

**¿Necesitas ayuda?** Revisa los logs: `npm run start:dev`
