# PostgreSQL Migration Checklist ✅

## Pre-requisites
- [ ] PostgreSQL 13+ installed
- [ ] PostgreSQL service running: `brew services list | grep postgres`
- [ ] Node.js 18+ installed

## Setup Verification

### 1. PostgreSQL Installation
```bash
# Check version
psql --version

# Output should be: psql (PostgreSQL) 13.x or higher
```

### 2. PostgreSQL Service
```bash
# Check if running
brew services list | grep postgresql

# Output: "postgresql@15 started" ✅

# If not running:
brew services start postgresql@15
```

### 3. Database Created
```bash
# Run automatic setup
cd backend
./scripts/setup-postgres.sh

# Or verify manually
psql -h localhost -U postgres -l | grep sales-ayg
```

### 4. Configuration Files

- [ ] `backend/.env` exists and has PostgreSQL variables
- [ ] `DATABASE_HOST=localhost`
- [ ] `DATABASE_PORT=5432`
- [ ] `DATABASE_USER=postgres`
- [ ] `DATABASE_PASSWORD=postgres`
- [ ] `DATABASE_NAME=sales-ayg`

### 5. Dependencies

```bash
# Check pg driver installed
cd backend
npm list pg

# Output should show: pg@8.x.x ✅
```

### 6. Backend Code

- [ ] `backend/src/app.module.ts` has `type: 'postgres'`
- [ ] Entity imports include new entities: Account, JournalEntry, Media, Notification
- [ ] EventEmitterModule.forRoot() is imported
- [ ] All module imports included

## Running the Backend

### Start Server
```bash
cd backend
npm run start:dev
```

### Expected Console Output
```
[Nest] XX:XX:XX PM     - 03/25/2026, 10:30:00 AM LOG [NestFactory] Starting Nest application...
[Nest] XX:XX:XX PM     - 03/25/2026, 10:30:00 AM LOG [InstanceLoader] TypeOrmModule dependencies initialized
[Nest] XX:XX:XX PM     - 03/25/2026, 10:30:01 AM LOG [InstanceLoader] AppModule dependencies initialized
[Nest] XX:XX:XX PM     - 03/25/2026, 10:30:01 AM LOG [NestApplication] Nest application successfully started
Listening on port 3020
```

### Errors to Watch For

❌ **"Cannot connect to server"**
- Solution: `brew services start postgresql@15`

❌ **"database 'sales-ayg' does not exist"**
- Solution: `./scripts/setup-postgres.sh`

❌ **"role 'postgres' does not exist"**
- Solution: Use correct PostgreSQL user or create: `psql -h localhost`

## Verification Steps

### 1. Database Tables Created

```bash
psql -h localhost -U postgres -d sales-ayg -c "\dt"
```

Expected tables (auto-created by TypeORM):
- `users`
- `persons`
- `companies`
- `products`
- `transactions`
- `accounts` ✅ (new)
- `journal_entries` ✅ (new)
- `media` ✅ (new)
- `notifications` ✅ (new)
- And more...

### 2. Backend API Health

```bash
# Test backend is running
curl http://localhost:3020/health 2>/dev/null || echo "Not ready"

# More thorough test (if endpoint exists)
curl -H "Authorization: Bearer {token}" http://localhost:3020/api/endpoint
```

### 3. Database Connection Logs

```bash
# Tail logs from running backend (Ctrl+C to stop)
npm run start:dev 2>&1 | grep -i "postgres\|database\|typeorm"

# Should see connection successful messages
```

## File Overview

### Modified Files
- ✅ `backend/.env` — PostgreSQL credentials
- ✅ `backend/.env.example` — Template updated
- ✅ `backend/src/app.module.ts` — TypeORM config updated
- ✅ `backend/README.md` — Complete documentation
- ✅ `backend/package.json` — pg driver added

### New Files
- ✅ `backend/POSTGRES_QUICKSTART.md` — Quick reference
- ✅ `backend/scripts/setup-postgres.sh` — Automated setup
- ✅ `doc/POSTGRESQL_SETUP_GUIDE.md` — Complete guide
- ✅ `doc/ENV_CONFIGURATION_GUIDE.md` — Updated
- ✅ `CHANGELOG.md` — Migration notes

## Quick Test Commands

```bash
# 1. Verify PostgreSQL running
psql -c "SELECT version();"

# 2. List databases
psql -l

# 3. Connect to sales-ayg
psql -h localhost -U postgres -d sales-ayg

# 4. In psql prompt (\# means you're connected):
\dt              # List tables
\du              # List users
\l               # List databases
SELECT COUNT(*) FROM users;  # Test query
\q               # Quit psql
```

## Environment Variable Reference

| Variable | Value | Required |
|----------|-------|----------|
| DATABASE_HOST | localhost | ✅ |
| DATABASE_PORT | 5432 | ✅ |
| DATABASE_USER | postgres | ✅ |
| DATABASE_PASSWORD | postgres | ✅ |
| DATABASE_NAME | sales-ayg | ✅ |
| JWT_SECRET | {strong-secret} | ✅ |
| NODE_ENV | development | ✅ |
| PORT | 3020 | ✅ |
| STORAGE_STRATEGY | cloudflare|local | ✅ |

## Next Steps After Verification

1. ✅ Verify all items in this checklist
2. ✅ Start backend: `npm run start:dev`
3. ✅ Check database tables: `psql -h localhost -U postgres -d sales-ayg -c "\dt"`
4. ✅ Review `backend/README.md` for API documentation
5. ✅ Start web frontend: `cd web-admin && npm run dev`
6. ✅ Connect mobile app to backend

## Support Documents

- **Full Setup Guide:** `doc/POSTGRESQL_SETUP_GUIDE.md`
- **Environment Variables:** `doc/ENV_CONFIGURATION_GUIDE.md`
- **Backend Summary:** `doc/BACKEND_MIGRATION_SUMMARY.md`
- **Backend Services:** `doc/BACKEND_SERVICES.md`
- **Entities Schema:** `doc/ENTITIES.md`

## Success Criteria

✅ PostgreSQL is running
✅ Database `sales-ayg` exists
✅ Tables auto-created by TypeORM
✅ Backend starts without database errors
✅ Bearer token authentication works
✅ WebSocket gateway connects
✅ Notifications work end-to-end

---

**Status:** Ready for backend development! 🚀

If any item fails, see the troubleshooting section in `POSTGRESQL_SETUP_GUIDE.md`
