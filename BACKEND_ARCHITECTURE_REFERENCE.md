# 🏗️ Backend Architecture Reference & Navigation

**Tu guía completa para entender y usar la arquitectura backend. Comienza aquí.**

---

## 📖 DOCUMENTACIÓN DISPONIBLE

| Documento | Propósito | Tiempo Lectura | Cuándo Usarlo |
|-----------|-----------|----------------|---------------|
| **[BACKEND_DEVELOPMENT_GUIDE.md](./BACKEND_DEVELOPMENT_GUIDE.md)** | Explicación exhaustiva de la arquitectura completa | 20-30 min | Primera vez que trabajas con el proyecto |
| **[BACKEND_QUICK_START_TEMPLATE.md](./BACKEND_QUICK_START_TEMPLATE.md)** | Template copy-paste para crear un módulo en 10 min | 10 min | Necesitas crear un módulo nuevo rápidamente |
| **[BACKEND_MODULE_VALIDATION_CHECKLIST.md](./BACKEND_MODULE_VALIDATION_CHECKLIST.md)** | Checklist completo de validación | 5-10 min | Antes de hacer merge a main |
| **[/doc/ENTITIES.md](/doc/ENTITIES.md)** | Catálogo de todas las entidades BD | 5 min | Entender qué datos existen |
| **[/doc/BACKEND_SERVICES.md](/doc/BACKEND_SERVICES.md)** | Catálogo de todos los servicios/endpoints | 5 min | Entender qué endpoints disponibles |

---

## 🎯 COMENZAR SEGÚN TU NIVEL

### 👨‍💼 Soy nuevo en el proyecto
1. Lee: [BACKEND_DEVELOPMENT_GUIDE.md](./BACKEND_DEVELOPMENT_GUIDE.md) - Secciones 1-2
2. Observa: Structure del módulo `transaction/` como referencia
3. Luego: Continúa con sección 3-4 de la guía

### 🚀 Necesito crear un módulo AHORA
1. Usa: [BACKEND_QUICK_START_TEMPLATE.md](./BACKEND_QUICK_START_TEMPLATE.md)
2. Copy-paste y adapta los 10 pasos
3. Valida con: [BACKEND_MODULE_VALIDATION_CHECKLIST.md](./BACKEND_MODULE_VALIDATION_CHECKLIST.md)

### 🔍 Solo necesito recordar la estructura
1. Ver: [Architecture Diagram](#-architecture-diagram---complete-flow) abajo
2. Referencia rápida: [Layer Responsibilities](#-layer-responsibilities) 
3. Si necesitas más: [BACKEND_DEVELOPMENT_GUIDE.md - Folder Structure](./BACKEND_DEVELOPMENT_GUIDE.md#-folder-structure)

### ✅ Voy a hacer merge a main
1. Revisa: [BACKEND_MODULE_VALIDATION_CHECKLIST.md](./BACKEND_MODULE_VALIDATION_CHECKLIST.md)
2. Verifica todos los ✅ items
3. Luego: Abre PR con confianza

---

## 🏛️ ARCHITECTURE DIAGRAM - COMPLETE FLOW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           HTTP REQUEST → ENDPOINT                           │
│                                                                              │
│                              POST /features                                 │
│                                  ↓                                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                           LAYER 1: PRESENTATION                             │
│                      (Presentation → Feature Layer)                          │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ FeatureController                                                  │    │
│  │                                                                    │    │
│  │ @Post()                                                           │    │
│  │ create(@Body() dto: CreateFeatureDto)                             │    │
│  │   ↓ validates DTO                                                 │    │
│  │   ↓ injects CreateFeatureService                                  │    │
│  │   ↓ calls: featureService.execute(dto)                            │    │
│  │   ↓ gets result: Feature                                          │    │
│  │   ↓ returns: { success, data, timestamp }                         │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                  ↓                                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                           LAYER 2: APPLICATION                              │
│                         (Business Logic - Use Cases)                         │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ CreateFeatureService                                               │    │
│  │                                                                    │    │
│  │ async execute(dto: CreateFeatureDto)                               │    │
│  │   ↓ log [execute] Creating feature...                              │    │
│  │   ↓ const feature = new Feature()                                  │    │
│  │   ↓ feature.name = dto.name                                        │    │
│  │   ↓ feature.amount = dto.amount                                    │    │
│  │   ↓ [CALL REPOSITORY]                                              │    │
│  │   ↓ injects FeatureRepository                                      │    │
│  │   ↓ calls: featureRepo.save(feature)                               │    │
│  │   ↓ gets result: Feature (with id)                                 │    │
│  │   ↓ [EMIT EVENT]                                                   │    │
│  │   ↓ eventEmitter.emit('feature.created', { id, ... })              │    │
│  │   ↓ log [execute] Feature created (id: xxx)                         │    │
│  │   ↓ return savedFeature                                             │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                  ↓                                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                        LAYER 3: INFRASTRUCTURE                              │
│                        (Data Persistence - Repository)                       │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ FeatureRepository implements IFeatureRepository                    │    │
│  │                                                                    │    │
│  │ async save(feature: Feature): Promise<Feature>                     │    │
│  │   ↓ this.repo.save(feature)  [TypeORM]                             │    │
│  │   ↓ converts Feature → ORM Entity                                   │    │
│  │   ↓ executes INSERT query                                           │    │
│  │   ↓ database receives                                               │    │
│  │   ↓ returns Feature with generated ID                               │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                  ↓                                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                            LAYER 4: DOMAIN                                  │
│                        (Data Model & Business Rules)                         │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ Feature (Entity)                                                   │    │
│  │                                                                    │    │
│  │ @Entity('features')                                                │    │
│  │ export class Feature {                                             │    │
│  │   @PrimaryGeneratedColumn('uuid')                                  │    │
│  │   id!: string;                                                     │    │
│  │                                                                    │    │
│  │   @Column()                                                        │    │
│  │   name!: string;                                                   │    │
│  │                                                                    │    │
│  │   @Column({ type: 'integer' })                                     │    │
│  │   amount!: number;                                                 │    │
│  │                                                                    │    │
│  │   @CreateDateColumn()                                              │    │
│  │   createdAt!: Date;                                                │    │
│  │ }                                                                  │    │
│  │                                                                    │    │
│  │ export interface IFeatureRepository {                              │    │
│  │   findById(id: string): Promise<Feature>;                          │    │
│  │   save(feature: Feature): Promise<Feature>;                        │    │
│  │ }                                                                  │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                  ↓                                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                          DATABASE (PostgreSQL)                              │
│                                                                              │
│  CREATE TABLE features (                                                     │
│    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),                          │
│    name VARCHAR(255),                                                       │
│    amount INTEGER,                                                          │
│    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                           │
│    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP                            │
│  );                                                                          │
│                                                                              │
│  Row inserted: { id: 'uuid-1', name: 'Feature 1', amount: 100, ... }        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

                        ↓ Response sent back ↑

client receives: { 
  success: true, 
  data: Feature { id, name, amount, createdAt }, 
  timestamp: "2026-04-08T..." 
}
```

---

## ⬆️ DEPENDENCY FLOW (ALLOWED)

```
┌─────────────────────────────────────────────────────────────┐
│ User/Client/Frontend                                        │
├─────────────────────────────────────────────────────────────┤
                        ↓ HTTP Request
                   POST /features
                        ↓
┌─────────────────────────────────────────────────────────────┐│
│ Layer 1: PRESENTATION (Inbound)                             ││
│ FeatureController → (receives request)                      ││
├─────────────────────────────────────────────────────────────┤│
                        ↓ controlled call
    Injects & calls FeatureService.execute(dto)
                        ↓
┌─────────────────────────────────────────────────────────────┐││
│ Layer 2: APPLICATION (Business Logic)                       │││
│ CreateFeatureService → (business logic)                     │││
├─────────────────────────────────────────────────────────────┤││
                        ↓ calls
         Injects FeatureRepository.save(entity)
                        ↓
┌─────────────────────────────────────────────────────────────┐│││
│ Layer 3: INFRASTRUCTURE (Data Access)                       ││││
│ FeatureRepository → (TypeORM query)                         │││
├─────────────────────────────────────────────────────────────┤│││
                        ↓ implements interface
         IFeatureRepository (from Domain)
                        ↓
┌─────────────────────────────────────────────────────────────┐││││
│ Layer 4: DOMAIN (Pure Entity & Business Rules)              │││││
│ Feature Entity & IFeatureRepository interface               ││││
├─────────────────────────────────────────────────────────────┤││││
                        ↓ mapped to
                  SQL Query → Database
                        ↓
┌─────────────────────────────────────────────────────────────┐┴┴┴┴┴
│ PostgreSQL Database - Physical Storage                       │
│ INSERT INTO features (name, amount) VALUES (...)             │
└─────────────────────────────────────────────────────────────┘
```

### ✅ ALLOWED Dependencies

```
✅ Presentation CAN depend on:
  - Application (Services)
  - All shared utilities (@shared/*)
  
✅ Application CAN depend on:
  - Infrastructure (Repositories)
  - Domain (Entities)
  - @shared/*
  
✅ Infrastructure CAN depend on:
  - Domain (Entities & Interfaces)
  - TypeORM
  - External services
  - @shared/*
  
✅ Domain CAN depend on:
  - class-validator
  - Decorators
  - NOTHING from other layers
```

### ❌ PROHIBITED Dependencies

```
❌ NEVER:
  - Presentation → Infrastructure (direct DB access)
  - Presentation → Domain (entities in controllers)
  
❌ NEVER:
  - Application → Presentation (controllers in services)
  - Application → Infrastructure (direct queries)
  
❌ NEVER:
  - Domain → Presentation (exports with @Body, etc)
  - Domain → Application (service imports)
  - Domain → Infrastructure (repository implementations)
```

---

## 📋 LAYER RESPONSIBILITIES

### 🎯 DOMAIN LAYER

**Location:** `src/modules/<feature>/domain/`

**What it does:**
- Defines the entity structure (`@Entity`, `@Column`, etc)
- Declares repository interface (`IFeatureRepository`)
- Contains pure business logic (if any)

**What it knows:**
- ✅ Entity fields and types
- ✅ Business rules (validation logic)
- ✅ Other domain entities (for relationships)

**What it doesn't know:**
- ❌ Controllers
- ❌ HTTP
- ❌ Databases
- ❌ Other layers' implementation

**Example:**
```typescript
@Entity('features')
export class Feature {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  
  // Business method
  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }
}

export interface IFeatureRepository {
  findById(id: string): Promise<Feature>;
}
```

---

### 📈 APPLICATION LAYER

**Location:** `src/modules/<feature>/application/`

**What it does:**
- Implements use cases (one per service file)
- Orchestrates domain logic with repositories
- Emits events for side-effects
- Handles transactions

**What it knows:**
- ✅ Repository interface
- ✅ Domain entity
- ✅ DTOs (input/output)
- ✅ What services exist

**What it doesn't know:**
- ❌ HTTP details
- ❌ Controllers
- ❌ Database queries

**Example:**
```typescript
@Injectable()
export class CreateFeatureService {
  async execute(dto: CreateFeatureDto) {
    const feature = new Feature();
    feature.name = dto.name;
    
    const saved = await this.featureRepo.save(feature);
    this.eventEmitter.emit('feature.created', { id: saved.id });
    
    return saved;
  }
}
```

### ⚙️ KEY PATTERN: One File = One Use Case

```
❌ WRONG: 1 mega-service
- CreateFeatureService (ALL methods)
  - create()
  - update()
  - delete()
  - getAll()
  - getById()

✅ CORRECT: 1 service per use case
- create.service.ts (CreateFeatureService)
- update.service.ts (UpdateFeatureService)
- delete.service.ts (DeleteFeatureService)
- get-by-id.service.ts (GetByIdService)
- get-all.service.ts (GetAllService)
```

---

### 🗄️ INFRASTRUCTURE LAYER

**Location:** `src/modules/<feature>/infrastructure/`

**What it does:**
- Implements the Repository interface
- Executes database queries (TypeORM)
- Handles data transformation to/from DB

**What it knows:**
- ✅ Entity
- ✅ Repository interface (from domain)
- ✅ TypeORM QueryBuilder
- ✅ Database schema

**What it doesn't know:**
- ❌ Business logic
- ❌ HTTP endpoints
- ❌ Services

**Example:**
```typescript
@Injectable()
export class FeatureRepository implements IFeatureRepository {
  async findById(id: string): Promise<Feature> {
    return this.repo.findOneBy({ id });
  }
  
  async save(feature: Feature): Promise<Feature> {
    return this.repo.save(feature);
  }
}
```

---

### 🌐 PRESENTATION LAYER

**Location:** `src/modules/<feature>/presentation/`

**What it does:**
- Exposes HTTP endpoints
- Validates DTOs
- Orchestrates services for responding
- Handles auth/authorization

**What it knows:**
- ✅ Services
- ✅ DTOs
- ✅ HTTP verbs (@Post, @Get, etc)

**What it doesn't know:**
- ❌ Database
- ❌ Repository implementation
- ❌ Business logic details

**Example:**
```typescript
@Controller('features')
export class FeatureController {
  @Post()
  async create(@Body() dto: CreateFeatureDto) {
    const result = await this.service.execute(dto);
    return { success: true, data: result };
  }
}
```

---

## 📂 FOLDER STRUCTURE REFERENCE

```
backend/
├── src/
│   ├── main.ts                          ← App entry point
│   ├── app.module.ts                    ← Root NestJS module
│   │
│   ├── modules/                         ← All business modules
│   │   ├── transaction/                 ← Example module
│   │   │   ├── domain/
│   │   │   │   ├── transaction.entity.ts
│   │   │   │   └── payment.entity.ts
│   │   │   ├── application/
│   │   │   │   ├── dto/
│   │   │   │   │   ├── create-transaction.dto.ts
│   │   │   │   │   └── transaction-response.dto.ts
│   │   │   │   ├── create-transaction.service.ts
│   │   │   │   ├── update-transaction.service.ts
│   │   │   │   └── payment.listener.ts
│   │   │   ├── infrastructure/
│   │   │   │   ├── transaction.repository.ts
│   │   │   │   └── payment.listener.ts
│   │   │   ├── presentation/
│   │   │   │   └── transaction.controller.ts
│   │   │   └── transaction.module.ts
│   │   │
│   │   ├── feature-2/
│   │   │   ├── domain/
│   │   │   ├── application/
│   │   │   ├── infrastructure/
│   │   │   ├── presentation/
│   │   │   └── feature-2.module.ts
│   │   │
│   │   └── feature-N/
│   │
│   ├── shared/                          ← Shared resources
│   │   ├── domain/                      ← Shared interfaces
│   │   │   └── base.entity.ts
│   │   ├── enums/                       ← Global enums
│   │   │   └── payment-method.enum.ts
│   │   ├── guards/                      ← Auth guards
│   │   │   └── jwt-auth.guard.ts
│   │   ├── decorators/                  ← Custom decorators
│   │   ├── utils/                       ← Helper functions
│   │   │   └── date-time.util.ts
│   │   ├── interceptors/                ← Response interceptors
│   │   ├── pipes/                       ← Custom pipes
│   │   ├── exceptions/                  ← Custom exceptions
│   │   └── filters/                     ← Global exception filter
│   │
│   └── config/                          ← Configuration
│       └── database.config.ts
│
├── migrations/                          ← TypeORM migrations
│   └── 1712595200000-CreateFeatures.ts
│
├── test/                                ← Tests
│   ├── unit/                            ← Unit tests
│   │   └── modules/
│   │       └── transaction/
│   │           └── create-transaction.service.spec.ts
│   ├── integration/                     ← Integration tests
│   │   └── modules/
│   │       └── transaction/
│   │           └── transaction.controller.e2e.spec.ts
│   └── fixtures/                        ← Test data
│
├── .env                                 ← Environment variables
├── docker-compose.yml                   ← Local database
├── package.json
└── README.md
```

---

## 🔄 EVENT FLOW PATTERN

When creating a feature, events enable side-effects without coupling:

```
CreateFeatureService
  ↓
await featureRepo.save(feature)
  ↓
this.eventEmitter.emit('feature.created', { id, ... })
  ↓
Other listeners subscribe:
  - accounting.listener.ts → 'feature.created' → create accounting entry
  - notification.listener.ts → 'feature.created' → send notification
  - audit.listener.ts → 'feature.created' → log audit trail

Benefits:
✅ No circular dependencies
✅ Loose coupling
✅ Easy to add new listeners
✅ Easy to test (mock eventEmitter)
```

---

## 🧪 TESTING PATTERN

```
Unit Test (Fast, Mocked)
├── Mock Repository
├── Mock EventEmitter
├── Test business logic in isolation
└── Coverage: 80%+

Integration Test (Slow, Real DB)
├── Full AppModule
├── Real database (test container)
├── Test endpoint to database
└── Coverage: Critical paths
```

---

## 🔗 COMMON IMPORTS

### ✅ Correct Imports Pattern

```typescript
// From same module
import { Feature } from '../domain/feature.entity';
import { IFeatureRepository } from '../domain/feature.entity';

// From application (service)
import { CreateFeatureService } from '../application/create-feature.service';

// From shared
import { jwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { PaymentMethod } from '@shared/enums/payment-method.enum';

// From NestJS
import { Injectable, Controller, Post } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';

// From external
import { Repository } from 'typeorm';
import { IsString, IsNumber } from 'class-validator';
```

### ❌ Bad Imports

```typescript
// ❌ relative paths (use path aliases)
import { Feature } from '../../../domain/feature.entity';

// ❌ crossing layer boundaries (domain importing service)
import { CreateFeatureService } from '../../../service.ts';

// ❌ circular imports
// feature-a → service-b → feature-a (FORBIDDEN)

// ❌ importing implementation (import repository directly in controller)
import { FeatureRepository } from '../infrastructure/feature.repo';
```

---

## 📞 QUICK REFERENCE: WHAT GOES WHERE?

| Question | Answer | File |
|----------|--------|------|
| Where do I define the data model? | Domain/Entity | `domain/feature.entity.ts` |
| Where do I validate DTO input? | Application/DTO | `application/dto/create-feature.dto.ts` |
| Where do I implement the use case? | Application/Service | `application/create-feature.service.ts` |
| Where do I write database queries? | Infrastructure/Repo | `infrastructure/feature.repository.ts` |
| Where do I expose HTTP endpoints? | Presentation/Controller | `presentation/feature.controller.ts` |
| Where do I emit events? | Application/Service | `create-feature.service.ts` (in execute method) |
| Where do I listen to events? | Application/Listener | `application/feature.listener.ts` |
| Where do I put helper functions? | Shared/Utils | `shared/utils/feature-helpers.ts` |
| Where do I put global enums? | Shared/Enums | `shared/enums/feature-status.enum.ts` |
| Where do I put auth guards? | Shared/Guards | `shared/guards/jwt-auth.guard.ts` |

---

## 🎓 LEARNING PATH

### Day 1: Understanding the Architecture
- [ ] Read: [BACKEND_DEVELOPMENT_GUIDE.md - Architecture Overview](./BACKEND_DEVELOPMENT_GUIDE.md#-architecture-general)
- [ ] Read: This document - [Architecture Diagram](#-architecture-diagram---complete-flow)
- [ ] Understand: [Dependency Flow](#-dependency-flow-allowed)

### Day 2: Reading Existing Code
- [ ] Examine: `src/modules/transaction/` (reference module)
- [ ] Trace: HTTP request from Controller → Service → Repository → Database
- [ ] Understand: Event emission in listener

### Day 3: Create Your First Module
- [ ] Use: [BACKEND_QUICK_START_TEMPLATE.md](./BACKEND_QUICK_START_TEMPLATE.md)
- [ ] Follow: 10-step guide
- [ ] Result: Working module with tests

### Day 4: Validation & Best Practices
- [ ] Review: [BACKEND_MODULE_VALIDATION_CHECKLIST.md](./BACKEND_MODULE_VALIDATION_CHECKLIST.md)
- [ ] Verify all ✅ checkpoints
- [ ] Submit PR with confidence

---

## 🆘 TROUBLESHOOTING

### Issue: "Service is not defined as provider"
**Problem:** Service not registered in module.ts
**Solution:** Add to `providers: [ YourService ]` in module

### Issue: "Cannot find repository"
**Problem:** Entity not in `forFeature([Entity])`
**Solution:** Add `TypeOrmModule.forFeature([YourEntity])` in module imports

### Issue: Circular dependency error
**Problem:** Module A imports B, B imports A
**Solution:** Extract to shared module or use dependency injection

### Issue: Type 'any' in service
**Problem:** Function return type is `any`
**Solution:** Explicitly type: `async execute(): Promise<YourEntity>`

### Issue: Service too large (1000+ lines)
**Problem:** Multiple use cases in 1 file
**Solution:** Split into separate service files (1 per use case)

---

## 📚 EXTERNAL REFERENCES

- **NestJS Docs:** https://docs.nestjs.com/
- **TypeORM Docs:** https://typeorm.io/
- **DDD (Domain-Driven Design):** https://martinfowler.com/bliki/DomainDrivenDesign.html
- **Clean Architecture:** https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html

---

## 🎯 SUMMARY

The backend architecture consists of **4 layers** where:

1. **Controllers** (Presentation) receive HTTP requests
2. **Services** (Application) implement business logic
3. **Repositories** (Infrastructure) persist data
4. **Entities** (Domain) define the data model

**Golden Rule:** Each layer only knows what's below it, never above.

**Result:** Maintainable, testable, scalable application.

---

**Última actualización:** 8 de abril de 2026  
**Version:** 1.0