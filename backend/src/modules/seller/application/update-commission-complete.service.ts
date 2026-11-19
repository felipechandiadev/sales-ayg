import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller, CommissionType, CommissionHistoryEntry } from '../domain/seller.entity';
import { TimestampUtil } from '@shared/utils/date-time.util';
import { hasTypeChangeInMonth } from './commission-calculator.service';

/**
 * UpdateCommissionCompleteService
 *
 * Use case: Update seller commission (type and/or percentage) atomically.
 * Recommended for updates that change both commissionType and commissionPercentage.
 * Maintains audit history for tracking changes over time.
 * Timestamps are stored in Santiago, Chile timezone.
 *
 * @param sellerId - Seller UUID
 * @param commissionType - Optional new commission type (SALES | COLLECTION)
 * @param commissionPercentage - Optional new commission percentage
 * @returns Updated Seller entity with history entry
 *
 * @implements execute
 */
@Injectable()
export class UpdateCommissionCompleteService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    sellerId: string,
    commissionType?: CommissionType,
    commissionPercentage?: number,
  ): Promise<Seller> {
    // Validate input
    if (!commissionType && commissionPercentage === undefined) {
      throw new BadRequestException(
        'At least one of commissionType or commissionPercentage must be provided',
      );
    }

    if (commissionType && !Object.values(CommissionType).includes(commissionType)) {
      throw new BadRequestException(`Invalid commission type: ${commissionType}`);
    }

    if (commissionPercentage !== undefined) {
      if (commissionPercentage < 0 || commissionPercentage > 100) {
        throw new BadRequestException('Commission percentage must be between 0 and 100');
      }
    }

    const seller = await this.sellerRepository.findOne({
      where: { id: sellerId },
      relations: ['user'],
    });
    if (!seller) {
      throw new NotFoundException('Seller not found');
    }

    // Check if any change is needed
    // commissionPercentage es decimal: la base lo devuelve como texto ("1.50"), por eso se compara como número.
    const currentPercentage = Number(seller.commissionPercentage) || 0;
    const typeChanged = commissionType && seller.commissionType !== commissionType;
    const percentageChanged =
      commissionPercentage !== undefined && currentPercentage !== commissionPercentage;

    if (!typeChanged && !percentageChanged) {
      return seller;
    }

    // Un cambio de tipo por mes: aquí está la regla real; la pantalla solo la anticipa.
    if (typeChanged && hasTypeChangeInMonth(seller.commissionHistory)) {
      throw new BadRequestException(
        'El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje.',
      );
    }

    // Initialize history if not present
    seller.commissionHistory = seller.commissionHistory || [];

    // Record changes in single history entry
    const entry: CommissionHistoryEntry = {
      date: TimestampUtil.now(),
      oldCommissionType: typeChanged ? seller.commissionType : undefined,
      newCommissionType: typeChanged ? commissionType : undefined,
      oldCommission: currentPercentage,
      newCommission: commissionPercentage ?? currentPercentage,
    };

    seller.commissionHistory.push(entry);

    // Apply changes
    if (typeChanged) {
      seller.commissionType = commissionType!;
    }
    if (percentageChanged) {
      seller.commissionPercentage = commissionPercentage!;
    }

    const saved = await this.sellerRepository.save(seller);

    // Emit event for notification (fire-and-forget)
    if (seller.user?.id) {
      const sellerName = seller.user.person
        ? `${(seller.user.person as any).firstName ?? ''} ${(seller.user.person as any).lastName ?? ''}`.trim()
        : seller.user.userName ?? 'Vendedor';

      this.eventEmitter.emit('seller.commission-updated', {
        userId: seller.user.id,
        sellerId: seller.id,
        sellerName,
        oldCommissionType: entry.oldCommissionType,
        newCommissionType: entry.newCommissionType,
        oldCommissionPercentage: entry.oldCommission,
        newCommissionPercentage: entry.newCommission,
      });
    }

    return saved;
  }
}
