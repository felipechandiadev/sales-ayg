import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../domain/transaction.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { User } from '../../user/domain/user.entity';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { CreateSaleOrderWithMediaDto } from './dto/create-sale-order-with-media.dto';
import { TransactionType, TransactionStatus } from '@shared/enums/transaction.enums';
import { MediaRepository } from '../../media/infrastructure/media.repository';

/**
 * Use Case: Create a sale order (quotation/estimate)
 * Responsible for creating a sale order transaction that can later be converted
 */
@Injectable()
export class CreateSaleOrderService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
    private readonly mediaRepository: MediaRepository,
  ) {}

  private async generateDocumentNumber(prefix: string, manager: EntityManager): Promise<string> {
    // Get last transaction with pessimistic write lock, filtering only valid sequential format
    // Valid format: NV-000001
    // Invalid (old format): NV-20260407-054501-63975
    
    const lastTransaction = await manager.getRepository(Transaction)
      .createQueryBuilder('t')
      .where('t.documentNumber LIKE :prefix', { prefix: `${prefix}-%` })
      .andWhere('t.documentNumber ~ :pattern', { pattern: `^${prefix}-[0-9]{6}$` }) // Only NV-XXXXXX format
      .orderBy(`split_part(t.documentNumber, '-', 2)::integer`, 'DESC')
      .setLock('pessimistic_write')
      .getOne();

    let sequence = 1;
    if (lastTransaction) {
      // Extract number from format "NV-000001"
      const parts = lastTransaction.documentNumber.split('-');
      const lastNumber = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastNumber)) {
        sequence = lastNumber + 1;
      }
    }

    return `${prefix}-${String(sequence).padStart(6, '0')}`;
  }

  private getCustomerName(customer: Customer): string {
    if (customer.person?.businessName) {
      return customer.person.businessName;
    }
    const firstName = customer.person?.firstName || '';
    const lastName = customer.person?.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Cliente';
  }

  private getSellerName(seller: User | null): string {
    if (!seller || !seller.person) {
      return 'Vendedor desconocido';
    }
    if (seller.person.businessName) {
      return seller.person.businessName;
    }
    const firstName = seller.person.firstName || '';
    const lastName = seller.person.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Vendedor';
  }

  async execute(dto: CreateSaleOrderDto | CreateSaleOrderWithMediaDto): Promise<Transaction> {
    const maxRetries = 5;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.dataSource.transaction(async (manager) => {
          const customer = await manager.getRepository(Customer).findOne({ where: { id: dto.customerId }, relations: ['person'] });
          if (!customer) throw new NotFoundException('Cliente no encontrado');

          const documentNumber = await this.generateDocumentNumber('NV', manager);

          const transaction = manager.getRepository(Transaction).create({
            documentNumber,
            type: TransactionType.SALE_ORDER,
            status: TransactionStatus.OPEN,
            customerId: dto.customerId,
            userId: dto.userId,
            amount: dto.amount,
            paymentMethod: dto.paymentMethod,
            metadata: dto.metadata,
          });

          const savedTransaction = await manager.getRepository(Transaction).save(transaction);

          // ✅ NUEVO: Vincular archivos si hay en CreateSaleOrderWithMediaDto
          const dtoWithMedia = dto as CreateSaleOrderWithMediaDto;
          if (dtoWithMedia.mediaIds && dtoWithMedia.mediaIds.length > 0) {
            for (const mediaId of dtoWithMedia.mediaIds) {
              const media = await this.mediaRepository.findOne({
                where: { id: mediaId },
              });
              if (media) {
                media.entityType = 'sale_order';
                media.entityId = savedTransaction.id;
                await this.mediaRepository.save(media);
              }
            }
          }

          // Get seller information for notification
          const seller = await this.userRepo.findOne({
            where: { id: dto.userId },
            relations: ['person'],
          });

          const customerName = this.getCustomerName(customer);
          const sellerName = this.getSellerName(seller);

          // Emit event to notify admins
          this.eventEmitter.emit('sale-order.created', {
            transactionId: savedTransaction.id,
            customerId: dto.customerId,
            customerName,
            amount: dto.amount,
            sellerName,
          });

          console.log('[CreateSaleOrderService] Emitted sale-order.created event:', {
            transactionId: savedTransaction.id,
            documentNumber,
            customerId: dto.customerId,
            customerName,
            sellerName,
          });

          return savedTransaction;
        });
      } catch (error) {
        lastError = error as Error;

        // If it's a unique constraint error on documentNumber, retry with backoff
        if (
          error instanceof Error &&
          (error.message.includes('duplicate key') || error.message.includes('unique constraint'))
        ) {
          if (attempt < maxRetries) {
            const backoffMs = Math.pow(2, attempt) * 100; // 200ms, 400ms, 800ms, 1600ms, 3200ms
            console.warn(
              `[CreateSaleOrderService] Duplicate key on attempt ${attempt}/${maxRetries}. Retrying in ${backoffMs}ms...`,
              { documentNumber: (error as any).detail }
            );
            await new Promise(resolve => setTimeout(resolve, backoffMs));
            continue;
          } else {
            console.error(
              `[CreateSaleOrderService] Failed after ${maxRetries} attempts due to duplicate key`,
              error.message
            );
          }
        }

        // If not a duplicate key error, throw immediately
        throw error;
      }
    }

    throw lastError || new Error('Error al crear nota de venta después de múltiples intentos');
  }
}
