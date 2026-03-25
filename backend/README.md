# Sales-AYG Backend - NestJS API

Enterprise sales management backend built with **NestJS**, **TypeORM**, and **PostgreSQL**.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- npm or yarn

### Setup

```bash
# 1. Clone and install
npm install

# 2. Setup PostgreSQL database
./scripts/setup-postgres.sh

# 3. Configure environment
cp .env.example .env

# 4. Start development server
npm run start:dev
```

Server runs on `http://localhost:3020` with hot-reload enabled.

---

## 📋 Overview

### Architecture: Feature-Based DDD (Domain-Driven Design)

```
modules/
  ├── accounting/      (Double-entry bookkeeping)
  ├── media/           (File storage: CloudFlare R2 + local)
  ├── notification/    (Multi-channel notifications + WebSocket)
  ├── user/            (User management)
  ├── company/         (Company profiles)
  ├── seller/          (Seller management)
  ├── payments/        (Payment processing)
  └── [7+ more modules...]

Each module follows 4-layer DDD:
  domain/          → Business entities & rules
  infrastructure/  → Database & external services
  application/     → Use cases & business logic
  presentation/    → HTTP controllers
```

### Key Features

✅ **Event-Driven Architecture** — EventEmitter for async operations
✅ **Real-Time WebSocket** — Socket.io for live notifications
✅ **Multi-Module Support** — 13 feature modules
✅ **Complete Accounting** — Double-entry bookkeeping with journal entries
✅ **Media Management** — CloudFlare R2 with local fallback
✅ **Type-Safe DTOs** — class-validator validation
✅ **Soft Deletes** — Logical delete support across entities
✅ **JWT Authentication** — Secure endpoint protection

---

## 🗄️ Database

### PostgreSQL Configuration

**Advantages over MySQL:**
- ✅ JSONB with indexing support
- ✅ Native JSON operators
- ✅ UUID-ossp extension
- ✅ Better full-text search
- ✅ PostGIS for geospatial data

### Environment Variables

```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=sales-ayg
```

### Initialize Database

```bash
# Automatic setup
./scripts/setup-postgres.sh

# Manual setup
psql -h localhost -U postgres -c 'CREATE DATABASE "sales-ayg";'
```

---

## 🛠️ Development

### Scripts

```bash
npm run start:dev        # Development with hot-reload
npm run build           # Compile TypeScript
npm run start           # Production start
npm run lint            # Run ESLint
npm run test            # Run tests
npm run test:watch      # Tests with watch mode
npm run test:e2e        # E2E tests
```

### Project Structure

```
src/
├── main.ts              # Application entry point
├── app.module.ts        # Root module (all imports)
├── modules/             # Feature modules (13+)
│   └── {feature}/
│       ├── domain/      # Entities
│       ├── infrastructure/  # Repositories & services
│       ├── application/ # DTOs & services
│       ├── presentation/    # Controllers
│       └── {feature}.module.ts
├── shared/
│   ├── domain/          # Interfaces & base classes
│   ├── enums/           # Global enums
│   ├── guards/          # Auth guards
│   ├── decorators/      # Custom decorators
│   ├── pipes/           # Validation pipes
│   ├── services/        # WebSocket broadcaster, etc.
│   └── events/          # Event classes
```

---

## 📡 API Endpoints

### Core Routes

- **Authentication:** `POST /auth/login`, `POST /auth/register`
- **Notifications:** `GET /notifications`, `POST /notifications/:id/read`
- **Accounting:** `GET /accounting/accounts`, `POST /accounting/journal-entry`
- **Media:** `POST /media/upload`, `GET /media/:entityType/:entityId`
- **Users:** `GET /users`, `POST /users`
- **Companies:** `GET /companies`, `POST /companies`

All endpoints require JWT authentication (except `/auth/*`).

---

## 🔄 Real-Time Features

### WebSocket (Socket.io)

**Namespace:** `/notifications`

**Client Connection:**
```javascript
const socket = io('http://localhost:3020/notifications', {
  auth: { token: jwtToken }
});

socket.on('notification:new', (notification) => {
  console.log('New notification:', notification);
});

// Mark notification as read
socket.emit('notifications:mark-read', { notificationId: '...' });
```

**Events:**
- `notification:new` — New notification received
- `notification:unread-count` — Badge count updated
- `notifications:list-response` — List fetch response
- `notification:marked-read` — Read status updated

---

## 📦 Database Entities (15+)

**Core Entities:**
- `User`, `Person`, `Company`, `Seller`, `Customer`
- `Product`, `Category`, `Unit`, `Region`
- `Transaction`, `Ledger`, `DebtCommitment`
- `Payment`, `Account`, `JournalEntry`
- `Media`, `Notification`

All entities include:
- UUID primary keys
- Created/Updated timestamps
- Soft delete support (`deletedAt`)
- Foreign key relations

---

## 🔐 Security

### Authentication
- **JWT Bearer Tokens** — 24h expiration
- **@JwtAuthGuard** — Protects all endpoints
- **SecureHeaders** — CORS, CSP, etc.

### Data Protection
- **Soft Deletes** — No hard deletes in production
- **Input Validation** — class-validator on all DTOs
- **Type Safety** — Full TypeScript strict mode
- **SQL Injection Prevention** — Parameterized queries

---

## 📚 Documentation

- **PostgreSQL Setup:** [POSTGRESQL_SETUP_GUIDE.md](../doc/POSTGRESQL_SETUP_GUIDE.md)
- **Environment Variables:** [ENV_CONFIGURATION_GUIDE.md](../doc/ENV_CONFIGURATION_GUIDE.md)
- **Backend Services:** [BACKEND_SERVICES.md](../doc/BACKEND_SERVICES.md)
- **Entities Schema:** [ENTITIES.md](../doc/ENTITIES.md)
- **Migration Summary:** [BACKEND_MIGRATION_SUMMARY.md](../doc/BACKEND_MIGRATION_SUMMARY.md)

---

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage report
npm run test:cov
```

---

## 🚀 Deployment

### Prerequisites
- PostgreSQL database (managed AWS RDS, Google Cloud SQL, etc.)
- Node.js 18+ runtime

### Environment Setup
```bash
NODE_ENV=production
PORT=3020
DATABASE_HOST={production-host}
DATABASE_PORT=5432
DATABASE_USER={prod-user}
DATABASE_PASSWORD={prod-password}
DATABASE_NAME=sales-ayg
JWT_SECRET={strong-random-secret}
```

### Build & Start
```bash
npm run build
npm run start
```

---

## 🐛 Troubleshooting

### Database Connection Failed
```bash
# Check PostgreSQL is running
psql -h localhost -U postgres -d sales-ayg

# Run setup script
./scripts/setup-postgres.sh
```

### TypeOrmModule Error
- Verify all `.env` variables are set
- Check PostgreSQL service is running
- Review logs: `npm run start:dev 2>&1 | tail -50`

### JWT Authentication Failed
- Verify JWT_SECRET in `.env`
- Check Bearer token format: `Authorization: Bearer {token}`

---

## 📖 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Socket.io Documentation](https://socket.io/docs/)

---

## 📄 License

Private — Sales AYG 2026

