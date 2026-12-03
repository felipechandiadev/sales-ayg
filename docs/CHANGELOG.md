# CHANGELOG

## [Diciembre 2026] - Plan de mejoras (fases 0 a 4, 7 y 8)

### Integridad contable
- Folio de factura de venta único, respaldado por un índice parcial en la base (migración `UniqueSaleInvoiceFolio`).
- Todos los asientos se escriben dentro de la transacción de la operación; se eliminó el listener y los servicios paralelos. Migración `RemoveDuplicateSaleEntries` limpia los asientos duplicados de conversiones antiguas.
- Correcciones: signo al anular un cobro, saldo al anular una nota de venta, notas de crédito con tope acumulado y no sobre ventas anuladas.

### Rendimiento
- Libro mayor, estado de cuenta, ventas, notas de venta, pagos recibidos, notas de crédito y cuentas por cobrar paginados y ordenados en SQL, con totales de todas las páginas.
- La app del vendedor pide las ventas del mes completo en lugar de una página fija.

### Interfaz
- Menú de usuario en la barra del admin (cambiar contraseña, cerrar sesión).
- Recibo de cobro en PDF (`GET /transactions/:id/receipt`) y descarga desde la app del vendedor con el id real del cobro.

### Sesión
- Refresh token: access de 15 minutos y refresh de 7 días, rotativo y guardado con hash; reutilización revoca la familia; cambio de contraseña, cierre de sesión y baja revocan. Migración `RefreshTokens`. NextAuth de web-admin y web-seller renueva solo y cierra la sesión si no puede.

### Auditoría
- Tabla `audit_logs` de solo agregar (triggers), servicio `AuditService` y decorador `@Audit`. Registra accesos, dinero y usuarios con actor, registro afectado, contexto e IP; sin contraseñas ni tokens. `GET /audit` solo para administradores y pantalla Auditoría en web-admin. Migración `AuditLogs`.

### Cobros
- Un cobro ya no puede superar el compromiso (antes se aceptaba hasta 110 %). Las pantallas de web-admin y web-seller validan el mismo tope.

- Una nota de crédito rebaja los compromisos de pago abiertos de la venta (el vencimiento más lejano primero) y se rechaza si excede lo pendiente de cobro. Al anular la nota, los compromisos recuperan lo rebajado.

### Calidad
- Tests del flujo venta, cobro, anulación y nota de crédito, y de los listados paginados contra datos grabados.
- Lint: los límites de CI bajaron de backend 242 a 56, web-admin 205 a 95 y web-seller 72 a 39; los `any` reales quedan en 31, 37 y 13.
- Corrección: las directivas `use client` y `use server` volvieron a ser la primera línea en cinco archivos de web-admin.

### Pendiente
Ver `docs/TECH_DEBT.md`: refresh token, auditoría y las decisiones de negocio abiertas.

---

## [March 25, 2026] - PostgreSQL Migration

### Changed
- **Database:** Migrated from MySQL to PostgreSQL
  - **Reason:** PostgreSQL offers JSONB indexing, better JSON support, native UUID-ossp, and superior performance for complex queries
  - **Migration:** All database configuration updated
  
### Modified Files

#### Configuration
- `backend/.env` — Updated DATABASE_* variables to PostgreSQL defaults
- `backend/.env.example` — Updated template with PostgreSQL instructions
- `backend/src/app.module.ts` — Changed TypeORM `type: 'mysql'` to `type: 'postgres'`
  - Added environment variable loading
  - Added query logging in development

#### Documentation
- `doc/ENV_CONFIGURATION_GUIDE.md` — Updated database section with PostgreSQL
- `doc/POSTGRESQL_SETUP_GUIDE.md` — NEW: Complete PostgreSQL setup guide for macOS
- `backend/POSTGRES_QUICKSTART.md` — NEW: Quick reference guide
- `backend/README.md` — Complete rewrite with PostgreSQL focus

#### Scripts
- `backend/scripts/setup-postgres.sh` — NEW: Automated PostgreSQL setup script
  - Creates database automatically
  - Installs uuid-ossp extension
  - Validates PostgreSQL is running
  - Shows connection information

### Added Dependencies
- `pg` (PostgreSQL Node.js driver) — Added to package.json

### Environment Variables - Updated

**Before (MySQL):**
```env
DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=redbull90
DATABASE_NAME=sales-ayg
```

**After (PostgreSQL):**
```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=sales-ayg
```

### Setup Instructions

#### Quick Start
```bash
cd backend
./scripts/setup-postgres.sh
npm install pg
npm run start:dev
```

#### Manual Setup
```bash
# Create database
createdb -h localhost -U postgres sales-ayg

# Install PostgreSQL driver
npm install pg

# Update .env
cp .env.example .env

# Start server
npm run start:dev
```

### PostgreSQL Features Now Available
- ✅ JSONB columns for media metadata and notification data
- ✅ UUID-ossp extension for global unique identifiers
- ✅ Full-text search capabilities
- ✅ JSON operators and functions (`->`, `->>`, `@>`, etc.)
- ✅ Array types for future features
- ✅ Better transaction isolation levels
- ✅ PostGIS readiness for geospatial data

### Testing

All tests and functionality remain unchanged because TypeORM abstracts database differences.

**Verify setup:**
```bash
# Check if PostgreSQL is running
psql -h localhost -U postgres -d sales-ayg -c "\dt"

# Start backend
npm run start:dev

# Check logs for successful connection
# Look for: "TypeOrmModule initialized"
```

### Troubleshooting

**Error:** "could not connect to server"
- Solution: `brew services start postgresql@15`

**Error:** "database does not exist"  
- Solution: `./scripts/setup-postgres.sh` or create manually

**Error:** "role 'postgres' does not exist"
- Solution: Use your macOS system setup or `psql -h localhost -U {your_user}`

### Version Compatibility

- PostgreSQL 13+ (tested with latest)
- NestJS 9+ (unchanged)
- TypeORM 0.3+ (unchanged)
- Node.js 18+ (unchanged)

### Breaking Changes
⚠️ **None** — Database migration is transparent to all application modules using TypeORM

### Next Steps
1. ✅ Run PostgreSQL setup: `./scripts/setup-postgres.sh`
2. ✅ Update `.env` with PostgreSQL credentials
3. ✅ Install pg driver: `npm install pg`
4. ✅ Start backend: `npm run start:dev`
5. ✅ Verify tables created: `psql -h localhost -U postgres -d sales-ayg -c "\dt"`

---

## [Previous Releases]

### [March 25, 2026] - Complete Backend Migration (Phases 1-4)
- ✅ Phase 1: Enhanced 7 modules with repositories and DTOs
- ✅ Phase 2.1: Created Accounting module with double-entry bookkeeping
- ✅ Phase 2.2: Created Media module with CloudFlare R2 + local fallback
- ✅ Phase 2.3: Created Notification module with WebSocket support
- ✅ Phase 3: Integrated event-driven architecture with EventEmitter
- ✅ Phase 4: Implemented WebSocket gateway for real-time updates

See: `BACKEND_MIGRATION_SUMMARY.md` for full details
