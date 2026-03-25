# CHANGELOG - Backend Migration Updates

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
