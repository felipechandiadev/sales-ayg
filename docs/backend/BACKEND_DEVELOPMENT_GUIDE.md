# 🏗️ Guía de Desarrollo - Backend NestJS

## Introducción

Esta guía proporciona un "blueprint" completo para desarrollar aplicaciones backend con NestJS siguiendo los patrones de arquitectura, estructura de carpetas y convenciones implementadas en este proyecto. 

**Objetivo**: Permitir que otro desarrollador comience un proyecto desde cero y replique exactamente los mismos patrones y convenciones.

---

## 📋 Tabla de Contenidos

1. [Arquitectura General](#arquitectura-general)
2. [Estructura de Carpetas](#estructura-de-carpetas)
3. [Patrones de Aplicación](#patrones-de-aplicación)
4. [Guía Paso a Paso: Crear un Módulo](#guía-paso-a-paso-crear-un-módulo)
5. [Ejemplos Prácticos](#ejemplos-prácticos)
6. [Convenciones de Código](#convenciones-de-código)
7. [Testing](#testing)
8. [Deployment](#deployment)

---

## 🏗️ Arquitectura General

### Principios Fundamentales

El backend sigue una **Arquitectura de Diseño Dirigido por Dominio (DDD)** con capas claramente definidas:

```
┌─────────────────────────────────────────┐
│ PRESENTATION LAYER                       │
│ (Controllers - HTTP Handlers)            │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│ APPLICATION LAYER                        │
│ (Services - Business Logic Orchestration)│
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│ DOMAIN LAYER                             │
│ (Entities, Business Rules, Interfaces)   │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│ INFRASTRUCTURE LAYER                     │
│ (Repositories, Database Access)          │
└─────────────────────────────────────────┘
```

### Flujo de Dependencias

```
Presentation → Application → Domain
Infrastructure → Domain
```

**NUNCA:**
- Domain → Infrastructure
- Domain → Presentation  
- Application → Presentation

---

## 📂 Estructura de Carpetas

### Estructura Raíz del Backend

```
backend/
├── src/
│   ├── modules/              # 🔥 Módulos de negocio (por dominio)
│   ├── shared/               # Código compartido
│   ├── app.module.ts         # Módulo raíz
│   └── main.ts               # Punto de entrada
├── test/                      # Pruebas (no aplican patrones DDD aquí)
├── config/                    # Configuración
├── scripts/                   # Scripts de utilidad
├── prisma/                    # Schema Prisma (opcional)
├── migrations/                # Migraciones de BD
├── package.json
├── tsconfig.json
├── jest.config.js
└── .env.example
```

### Estructura de un Módulo (Feature-Based DDD)

Cada módulo de negocio implementa su propia arquitectura en capas:

```
modules/
├── <feature-name>/
│   ├── domain/                    # CAPA 1: Dominio
│   │   ├── *.entity.ts            # Entidades (modelos de dominio)
│   │   ├── *.interface.ts         # Interfaces de repositorio
│   │   ├── *.value-object.ts      # Objetos de valor (opcionales)
│   │   └── enums.ts               # Enums del dominio
│   │
│   ├── application/               # CAPA 2: Aplicación
│   │   ├── *.service.ts           # Servicios de casos de uso
│   │   ├── dto/
│   │   │   ├── create-*.dto.ts    # DTOs de entrada
│   │   │   ├── update-*.dto.ts
│   │   │   ├── *.response.ts      # DTOs de respuesta
│   │   │   └── *.query.ts         # DTOs de filtrado
│   │   ├── *.listener.ts          # Event Listeners (opcional)
│   │   └── *.strategy.ts          # Estrategias (opcional)
│   │
│   ├── infrastructure/            # CAPA 3: Infraestructura
│   │   ├── *.repository.ts        # Implementación de repositorios
│   │   ├── *.gateway.ts           # Integraciones externas
│   │   └── *.adapter.ts           # Adaptadores (opcional)
│   │
│   ├── presentation/              # CAPA 4: Presentación
│   │   ├── *.controller.ts        # Controllers (HTTP handlers)
│   │   └── *.guard.ts             # Guards específicos del módulo
│   │
│   └── <feature>.module.ts        # Módulo NestJS del feature
│
├── shared/                        # Código compartido entre módulos
│   ├── domain/
│   │   ├── interfaces/            # Interfaces base
│   │   ├── base-entity.ts         # Clase base para entidades
│   │   └── value-objects/         # Objetos de valor compartidos
│   │
│   ├── enums/                     # Enums globales
│   │   ├── transaction.enums.ts
│   │   ├── user.enums.ts
│   │   └── ...
│   │
│   ├── guards/                    # Guards globales
│   │   ├── jwt-auth.guard.ts
│   │   └── role.guard.ts
│   │
│   ├── decorators/                # Decoradores personalizados
│   │   └── *.decorator.ts
│   │
│   ├── exceptions/                # Excepciones personalizadas
│   │   └── *.exception.ts
│   │
│   ├── filters/                   # Filtros globales
│   │   └── *.filter.ts
│   │
│   ├── interceptors/              # Interceptores globales
│   │   └── *.interceptor.ts
│   │
│   ├── pipes/                     # Pipes de validación
│   │   └── *.pipe.ts
│   │
│   ├── utils/                     # Funciones de utilidad
│   │   ├── date-time.util.ts
│   │   └── ...
│   │
│   ├── constants/                 # Constantes globales
│   │   ├── account-codes.ts
│   │   └── ...
│   │
│   └── types/                     # Tipos compartidos
│       └── *.type.ts
```

### Ejemplo de Módulo Real: Transaction

```
modules/transaction/
├── domain/
│   ├── transaction.entity.ts          # Entidad Transaction
│   ├── debt-commitment.entity.ts      # Entidad DebtCommitment
│   ├── ledger.entity.ts               # Entidad Ledger
│   ├── document-number-sequence.entity.ts
│   └── transaction.repository.interface.ts
│
├── application/
│   ├── transaction.service.ts         # Servicio agregador
│   ├── transaction-read.service.ts    # Lectura de datos
│   ├── transaction-write.service.ts   # Escritura de datos
│   ├── create-payment.service.ts      # Caso de uso: crear pago
│   ├── create-sale.service.ts         # Caso de uso: crear venta
│   ├── convert-sale-order-to-sale.service.ts
│   ├── void-transaction.service.ts
│   ├── get-pending-debts.service.ts   # Lectura: deudas pendientes
│   ├── get-customer-statement.service.ts
│   ├── dto/
│   │   ├── create-payment.dto.ts
│   │   ├── create-sale.dto.ts
│   │   ├── convert-sale-order-to-sale.dto.ts
│   │   └── ...
│   ├── transaction.listener.ts        # Event Listener
│   └── accounting.listener.ts
│
├── infrastructure/
│   ├── transaction.repository.ts      # Implementación del repositorio
│   ├── debt-commitment.repository.ts
│   └── ledger.repository.ts
│
├── presentation/
│   └── transaction.controller.ts      # HTTP Endpoints
│
└── transaction.module.ts              # Módulo NestJS
```

---

## 🎯 Patrones de Aplicación

### 1. Patrón de Capas (Layered Architecture)

Cada módulo implementa 4 capas separadas:

#### CAPA 1: Domain (Dominio)

```typescript
// domain/transaction.entity.ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { TransactionType, TransactionStatus } from '@shared/enums/transaction.enums';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  documentNumber!: string;

  @Column()
  type!: TransactionType;

  @Column()
  status!: TransactionStatus;

  @Column()
  amount!: number;

  @CreateDateColumn()
  createdAt!: Date;
}

// Define métodos de negocio como métodos de entidad
export interface ITransactionRepository {
  findById(id: string): Promise<Transaction>;
  save(transaction: Transaction): Promise<Transaction>;
}
```

**Responsabilidades:**
- ✅ Modelos de datos (Entidades)
- ✅ Reglas de negocio
- ✅ Interfaces de repositorio
- ❌ NO depende de: Controllers, Services, Repositories, frameworks externos

#### CAPA 2: Application (Aplicación)

```typescript
// application/create-payment.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';

/**
 * Use Case: Registrar un pago de cliente
 * 
 * Responsabilidades:
 * - Validar datos de entrada
 * - Orquestar lógica de negocio
 * - Coordinar con repositories
 * - Emitir eventos
 * - NO contiene lógica SQL
 */
@Injectable()
export class CreatePaymentService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(dto: CreatePaymentDto): Promise<Transaction> {
    // 1. Validar
    const payment = await this.transactionRepo.findOne({ 
      where: { id: dto.id } 
    });
    
    if (!payment) throw new NotFoundException('Payment not found');
    
    // 2. Ejecutar lógica de negocio
    payment.status = PaymentStatus.PAID;
    
    // 3. Persistir
    return this.transactionRepo.save(payment);
  }
}
```

**Responsabilidades:**
- ✅ Orquestar casos de uso
- ✅ Validar datos de entrada
- ✅ Coordinar con repositorios
- ✅ Emitir eventos
- ❌ NO contiene lógica SQL
- ❌ NO contiene lógica HTTP

#### CAPA 3: Infrastructure (Infraestructura)

```typescript
// infrastructure/transaction.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { ITransactionRepository } from '../domain/transaction.repository.interface';

@Injectable()
export class TransactionRepository implements ITransactionRepository {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string): Promise<Transaction> {
    const transaction = await this.repo.findOne({ where: { id } });
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async save(transaction: Transaction): Promise<Transaction> {
    return this.repo.save(transaction);
  }

  // Métodos avanzados con transacciones
  async transactional<T>(
    fn: (manager: EntityManager) => Promise<T>
  ): Promise<T> {
    return this.dataSource.transaction(fn);
  }
}
```

**Responsabilidades:**
- ✅ Acceso a base de datos
- ✅ Consultas SQL
- ✅ Llamadas a APIs externas
- ❌ NO contiene lógica de negocio
- ❌ NO contiene lógica HTTP

#### CAPA 4: Presentation (Presentación)

```typescript
// presentation/transaction.controller.ts
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { CreatePaymentService } from '../application/create-payment.service';
import { CreatePaymentDto } from '../application/dto/create-payment.dto';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
  constructor(
    private readonly createPaymentService: CreatePaymentService,
  ) {}

  /**
   * POST /transactions/payment
   * 
   * Registra un pago de cliente
   */
  @Post('payment')
  async createPayment(@Body() dto: CreatePaymentDto, @Req() req: any) {
    // 1. Extraer userId del JWT
    dto.userId = req.user.userId;
    
    // 2. Delegar al servicio
    const result = await this.createPaymentService.execute(dto);
    
    // 3. Retornar respuesta
    return {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    };
  }
}
```

**Responsabilidades:**
- ✅ Manejar solicitudes HTTP
- ✅ Validar DTOs
- ✅ Extraer parámetros
- ✅ Retornar respuestas
- ❌ NO contiene lógica de negocio
- ❌ NO contiene lógica SQL

### 2. Patrón de Inyección de Dependencias

```typescript
// transaction.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './domain/transaction.entity';
import { CreatePaymentService } from './application/create-payment.service';
import { TransactionRepository } from './infrastructure/transaction.repository';
import { TransactionController } from './presentation/transaction.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction]),
  ],
  controllers: [TransactionController],
  providers: [
    // Services (casos de uso)
    CreatePaymentService,
    
    // Repositories
    TransactionRepository,
  ],
  exports: [
    CreatePaymentService,  // Exportar para otros módulos
    TransactionRepository,
  ],
})
export class TransactionModule {}
```

### 3. Patrón de DTOs (Data Transfer Objects)

```typescript
// application/dto/create-payment.dto.ts
import { IsUUID, IsNumber, IsEnum, IsString, IsOptional } from 'class-validator';
import { PaymentMethod } from '@shared/enums/transaction.enums';

/**
 * DTO para crear un pago
 * 
 * Responsabilidades:
 * - Validación de entrada usando class-validator
 * - Transformación de datos
 * - Documentación de API
 */
export class CreatePaymentDto {
  @IsUUID()
  debtCommitmentId!: string;

  @IsNumber()
  amount!: number;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsString()
  @IsOptional()
  reference?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

// Response DTO
export interface CreatePaymentResponse {
  id: string;
  amount: number;
  status: string;
  createdAt: Date;
  remainingBalance?: number;
  newDebtCommitmentId?: string;
}
```

### 4. Patrón de Servicios Separados por Responsabilidad

```typescript
// application/transaction.service.ts
/**
 * Servicio Agregador
 * 
 * Coordina múltiples casos de uso y delega a servicios específicos
 */
@Injectable()
export class TransactionService {
  constructor(
    private readonly createPaymentService: CreatePaymentService,
    private readonly createSaleService: CreateSaleService,
    private readonly voidTransactionService: VoidTransactionService,
  ) {}

  async createPayment(dto: CreatePaymentDto) {
    return this.createPaymentService.execute(dto);
  }

  async createSale(dto: CreateSaleDto) {
    return this.createSaleService.execute(dto);
  }

  async voidTransaction(dto: VoidTransactionDto) {
    return this.voidTransactionService.execute(dto);
  }
}

// application/transaction-read.service.ts
/**
 * Servicio de Lectura
 * 
 * Centraliza consultas de datos (separación de responsabilidades)
 */
@Injectable()
export class TransactionReadService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
  ) {}

  async findById(id: string): Promise<Transaction> {
    // ...
  }

  async listAll(page: number, limit: number) {
    // ...
  }

  async getPendingDebts(customerId: string) {
    // ...
  }
}

// application/transaction-write.service.ts
/**
 * Servicio de Escritura
 * 
 * Centraliza operaciones de creación/actualización
 */
@Injectable()
export class TransactionWriteService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
    private readonly dataSource: DataSource,
  ) {}

  async save(transaction: Transaction): Promise<Transaction> {
    // ...
  }

  async update(id: string, changes: Partial<Transaction>): Promise<Transaction> {
    // ...
  }
}
```

### 5. Patrón de Event-Driven Architecture

```typescript
// application/transaction.listener.ts
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class TransactionListener {
  private readonly logger = new Logger('TransactionListener');

  @OnEvent('debt_commitment.payment_received')
  async handlePaymentReceived(payload: {
    debtCommitmentId: string;
    paymentTransactionId: string;
    amount: number;
    isPartialPayment: boolean;
  }) {
    this.logger.log('Payment received event:', payload);
    // Lógica para actualizar contabilidad, notificaciones, etc.
  }

  @OnEvent('sale.fully_paid')
  async handleSaleFullyPaid(payload: {
    saleId: string;
    totalAmount: number;
  }) {
    this.logger.log('Sale fully paid:', payload);
    // Lógica adicional cuando se paga un pedido completamente
  }
}

// Emitir eventos en el servicio
@Injectable()
export class CreatePaymentService {
  constructor(
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: CreatePaymentDto) {
    // ... lógica de pago ...
    
    // Emitir evento
    this.eventEmitter.emit('debt_commitment.payment_received', {
      debtCommitmentId: dto.debtCommitmentId,
      paymentTransactionId: savedPayment.id,
      amount: dto.amount,
      isPartialPayment: dto.amount < commitment.amount,
    });
  }
}
```

---

## 📖 Guía Paso a Paso: Crear un Módulo

### Paso 1: Crear la Estructura de Carpetas

```bash
# Crear carpeta del módulo
mkdir -p backend/src/modules/invoice/{domain,application,infrastructure,presentation}

# Crear archivos DTO
mkdir -p backend/src/modules/invoice/application/dto
```

### Paso 2: Crear las Entidades (Domain Layer)

```typescript
// backend/src/modules/invoice/domain/invoice.entity.ts
import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { Customer } from '../../customer/domain/customer.entity';
import { InvoiceItem } from './invoice-item.entity';
import { InvoiceStatus } from '@shared/enums/invoice.enums';

@Entity('invoices')
@Index('idx_invoice_customer', ['customerId'])
@Index('idx_invoice_status', ['status'])
@Index('idx_invoice_number', ['invoiceNumber'], { unique: true })
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  invoiceNumber!: string; // Formato: INV-000001

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customerId' })
  customer!: Customer;

  @Column({ type: 'uuid' })
  customerId!: string;

  @Column({ type: 'integer' })
  amount!: number;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.OPEN,
  })
  status!: InvoiceStatus;

  @OneToMany(() => InvoiceItem, item => item.invoice, { cascade: true })
  items!: InvoiceItem[];

  @Column({ type: 'json', nullable: true })
  metadata?: {
    description?: string;
    notes?: string;
    tags?: string[];
  };

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

// Interfaz de repositorio (contrato)
export interface IInvoiceRepository {
  findById(id: string): Promise<Invoice>;
  findByNumber(number: string): Promise<Invoice>;
  findByCustomer(customerId: string): Promise<Invoice[]>;
  save(invoice: Invoice): Promise<Invoice>;
  delete(id: string): Promise<boolean>;
}
```

### Paso 3: Crear DTOs (Application Layer)

```typescript
// backend/src/modules/invoice/application/dto/create-invoice.dto.ts
import { IsUUID, IsNumber, IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvoiceItemDto {
  @IsString()
  productName!: string;

  @IsNumber()
  quantity!: number;

  @IsNumber()
  unitPrice!: number;
}

export class CreateInvoiceDto {
  @IsUUID()
  customerId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items!: CreateInvoiceItemDto[];

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export interface CreateInvoiceResponse {
  id: string;
  invoiceNumber: string;
  amount: number;
  status: string;
  createdAt: Date;
}
```

### Paso 4: Crear Servicios (Application Layer - Use Cases)

```typescript
// backend/src/modules/invoice/application/create-invoice.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Logger } from '@nestjs/common';
import { Invoice } from '../domain/invoice.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoiceRepository } from '../infrastructure/invoice.repository';

/**
 * Use Case: Crear una nueva factura
 */
@Injectable()
export class CreateInvoiceService {
  private readonly logger = new Logger('CreateInvoiceService');

  constructor(
    private readonly invoiceRepo: InvoiceRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: CreateInvoiceDto): Promise<Invoice> {
    this.logger.log('[execute] Creating invoice for customer', {
      customerId: dto.customerId,
      itemCount: dto.items.length,
    });

    try {
      // 1. Calcular monto total
      const totalAmount = dto.items.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );

      // 2. Crear entidad de factura
      const invoice = new Invoice();
      invoice.customerId = dto.customerId;
      invoice.amount = totalAmount;
      invoice.status = 'OPEN';
      invoice.metadata = {
        description: dto.description,
        notes: dto.notes,
      };

      // 3. Generar número de factura
      invoice.invoiceNumber = await this.generateInvoiceNumber();

      // 4. Persistir
      const savedInvoice = await this.invoiceRepo.save(invoice);

      // 5. Emitir evento
      this.eventEmitter.emit('invoice.created', {
        invoiceId: savedInvoice.id,
        invoiceNumber: savedInvoice.invoiceNumber,
        customerId: savedInvoice.customerId,
        amount: savedInvoice.amount,
        itemCount: dto.items.length,
      });

      this.logger.log('[execute] Invoice created successfully', {
        invoiceId: savedInvoice.id,
        invoiceNumber: savedInvoice.invoiceNumber,
      });

      return savedInvoice;
    } catch (error) {
      this.logger.error('[execute] Error creating invoice', error);
      throw error;
    }
  }

  private async generateInvoiceNumber(): Promise<string> {
    const lastInvoice = await this.invoiceRepo.findLast();
    const sequence = (lastInvoice ? parseInt(lastInvoice.invoiceNumber.split('-')[1]) : 0) + 1;
    return `INV-${String(sequence).padStart(6, '0')}`;
  }
}

// Servicio separado: Lectura
@Injectable()
export class GetInvoiceService {
  constructor(
    private readonly invoiceRepo: InvoiceRepository,
  ) {}

  async getById(id: string): Promise<Invoice> {
    const invoice = await this.invoiceRepo.findById(id);
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  async listByCustomer(customerId: string): Promise<Invoice[]> {
    return this.invoiceRepo.findByCustomer(customerId);
  }
}
```

### Paso 5: Crear Repositorio (Infrastructure Layer)

```typescript
// backend/src/modules/invoice/infrastructure/invoice.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from '../domain/invoice.entity';
import { IInvoiceRepository } from '../domain/invoice.entity';

@Injectable()
export class InvoiceRepository implements IInvoiceRepository {
  constructor(
    @InjectRepository(Invoice)
    private readonly repo: Repository<Invoice>,
  ) {}

  async findById(id: string): Promise<Invoice> {
    return this.repo.findOneBy({ id });
  }

  async findByNumber(number: string): Promise<Invoice> {
    return this.repo.findOneBy({ invoiceNumber: number });
  }

  async findByCustomer(customerId: string): Promise<Invoice[]> {
    return this.repo.findBy({ customerId });
  }

  async save(invoice: Invoice): Promise<Invoice> {
    return this.repo.save(invoice);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repo.delete(id);
    return result.affected > 0;
  }

  async findLast(): Promise<Invoice> {
    return this.repo.createQueryBuilder('invoice')
      .orderBy('invoice.createdAt', 'DESC')
      .limit(1)
      .getOne();
  }
}
```

### Paso 6: Crear Controller (Presentation Layer)

```typescript
// backend/src/modules/invoice/presentation/invoice.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { CreateInvoiceService } from '../application/create-invoice.service';
import { GetInvoiceService } from '../application/get-invoice.service';
import { CreateInvoiceDto } from '../application/dto/create-invoice.dto';

@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoiceController {
  constructor(
    private readonly createInvoiceService: CreateInvoiceService,
    private readonly getInvoiceService: GetInvoiceService,
  ) {}

  /**
   * POST /invoices
   * Crear una nueva factura
   */
  @Post()
  async create(@Body() dto: CreateInvoiceDto, @Req() req: any) {
    // Extraer userId del JWT
    const userId = req.user?.userId;

    const invoice = await this.createInvoiceService.execute(dto);

    return {
      success: true,
      data: invoice,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /invoices/:id
   * Obtener factura por ID
   */
  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string) {
    const invoice = await this.getInvoiceService.getById(id);

    return {
      success: true,
      data: invoice,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /invoices/customer/:customerId
   * Listar facturas de un cliente
   */
  @Get('customer/:customerId')
  async listByCustomer(
    @Param('customerId', ParseUUIDPipe) customerId: string
  ) {
    const invoices = await this.getInvoiceService.listByCustomer(customerId);

    return {
      success: true,
      data: invoices,
      count: invoices.length,
      timestamp: new Date().toISOString(),
    };
  }
}
```

### Paso 7: Crear el Módulo NestJS

```typescript
// backend/src/modules/invoice/invoice.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from './domain/invoice.entity';
import { InvoiceItem } from './domain/invoice-item.entity';
import { CreateInvoiceService } from './application/create-invoice.service';
import { GetInvoiceService } from './application/get-invoice.service';
import { InvoiceRepository } from './infrastructure/invoice.repository';
import { InvoiceController } from './presentation/invoice.controller';
import { InvoiceListener } from './application/invoice.listener';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invoice, InvoiceItem]),
  ],
  controllers: [InvoiceController],
  providers: [
    // Use case services
    CreateInvoiceService,
    GetInvoiceService,
    
    // Infrastructure
    InvoiceRepository,
    
    // Event listeners
    InvoiceListener,
  ],
  exports: [
    CreateInvoiceService,
    GetInvoiceService,
    InvoiceRepository,
  ],
})
export class InvoiceModule {}
```

### Paso 8: Registrar el Módulo en AppModule

```typescript
// backend/src/app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { TransactionModule } from './modules/transaction/transaction.module';
// ... otros módulos

@Module({
  imports: [
    TypeOrmModule.forRoot({
      // ... configuración de BD
    }),
    EventEmitterModule.forRoot(),
    InvoiceModule,
    TransactionModule,
    // ... otros módulos
  ],
})
export class AppModule {}
```

---

## 💡 Ejemplos Prácticos

### Ejemplo 1: Servicio con Transacciones

```typescript
// application/process-payment.service.ts
@Injectable()
export class ProcessPaymentService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: ProcessPaymentDto): Promise<Payment> {
    // Usar transacción para garantizar consistencia
    return this.dataSource.transaction(async (manager) => {
      const paymentRepo = manager.getRepository(Payment);
      const invoiceRepo = manager.getRepository(Invoice);

      // 1. Crear pago
      const payment = new Payment();
      payment.invoiceId = dto.invoiceId;
      payment.amount = dto.amount;
      const savedPayment = await paymentRepo.save(payment);

      // 2. Actualizar factura
      const invoice = await invoiceRepo.findOne({ where: { id: dto.invoiceId } });
      invoice.status = 'PAID';
      await invoiceRepo.save(invoice);

      return savedPayment;
    });
  }
}
```

### Ejemplo 2: Servicio de Lectura con Paginación

```typescript
// application/list-invoices.service.ts
@Injectable()
export class ListInvoicesService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,
  ) {}

  async execute(
    customerId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ items: Invoice[]; total: number; page: number }> {
    const [items, total] = await this.invoiceRepo.findAndCount({
      where: { customerId },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
      relations: ['items'],
    });

    return {
      items,
      total,
      page,
    };
  }
}
```

### Ejemplo 3: Event Listener

```typescript
// application/invoice.listener.ts
@Injectable()
export class InvoiceListener {
  private readonly logger = new Logger('InvoiceListener');

  @OnEvent('invoice.created')
  async handleInvoiceCreated(payload: {
    invoiceId: string;
    invoiceNumber: string;
    customerId: string;
    amount: number;
  }) {
    this.logger.log('Invoice created event', payload);
    
    // Lógica: enviar email, crear asiento contable, etc.
    // await this.emailService.sendInvoiceCreated(payload);
    // await this.accountingService.createLedgerEntry(payload);
  }
}
```

---

## 📋 Convenciones de Código

### Naming Conventions

#### Archivos

```
# Entidades
<entity-name>.entity.ts          (e.g., transaction.entity.ts)

# Servicios (por caso de uso)
<action>-<resource>.service.ts   (e.g., create-invoice.service.ts)
<resource>-<action>.service.ts   (e.g., invoice-read.service.ts)

# DTOs
create-<resource>.dto.ts         (e.g., create-invoice.dto.ts)
update-<resource>.dto.ts
<resource>.response.ts
<resource>.query.ts

# Repositorios
<resource>.repository.ts         (e.g., invoice.repository.ts)
<resource>.repository.interface.ts

# Controllers
<resource>.controller.ts         (e.g., invoice.controller.ts)

# Guards
<feature>.guard.ts               (e.g., seller-access.guard.ts)

# Listeners
<resource>.listener.ts           (e.g., invoice.listener.ts)

# Módulos
<resource>.module.ts             (e.g., invoice.module.ts)
```

#### Clases

```typescript
// PascalCase para clases
export class CreateInvoiceService { }
export class InvoiceRepository { }
export class InvoiceController { }

// Interfaces con I prefijo
export interface IInvoiceRepository { }
export interface IInvoiceGateway { }
```

#### Métodos

```typescript
// camelCase para métodos
export class InvoiceService {
  async create(): Promise<Invoice> { }
  async findById(id: string): Promise<Invoice> { }
  async updateStatus(id: string, status: string): Promise<Invoice> { }
  async delete(id: string): Promise<boolean> { }
}
```

#### Variables y Propiedades

```typescript
// camelCase para variables
const invoiceTotal = 1000;
const isPaymentComplete = true;
const customerList: Customer[] = [];
```

### Documentación

```typescript
/**
 * Capa: Application (Use Case Service)
 * 
 * Use Case: Crear una nueva factura para un cliente
 * 
 * Responsabilidades:
 * - Validar datos de entrada
 * - Calcular montos
 * - Persistir factura en BD
 * - Emitir evento de creación
 * 
 * Dependencias:
 * - InvoiceRepository: Para persistencia
 * - EventEmitter2: Para emitir eventos
 * 
 * Ejemplos:
 * await createInvoiceService.execute({
 *   customerId: 'uuid-xxx',
 *   items: [{ productName: 'Product A', quantity: 1, unitPrice: 100 }]
 * });
 */
@Injectable()
export class CreateInvoiceService {
  constructor(
    private readonly invoiceRepo: InvoiceRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Ejecutar caso de uso: crear factura
   * @param dto Datos de entrada validados
   * @returns Factura creada
   * @throws NotFoundException si el cliente no existe
   */
  async execute(dto: CreateInvoiceDto): Promise<Invoice> {
    // ...
  }
}
```

### Imports Organization

```typescript
// 1. Imports de NestJS
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

// 2. Imports de librerías externas
import { EventEmitter2 } from '@nestjs/event-emitter';

// 3. Imports del proyecto (absolute paths)
import { Invoice } from '../domain/invoice.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { IInvoiceRepository } from '../domain/invoice.repository.interface';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { PaymentMethod } from '@shared/enums/transaction.enums';
import { Logger } from '@shared/utils/logger.util';

// 4. Imports relativos (si es necesario)
import { validateInvoice } from './utils/validate-invoice';
```

---

## 🧪 Testing

### Estructura de Tests

```
backend/test/
├── unit/                        # Tests unitarios
│   ├── modules/invoice/
│   │   ├── application/
│   │   │   ├── create-invoice.service.spec.ts
│   │   │   └── get-invoice.service.spec.ts
│   │   └── domain/
│   │       └── invoice.entity.spec.ts
│   └── shared/
│
├── integration/                 # Tests de integración
│   ├── modules/invoice/
│   │   ├── invoice.controller.spec.ts
│   │   └── invoice.module.spec.ts
│   └── e2e/
│
└── fixtures/                    # Datos de prueba
    └── invoice.fixtures.ts
```

### Ejemplo: Unit Test

```typescript
// test/unit/modules/invoice/application/create-invoice.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CreateInvoiceService } from '../../../../../src/modules/invoice/application/create-invoice.service';
import { InvoiceRepository } from '../../../../../src/modules/invoice/infrastructure/invoice.repository';
import { Invoice } from '../../../../../src/modules/invoice/domain/invoice.entity';

describe('CreateInvoiceService', () => {
  let service: CreateInvoiceService;
  let repository: InvoiceRepository;
  let eventEmitter: EventEmitter2;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateInvoiceService,
        {
          provide: InvoiceRepository,
          useValue: {
            save: jest.fn(),
            findLast: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CreateInvoiceService>(CreateInvoiceService);
    repository = module.get<InvoiceRepository>(InvoiceRepository);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an invoice', async () => {
    const dto = {
      customerId: 'customer-uuid',
      items: [
        { productName: 'Product A', quantity: 1, unitPrice: 100 },
      ],
      description: 'Test invoice',
    };

    const mockInvoice = {
      id: 'invoice-uuid',
      invoiceNumber: 'INV-000001',
      customerId: dto.customerId,
      amount: 100,
      status: 'OPEN',
      createdAt: new Date(),
    } as Invoice;

    jest.spyOn(repository, 'save').mockResolvedValue(mockInvoice);
    jest.spyOn(repository, 'findLast').mockResolvedValue(null);
    jest.spyOn(eventEmitter, 'emit');

    const result = await service.execute(dto);

    expect(result).toEqual(mockInvoice);
    expect(repository.save).toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'invoice.created',
      expect.objectContaining({
        invoiceId: mockInvoice.id,
      })
    );
  });
});
```

### Ejemplo: Integration Test

```typescript
// test/integration/modules/invoice/invoice.controller.spec.ts
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../../../../src/app.module';

describe('InvoiceController (Integration)', () => {
  let app: INestApplication;
  let jwtToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Obtener JWT token de prueba
    const authResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'password' });

    jwtToken = authResponse.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /invoices - create invoice', () => {
    return request(app.getHttpServer())
      .post('/invoices')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        customerId: 'customer-uuid',
        items: [
          { productName: 'Product A', quantity: 1, unitPrice: 100 },
        ],
      })
      .expect(201)
      .expect((res) => {
        expect(res.body.success).toBe(true);
        expect(res.body.data.invoiceNumber).toBeDefined();
      });
  });

  it('GET /invoices/:id - get invoice by id', () => {
    // ...
  });
});
```

---

## 🚀 Deployment

### Environment Variables

```bash
# .env.example
NODE_ENV=development
PORT=3020

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=sales_db

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=24h

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001

# Timezone
TZ=America/Santiago
```

### Docker Setup

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm ci

# Copiar código fuente
COPY . .

# Compilar
RUN npm run build

# Exponer puerto
EXPOSE 3020

# Comando para iniciar
CMD ["npm", "run", "start:prod"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  db:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: sales_db
    ports:
      - "5432:5432"
    volumes:
      - db_data:/var/lib/postgresql/data

  backend:
    build: ./backend
    ports:
      - "3020:3020"
    environment:
      DB_HOST: db
      DB_USER: postgres
      DB_PASSWORD: postgres
      DB_NAME: sales_db
      NODE_ENV: development
    depends_on:
      - db
    volumes:
      - ./backend:/app

volumes:
  db_data:
```

---

## 📚 Resumen de Convenciones

| Aspecto | Patrón | Ejemplo |
|--------|--------|---------|
| **Organización** | Feature-Based DDD | `/modules/invoice/` |
| **Capas** | Domain → Application → Infrastructure → Presentation | `domain/`, `application/`, `infrastructure/`, `presentation/` |
| **Servicios** | 1 servicio = 1 caso de uso | `CreateInvoiceService`, `GetInvoiceService` |
| **DTOs** | Con validación class-validator | `CreateInvoiceDto` |
| **Repositorios** | Implementan interfaces del dominio | `IInvoiceRepository` |
| **Events** | Event-driven architecture | `invoice.created` event |
| **Transacciones** | DataSource.transaction() | Operaciones multi-entidad |
| **Testing** | Unit + Integration | `.spec.ts` files |
| **Imports** | Path aliases | `@modules/*`, `@shared/*` |
| **Documentación** | JSDoc en clases y métodos | `/** ... */` |

---

## 🎓 Próximos Pasos

1. ✅ Crear la estructura de carpetas del módulo
2. ✅ Implementar las entidades del dominio
3. ✅ Crear los DTOs de validación
4. ✅ Implementar los servicios de casos de uso
5. ✅ Implementar los repositorios
6. ✅ Crear los controladores
7. ✅ Registrar el módulo en AppModule
8. ✅ Crear tests unitarios
9. ✅ Crear tests de integración
10. ✅ Documentar los endpoints en Swagger

---

**Última actualización:** 8 de abril de 2026  
**Versión:** 1.0