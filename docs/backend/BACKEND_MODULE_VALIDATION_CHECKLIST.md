# ✅ Checklist de Validación de Módulos Backend

**Uso:** Cuando desarrolles un nuevo módulo, verifica que cumpla todos estos puntos antes de hacer merge a `main`.

---

## 1️⃣ ESTRUCTURA Y ARCHIVOS

- [ ] Carpeta `src/modules/<feature>/` creada
- [ ] 4 subcarpetas presentes:
  - [ ] `domain/` 
  - [ ] `application/`
  - [ ] `infrastructure/`
  - [ ] `presentation/`
- [ ] Archivo `<feature>.module.ts` en raíz del módulo
- [ ] Archivo `application/dto/` con DTOs (Create/Update/Response)
- [ ] Archivo `domain/<feature>.entity.ts` (Entity + Interface Repository)
- [ ] Archivo `infrastructure/<feature>.repository.ts` (Implementación Repository)
- [ ] Archivo `presentation/<feature>.controller.ts` (Endpoints HTTP)

---

## 2️⃣ ARQUITECTURA - DEPENDENCIAS

### Verificar Flujo Correcto

```
Presentation (Controller) 
    ↓
Application (Service/Use Case)
    ↓
Domain (Entity + Business Logic)
    ↓
Infrastructure (Repository)
```

- [ ] Controller importa SOLO Services (application layer)
- [ ] Service importa SOLO Repository (infrastructure layer) e injecciones
- [ ] Repository implementa interfaz del dominio
- [ ] Entity no importa controllers ni services
- [ ] No hay importaciones circulares

### Verificar Prohibiciones

- [ ] ❌ Domain NO importa Infrastructure
- [ ] ❌ Domain NO importa Controllers
- [ ] ❌ Application NO importa Presentation
- [ ] ❌ Infrastructure NO importa Application
- [ ] ❌ No hay referencias directas a otras features (usar inyección)

---

## 3️⃣ ENTITY (Domain Layer)

```typescript
// ✅ CORRECTO - Entity bien estructurada
@Entity('table_name')
@Index('idx_field', ['field'])
export class Feature {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: '...' })
  fieldName!: type;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Business method (optional)
  calculateTotal(): number { /* ... */ }
}

// Entity también exporta su interfaz de Repository
export interface IFeatureRepository {
  findById(id: string): Promise<Feature>;
  save(feature: Feature): Promise<Feature>;
}
```

Checkpoint:

- [ ] Entity tiene `@Entity` con nombre tabla
- [ ] Campos tienen decoradores `@Column`
- [ ] `id` es `@PrimaryGeneratedColumn('uuid')`
- [ ] Timestamps: `@CreateDateColumn` y `@UpdateDateColumn`
- [ ] Índices principales definidos: `@Index`
- [ ] No tiene lógica de HTTP/Controllers
- [ ] Interface IRepository exportada
- [ ] Todos los campos tienen tipos definidos (no `any`)
- [ ] Metadata opcional como `@Column({ type: 'json' })`

---

## 4️⃣ REPOSITORY (Infrastructure Layer)

```typescript
// ✅ CORRECTO - Repository implementa interfaz
@Injectable()
export class FeatureRepository implements IFeatureRepository {
  constructor(
    @InjectRepository(Feature)
    private readonly repo: Repository<Feature>,
  ) {}

  async findById(id: string): Promise<Feature> {
    const result = await this.repo.findOneBy({ id });
    if (!result) return null;
    return result;
  }

  async save(feature: Feature): Promise<Feature> {
    return this.repo.save(feature);
  }
}
```

Checkpoint:

- [ ] Implementa `IFeatureRepository`
- [ ] Tiene `@Injectable()` decorator
- [ ] Inyecta `@InjectRepository(Feature)`
- [ ] Métodos tienen type hints (async/Promise)
- [ ] Retorna tipos correctos
- [ ] Usa TypeORM QueryBuilder para queries complejas
- [ ] Logging para operaciones críticas
- [ ] Manejo básico de errores

---

## 5️⃣ DTO (Application Layer)

```typescript
// ✅ CORRECTO - DTOs con validación
export class CreateFeatureDto {
  @IsString()
  @MinLength(3)
  name!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export interface FeatureResponse {
  id: string;
  name: string;
  amount: number;
  createdAt: Date;
}
```

Checkpoint:

- [ ] DTOs de entrada (Create/Update) tienen decoradores `@Is*` (class-validator)
- [ ] DTOs responden con interfaz `XResponse`
- [ ] Validaciones presentes: `@MinLength`, `@Min`, `@Max`, etc.
- [ ] Campos opcionales con `@IsOptional()`
- [ ] No hay lógica de negocio en DTOs
- [ ] Response interface (no DTO) para no exponer validadores

---

## 6️⃣ SERVICE - Use Cases (Application Layer)

Cada servicio implementa **UN CASO DE USO**, no múltiples:

```typescript
// ✅ CORRECTO - 1 servicio = 1 caso de uso
@Injectable()
export class CreateFeatureService {
  private readonly logger = new Logger('CreateFeatureService');

  constructor(
    private readonly featureRepo: FeatureRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: CreateFeatureDto): Promise<Feature> {
    this.logger.log('[execute] Creating feature', { name: dto.name });

    try {
      // 1. Validar lógica de negocio
      // 2. Crear entidad
      const feature = new Feature();
      feature.name = dto.name;

      // 3. Persistir
      const saved = await this.featureRepo.save(feature);

      // 4. Emitir evento para side-effects
      this.eventEmitter.emit('feature.created', { id: saved.id });

      return saved;
    } catch (error) {
      this.logger.error('[execute] Error', error);
      throw error;
    }
  }
}
```

Checkpoint:

- [ ] **1 servicio = 1 use case** (no consolidar múltiples en 1 archivo)
- [ ] Método principal se llama `execute()`
- [ ] Logger inyectado: `new Logger('ServiceName')`
- [ ] Try/catch para manejo de errores
- [ ] Logging de entrada y salida
- [ ] Eventos emitidos: `this.eventEmitter.emit()`
- [ ] Retorna tipo correcto
- [ ] Inyecciones en constructor clara
- [ ] No importa controllers ni presentation

### Patrón de Servicios

**❌ MALO - Mega-servicio con todo**
```typescript
@Injectable()
export class FeatureService {
  async create(dto) { /* ... */ }
  async update(dto) { /* ... */ }
  async delete(id) { /* ... */ }
  async findAll() { /* ... */ }
  async getById(id) { /* ... */ }
  // 50 líneas más de métodos...
}
```

**✅ CORRECTO - Servicios específicos**
```typescript
// Cada archivo = 1 use case específico
- CreateFeatureService (create.service.ts)
- UpdateFeatureService (update.service.ts)
- DeleteFeatureService (delete.service.ts)
- GetFeatureByIdService (get-by-id.service.ts)
```

---

## 7️⃣ CONTROLLER (Presentation Layer)

```typescript
// ✅ CORRECTO - Controller limpio
@Controller('features')
@UseGuards(JwtAuthGuard)
export class FeatureController {
  constructor(
    private readonly createFeatureService: CreateFeatureService,
    private readonly getFeatureService: GetFeatureService,
  ) {}

  @Post()
  @HttpCode(201)
  async create(@Body() dto: CreateFeatureDto) {
    const feature = await this.createFeatureService.execute(dto);

    return {
      success: true,
      data: feature,
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string) {
    const feature = await this.getFeatureService.execute(id);

    return {
      success: true,
      data: feature,
    };
  }
}
```

Checkpoint:

- [ ] `@Controller('features')` con ruta base
- [ ] `@UseGuards(JwtAuthGuard)` para autenticación
- [ ] Métodos usan `@Post`, `@Get`, `@Put`, `@Delete`
- [ ] `@Body()` para DTOs
- [ ] `@Param()` con `ParseUUIDPipe` para IDs
- [ ] `@HttpCode(201)` para POST
- [ ] Respuesta estándar: `{ success: true, data: ... }`
- [ ] Inyecta servicios en constructor
- [ ] NO tiene lógica de negocio
- [ ] NO hace queries directas a BD
- [ ] Manejo de errores delegado a Global Exception Filter

---

## 8️⃣ MODULE (NestJS Module)

```typescript
// ✅ CORRECTO - Módulo bien organizado
@Module({
  imports: [
    TypeOrmModule.forFeature([Feature]),
    // Otros módulos si es necesario
  ],
  controllers: [FeatureController],
  providers: [
    CreateFeatureService,
    UpdateFeatureService,
    DeleteFeatureService,
    GetFeatureService,
    FeatureRepository,
  ],
  exports: [
    CreateFeatureService,
    UpdateFeatureService,
    FeatureRepository,
  ],
})
export class FeatureModule {}
```

Checkpoint:

- [ ] Nombre: `<Feature>Module`
- [ ] `TypeOrmModule.forFeature([Entity])`
- [ ] Todos los servicios en `providers`
- [ ] Todos los servicios usados por otros módulos en `exports`
- [ ] Si depende de otro módulo, importarlo en `imports`
- [ ] Controlador en `controllers`

---

## 9️⃣ APP MODULE - Registro

```typescript
// ✅ CORRECTO - Registrar en AppModule
@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule,
    AuthModule,
    FeatureModule,  // ← Agregar aquí
  ],
})
export class AppModule {}
```

Checkpoint:

- [ ] Módulo importado en `AppModule`
- [ ] Posición correcta (módulos de feature después de core modules)

---

## 🔟 MIGRACIÓN DE BD (TypeORM)

```typescript
// ✅ CORRECTO - Migración bien estructurada
@MigrationInterface()
export class CreateFeatureTable1712595200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'features',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'amount',
            type: 'integer',
            isNullable: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        indices: [
          {
            name: 'idx_feature_id',
            columnNames: ['id'],
          },
        ],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('features');
  }
}
```

Checkpoint:

- [ ] Archivo en `backend/migrations/`
- [ ] Nombre descriptivo: `CreateFeatureTable`
- [ ] Timestamp único en nombre
- [ ] Implementa `MigrationInterface`
- [ ] Método `up()` crea tabla
- [ ] Método `down()` revierte cambios
- [ ] Columnas match Entity
- [ ] Índices creados
- [ ] Tipos PostgreSQL correctos (`uuid`, `varchar`, `integer`, `timestamp`)

---

## 1️⃣1️⃣ TESTS - Unit Tests

```typescript
// ✅ CORRECTO - Test de servicio
describe('CreateFeatureService', () => {
  let service: CreateFeatureService;
  let repository: FeatureRepository;
  let eventEmitter: EventEmitter2;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateFeatureService,
        {
          provide: FeatureRepository,
          useValue: { save: jest.fn() },
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(CreateFeatureService);
    repository = module.get(FeatureRepository);
    eventEmitter = module.get(EventEmitter2);
  });

  it('should create a feature', async () => {
    const dto = { name: 'Test', amount: 100 };
    const expected = { id: 'uuid-1', ...dto, createdAt: new Date() };

    jest.spyOn(repository, 'save').mockResolvedValue(expected);

    const result = await service.execute(dto);

    expect(result).toEqual(expected);
    expect(repository.save).toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalledWith('feature.created', expect.any(Object));
  });

  it('should throw error on invalid input', async () => {
    const dto = { name: '', amount: -1 };

    await expect(service.execute(dto)).rejects.toThrow();
  });
});
```

Checkpoint:

- [ ] Test filelocated en `test/unit/modules/<feature>/`
- [ ] Naming: `<service>.spec.ts`
- [ ] `describe` para cada servicio
- [ ] `beforeEach` con TestingModule
- [ ] Mock de inyecciones
- [ ] Test de happy path (éxito)
- [ ] Test de error scenarios
- [ ] Verificación de events emitted
- [ ] Coverage de funciones principales
- [ ] Mínimo 1 test por servicio

---

## 1️⃣2️⃣ TESTING - Integration Tests

```typescript
// ✅ CORRECTO - E2E Test
describe('Feature Controller (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('POST /features should create', () => {
    return request(app.getHttpServer())
      .post('/features')
      .send({ name: 'Test', amount: 100 })
      .expect(201)
      .expect((res) => {
        expect(res.body.success).toBe(true);
        expect(res.body.data.id).toBeDefined();
      });
  });
});
```

Checkpoint:

- [ ] Integration tests en `test/integration/`
- [ ] Usan AppModule completo
- [ ] Test endpoint POST, GET, PUT, DELETE
- [ ] Verifican status code correcto (201, 200, 404, etc)
- [ ] Verifican estructura de respuesta
- [ ] Test error scenarios (400, 404, 500)
- [ ] Clean up data después de tests

---

## 1️⃣3️⃣ DOCUMENTACIÓN

- [ ] `/doc/ENTITIES.md` actualizado con:
  - [ ] Entity Name + Module
  - [ ] Table name
  - [ ] Description
  - [ ] Fields table (Field | Type | Nullable | Unique | Description)
  - [ ] Relations
  - [ ] Indices
  
- [ ] `/doc/BACKEND_SERVICES.md` actualizado con:
  - [ ] Service Name + base route
  - [ ] Purpose
  - [ ] Endpoints table (Method | Endpoint | Auth | Description)
  - [ ] Request/Response examples
  - [ ] Error codes

---

## 1️⃣4️⃣ CODE QUALITY

```bash
# Verificar antes de commit
npm run lint    # ESLint
npm run format  # Prettier
npm run test    # Tests
npm run build   # Compilación
```

- [ ] ✅ ESLint sin errores: `npm run lint`
- [ ] ✅ Prettier formateado: `npm run format`
- [ ] ✅ Todos los tests pasan: `npm run test`
- [ ] ✅ Build exitoso: `npm run build`
- [ ] ✅ No hay `any` types sin justificación
- [ ] ✅ Nombres descriptivos (no `a`, `b`, `temp`)
- [ ] ✅ Métodos < 30 líneas (máximo recomendado)
- [ ] ✅ Clases < 200 líneas
- [ ] ✅ Lógica compleja está documentada

---

## 1️⃣5️⃣ CODE REVIEW CHECKLIST

Antes de hacer merge a `main`:

- [ ] ✅ Nombre del módulo sigue patrón (snake_case)
- [ ] ✅ Estructura completa (domain, application, infrastructure, presentation)
- [ ] ✅ No hay dependencias circulares
- [ ] ✅ Imports usan path aliases (`@modules/*`, `@shared/*`)
- [ ] ✅ Tests abarcan >80% del código
- [ ] ✅ Error handling consistente
- [ ] ✅ Logging adecuado
- [ ] ✅ DTOs validados
- [ ] ✅ Tipos TypeScript completos
- [ ] ✅ BD migración incluida y reversible
- [ ] ✅ Documentación actualizada
- [ ] ✅ Commits atómicos y descriptivos
- [ ] ✅ Branch correctamente nombrado: `feature/module-name`

---

## 🎯 RESUMEN RÁPIDO

| Layer | Archivo | Responsabilidad | ✅ Checklist |
|-------|---------|-----------------|-------------|
| **Domain** | `*.entity.ts` | Entidad + interfaz repo | `@Entity`, `@Index`, sin lógica externa |
| **Application** | `*.service.ts` | 1 caso de uso = 1 archivo | `execute()`, logging, eventos |
| **Infrastructure** | `*.repository.ts` | Acceso a datos | Implementa interfaz, QueryBuilder |
| **Presentation** | `*.controller.ts` | HTTP endpoints | `@Controller`, `@Guards`, respuesta estándar |
| **Module** | `*.module.ts` | Configura NestJS | `imports`, `providers`, `exports` |

---

## 🚀 QUICK FORMAT

Copiar este template para tu PR:

```markdown
## Nombre Módulo: [Feature Name]

### Cambios
- [ ] Domain layer complete
- [ ] Application layer (services)
- [ ] Infrastructure layer (repository)
- [ ] Presentation layer (controller)
- [ ] Tests (unit + integration)
- [ ] Database migration
- [ ] Documentation updated

### Testing
- [ ] `npm run test` - ✅
- [ ] `npm run lint` - ✅
- [ ] `npm run build` - ✅
- [ ] Manual testing - ✅

### Documentation
- [ ] `/doc/ENTITIES.md` updated - ✅
- [ ] `/doc/BACKEND_SERVICES.md` updated - ✅
```

---

**Última actualización:** 8 de abril de 2026  
**Versión:** 1.0