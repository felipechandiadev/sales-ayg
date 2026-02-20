# Copilot Instructions

This repository is a **MONOREPO** with multiple independent projects:

- **/backend** - NestJS REST API (Node.js/TypeScript)
- **/mobile-seller** - React Native app with Expo (Mobile client for sellers)
- **/web-admin** - Admin web interface (optional)

Each project has independent architecture rules. **Copilot must apply rules only to the appropriate project.**

---

## Backend NestJS (`/backend`)

### Scope

These rules apply **ONLY** to NestJS backend code:

- ✅ **Applies to:** `/backend/src/modules/` (business logic)
- ❌ **Does NOT apply to:** `/backend/test`, `/backend/config`, `/backend/scripts`, `/backend/prisma`, `/backend/migrations`, `/backend/dist`

### Architecture: Feature-Based DDD

1. **Organization:** By business domain (Feature), NOT by technical type
2. **Business modules location:** `/backend/src/modules/`

### Mandatory Module Structure

Each feature module must have:

```
modules/<feature>/
  domain/
    *.entity.ts          (Domain models + business logic)
  application/
    *.service.ts        (Use cases + business logic)
    dto/
      *.dto.ts          (Data transfer objects with validation)
  infrastructure/
    *.repository.ts     (Data persistence)
  presentation/
    *.controller.ts     (HTTP endpoints)
  <feature>.module.ts
```

### Shared Code

All shared code must go under `/backend/src/shared/`:

```
shared/
  domain/         (Interfaces, base classes)
  enums/          (Global enums: regions, comunas)
  guards/         (Auth guards)
  decorators/     (Custom decorators)
  utils/          (Helper functions)
  interceptors/   (Response/request interceptors)
  pipes/          (Validation pipes)
  exceptions/     (Custom exceptions)
```

### Layer Responsibilities

**Domain Layer:**
- Contains entities and business rules
- Pure business logic (no side effects)
- Cannot depend on: Controllers, Services, Repositories, external frameworks

**Application Layer:**
- Contains services with business logic orchestration
- Implements use cases
- Can only depend on: Domain
- Cannot depend on: UI, Infrastructure, presentation

**Infrastructure Layer:**
- Handles: API calls, database access, external services
- Implements repository interfaces defined in domain
- Can depend on: Domain only

**Presentation Layer:**
- Contains controllers
- Only handles: HTTP requests, DTOs, routing
- Cannot contain business logic
- Can only depend on: Application

### Dependency Flow

```
Presentation → Application → Domain
Infrastructure → Domain
```

**NEVER:**
- Domain → Infrastructure
- Domain → Presentation
- Application → Presentation

### Additional Rules for NestJS

- DTOs must use class-validator for validation
- Controllers must NOT contain business logic
- Repositories must be defined as interfaces in domain
- Never create global folders: `/services`, `/controllers`, `/entities`, `/dto`
- Use path aliases: `@modules/*`, `@shared/*`

---

## Mobile Seller (`/mobile-seller`)

### Scope

These rules apply **ONLY** to React Native/Expo mobile app code:

- ✅ **Applies to:** `/mobile-seller/src/modules/` (business logic)
- ❌ **Does NOT apply to:** `/mobile-seller/assets`, `/mobile-seller/app`, `/mobile-seller/config`, `/mobile-seller/scripts`, `/mobile-seller/tests`, `/mobile-seller/dist`

### Architecture: Feature-Based Clean Architecture

1. **Organization:** By business domain (Feature), NOT by technical type
2. **Business modules location:** `/mobile-seller/src/modules/`

### Mandatory Module Structure

Each feature module must have:

```
modules/<feature>/
  domain/
    *.model.ts          (Business models, rules, validation)
    *.interface.ts      (Repository interfaces)
  application/
    *.usecase.ts        (Use cases, business logic)
  infrastructure/
    *.repository.ts     (API calls, AsyncStorage, SQLite, etc.)
  presentation/
    screens/
      *.screen.tsx      (Screen components)
    hooks/
      *.hook.ts         (Feature-specific hooks)
    components/
      *.tsx             (Feature-specific components)
    navigation.tsx      (Feature-specific navigation)
```

### Layer Responsibilities

**Domain Layer:**
- Business models and entities
- Business rules and validations
- Repository interfaces (NOT implementations)
- **Cannot depend on:** React Native, Expo, Hooks, Axios, AsyncStorage, Navigation, external APIs, infrastructure

**Application Layer:**
- Use cases orchestrating business logic
- Calls infrastructure through repository interfaces
- **Can depend on:** Domain
- **Cannot depend on:** React Native, UI, Navigation, Infrastructure

**Infrastructure Layer:**
- API calls using fetch/axios
- AsyncStorage local storage
- SQLite database
- Firebase/external services
- Implements domain repository interfaces
- **Can depend on:** Domain

**Presentation Layer (React Native):**
- Screens (full-screen components)
- Feature-specific hooks (using application use cases)
- Feature-specific UI components
- Navigation configuration
- **Can depend on:** Application
- **Cannot contain:** Business logic

### Dependency Flow

```
Screens → Hooks → Application Use Cases → Domain
Infrastructure → Domain
```

**NEVER:**
- Domain → Infrastructure
- Domain → Presentation/Screens
- Screens → directly call APIs or AsyncStorage
- Business logic in Screens or Hooks

### Rules for React Native Code

1. **Screens must NOT:**
   - Call APIs directly
   - Access AsyncStorage directly
   - Contain business logic
   - Import services from global folders

2. **Screens MUST:**
   - Call application use cases through hooks
   - Call feature-specific hooks only

3. **Never create global folders:**
   - `/screens`
   - `/components`
   - `/services`
   - `/hooks`
   - `/api`

4. **Use feature-first organization:**
   - Each feature is independent
   - Components belong to features
   - Navigation is feature-scoped

5. **Domain models should be:**
   - Plain TypeScript classes/interfaces
   - Immutable where possible
   - Free of React/Expo dependencies

---

## Global Rules (All Projects)

### Code Quality

- Use TypeScript with strict mode enabled
- All code must be typed (no `any` without justification)
- Use meaningful variable/function names
- Follow SOLID principles

### Imports

Use path aliases for clean, maintainable imports:

- Backend: `@modules/*`, `@shared/*`
- Mobile: `@modules/*`, `@utils/*`

### Documentation

- Document complex business logic
- Keep comments up-to-date with code changes
- Use clear commit messages

---

## Backend-Specific: Entity Documentation Rule

**CRITICAL:** Whenever an entity in `/backend/src/modules/*/domain/*.entity.ts` is modified, created, or deleted:

1. The file `/doc/ENTITIES.md` MUST be updated immediately
2. Follow this format for each entity:
   - **Entity Name** (Module: module-name)
   - **Table:** `table_name`
   - **Description:** Clear business description
   - **Enums:** All custom enums with values
   - **Fields Table:** Field | Type | Nullable | Unique | Description
   - **Relations:** All @ManyToOne, @OneToMany, @ManyToMany with FK details
   - **Indices:** Custom database indices
   - **Notes:** Implementation details, constraints, soft delete status

3. Keep documentation synchronized with code at all times
4. Update relationship diagrams if entity relationships change

---

## Backend-Specific: Service Documentation Rule

**CRITICAL:** Whenever a service, controller, or endpoint in `/backend/src/modules/*/` is modified, created, or deleted:

1. The file `/doc/BACKEND_SERVICES.md` MUST be updated immediately
2. Follow this format for each service:
   - **Service Name** and base route
   - **Purpose:** Clear description of service functionality
   - **Endpoints Table:** Method | Endpoint | Auth | Description
   - **Request/Response Examples:** Complete JSON examples with actual data
   - **Business Logic Explanation:** Flow descriptions for complex operations
   - **Error Codes:** Common errors with causes
   - **Notes:** Special considerations, validations, side effects

3. Update the Table of Contents when adding/removing services
4. Keep all examples in Spanish to match the system language
5. Include authentication requirements (JWT Bearer Token)
6. Document any atomic operations or transaction boundaries

---

## Summary

| Aspect | Backend | Mobile Seller |
|--------|---------|---------------|
| **Language** | TypeScript (NestJS) | TypeScript (React Native) |
| **Architecture** | Feature-Based DDD | Feature-Based Clean Arch |
| **Module Location** | `/backend/src/modules/` | `/mobile-seller/src/modules/` |
| **Layers** | Domain, Application, Infrastructure, Presentation | Domain, Application, Infrastructure, Presentation |
| **Business Logic** | Services in Application | Use Cases in Application |
| **HTTP/Storage** | Repositories in Infrastructure | Repositories in Infrastructure |
| **UI** | Controllers in Presentation | Screens in Presentation |
| **Dependency Flow** | Presentation → Application → Domain | Screens → Application → Domain |
