# 🚀 Quick Start - NestJS Backend Template

## 5 Minutos para Comenzar

Copia y adapta estos archivos para crear rápidamente un nuevo módulo siguiendo los patrones del proyecto.

---

## Paso 1: Crear la Estructura

```bash
mkdir -p src/modules/<FEATURE>/{domain,application,infrastructure,presentation}
mkdir -p src/modules/<FEATURE>/application/dto
```

Reemplaza `<FEATURE>` con el nombre de tu módulo (e.g., `invoice`, `payment`, `product`)

---

## Paso 2: Copiar y Adaptar - ENTITY

**Archivo:** `src/modules/<FEATURE>/domain/<feature>.entity.ts`

```typescript
import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('<features>')  // nombre tabla
@Index('idx_<feature>_id', ['id'])
export class <Feature> {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ type: 'integer' })
  amount!: number;

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

// Interfaz del repositorio
export interface I<Feature>Repository {
  findById(id: string): Promise<<Feature>>;
  save(<feature>: <Feature>): Promise<<Feature>>;
  findAll(): Promise<<Feature>[]>;
  delete(id: string): Promise<boolean>;
}
```

---

## Paso 3: Copiar y Adaptar - DTO

**Archivo:** `src/modules/<FEATURE>/application/dto/create-<feature>.dto.ts`

```typescript
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class Create<Feature>Dto {
  @IsString()
  name!: string;

  @IsNumber()
  amount!: number;

  @IsString()
  @IsOptional()
  description?: string;
}

export interface <Feature>Response {
  id: string;
  name: string;
  amount: number;
  createdAt: Date;
}
```

---

## Paso 4: Copiar y Adaptar - SERVICE (Use Case)

**Archivo:** `src/modules/<FEATURE>/application/create-<feature>.service.ts`

```typescript
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { <Feature> } from '../domain/<feature>.entity';
import { <Feature>Repository } from '../infrastructure/<feature>.repository';
import { Create<Feature>Dto } from './dto/create-<feature>.dto';

/**
 * Use Case: Create a new <feature>
 */
@Injectable()
export class Create<Feature>Service {
  private readonly logger = new Logger('Create<Feature>Service');

  constructor(
    private readonly <feature>Repo: <Feature>Repository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: Create<Feature>Dto): Promise<<Feature>> {
    this.logger.log('[execute] Creating <feature>', { name: dto.name });

    try {
      // 1. Crear entidad
      const <feature> = new <Feature>();
      <feature>.name = dto.name;
      <feature>.amount = dto.amount;

      // 2. Persistir
      const saved<Feature> = await this.<feature>Repo.save(<feature>);

      // 3. Emitir evento
      this.eventEmitter.emit('<feature>.created', {
        <feature>Id: saved<Feature>.id,
        name: saved<Feature>.name,
      });

      this.logger.log('[execute] <Feature> created', { id: saved<Feature>.id });
      return saved<Feature>;
    } catch (error) {
      this.logger.error('[execute] Error creating <feature>', error);
      throw error;
    }
  }
}
```

---

## Paso 5: Copiar y Adaptar - REPOSITORY

**Archivo:** `src/modules/<FEATURE>/infrastructure/<feature>.repository.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { <Feature> } from '../domain/<feature>.entity';
import { I<Feature>Repository } from '../domain/<feature>.entity';

@Injectable()
export class <Feature>Repository implements I<Feature>Repository {
  constructor(
    @InjectRepository(<Feature>)
    private readonly repo: Repository<<Feature>>,
  ) {}

  async findById(id: string): Promise<<Feature>> {
    const <feature> = await this.repo.findOneBy({ id });
    if (!<feature>) return null;
    return <feature>;
  }

  async save(<feature>: <Feature>): Promise<<Feature>> {
    return this.repo.save(<feature>);
  }

  async findAll(): Promise<<Feature>[]> {
    return this.repo.find();
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repo.delete(id);
    return result.affected > 0;
  }
}
```

---

## Paso 6: Copiar y Adaptar - CONTROLLER

**Archivo:** `src/modules/<FEATURE>/presentation/<feature>.controller.ts`

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Create<Feature>Service } from '../application/create-<feature>.service';
import { Create<Feature>Dto } from '../application/dto/create-<feature>.dto';

@Controller('<features>')
@UseGuards(JwtAuthGuard)
export class <Feature>Controller {
  constructor(
    private readonly create<Feature>Service: Create<Feature>Service,
  ) {}

  @Post()
  async create(@Body() dto: Create<Feature>Dto) {
    const <feature> = await this.create<Feature>Service.execute(dto);
    return {
      success: true,
      data: <feature>,
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string) {
    // Implementar lectura
    return {
      success: true,
      data: {},
    };
  }
}
```

---

## Paso 7: Copiar y Adaptar - MODULE

**Archivo:** `src/modules/<FEATURE>/<feature>.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { <Feature> } from './domain/<feature>.entity';
import { Create<Feature>Service } from './application/create-<feature>.service';
import { <Feature>Repository } from './infrastructure/<feature>.repository';
import { <Feature>Controller } from './presentation/<feature>.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([<Feature>]),
  ],
  controllers: [<Feature>Controller],
  providers: [
    Create<Feature>Service,
    <Feature>Repository,
  ],
  exports: [
    Create<Feature>Service,
    <Feature>Repository,
  ],
})
export class <Feature>Module {}
```

---

## Paso 8: Registrar en AppModule

**Archivo:** `src/app.module.ts`

```typescript
import { <Feature>Module } from './modules/<feature>/<feature>.module';

@Module({
  imports: [
    // ... otros módulos
    <Feature>Module,  // ← Agregar aquí
  ],
})
export class AppModule {}
```

---

## Paso 9: Crear Entity en Base de Datos (TypeORM)

```bash
npm run typeorm:create-migration -- CreateFeatureTable
```

Edita la migración generada:

```typescript
import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateFeatureTable1712595200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: '<features>',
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
          },
          {
            name: 'amount',
            type: 'integer',
          },
          {
            name: 'metadata',
            type: 'json',
            isNullable: true,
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
            name: 'idx_<feature>_id',
            columnNames: ['id'],
          },
        ],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('<features>');
  }
}
```

Ejecutar migración:
```bash
npm run typeorm:run
```

---

## Paso 10: Test

```bash
npm run test
```

**Archivo:** `test/unit/modules/<feature>/application/create-<feature>.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Create<Feature>Service } from '../../../../../src/modules/<feature>/application/create-<feature>.service';
import { <Feature>Repository } from '../../../../../src/modules/<feature>/infrastructure/<feature>.repository';

describe('Create<Feature>Service', () => {
  let service: Create<Feature>Service;
  let repository: <Feature>Repository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        Create<Feature>Service,
        {
          provide: <Feature>Repository,
          useValue: { save: jest.fn() },
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<Create<Feature>Service>(Create<Feature>Service);
    repository = module.get<<Feature>Repository>(<Feature>Repository);
  });

  it('should create a <feature>', async () => {
    const dto = { name: 'Test', amount: 100 };
    const expected = { id: 'uuid', ...dto, createdAt: new Date() };

    jest.spyOn(repository, 'save').mockResolvedValue(expected);

    const result = await service.execute(dto);

    expect(result).toEqual(expected);
    expect(repository.save).toHaveBeenCalled();
  });
});
```

---

## Checklist ✅

- [ ] Crear carpetas del módulo
- [ ] Crear entidad (@Entity)
- [ ] Crear interface de repositorio
- [ ] Crear DTOs de entrada/salida
- [ ] Crear servicio de caso de uso (Create<Feature>Service)
- [ ] Crear repositorio (implementar interfaz)
- [ ] Crear controller (endpoints HTTP)
- [ ] Crear módulo NestJS
- [ ] Registrar en AppModule
- [ ] Crear migración de BD
- [ ] Ejecutar migración
- [ ] Crear tests unitarios
- [ ] Crear tests de integración
- [ ] Probar endpoints con Postman/curl
- [ ] Documentar en Swagger (opcional)

---

## Comandos Útiles

```bash
# Ejecutar tests
npm run test

# Ejecutar tests con cobertura
npm run test:cov

# Watch mode
npm run test:watch

# Compilar TypeScript
npm run build

# Ejecutar en desarrollo
npm run start:dev

# Ejecutar migraciones
npm run typeorm:run

# Revertir última migración
npm run typeorm:revert

# Generar nueva migración
npm run typeorm:create-migration -- CreateTableName
```

---

## Variables a Reemplazar

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `<FEATURE>` | `invoice` | Nombre del módulo (minúscula) |
| `<feature>` | `invoice` | Nombre del módulo (minúscula, para variables) |
| `<Feature>` | `Invoice` | Nombre del módulo (PascalCase, para clases) |
| `<features>` | `invoices` | Nombre tabla BD (plural, minúscula) |

---

## Ejemplo Real: Crear Módulo "Invoice"

Reemplazar todas las variables:

```
<FEATURE> → invoice
<feature> → invoice
<Feature> → Invoice
<features> → invoices
```

Resultados:

- Archivo entity: `invoice.entity.ts`
- Servicio: `CreateInvoiceService`
- Repository: `InvoiceRepository`
- Controller: `InvoiceController`
- Module: `InvoiceModule`
- Tabla: `invoices`

---

## 📞 Soporte

Si necesitas:
- Más información sobre patrones → Ver `BACKEND_DEVELOPMENT_GUIDE.md`
- Ejemplos complejos → Ver módulo `transaction/` en el proyecto
- Testing avanzado → Ver `test/` en el proyecto

---

**Tiempo estimado:** 10-15 minutos para un módulo básico completo  
**Última actualización:** 8 de abril de 2026