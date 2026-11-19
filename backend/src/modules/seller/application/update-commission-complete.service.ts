import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, In } from 'typeorm';
import { Seller, CommissionType } from '../domain/seller.entity';
import { CommissionChange } from '../domain/commission-change.entity';
import { CommissionPlan } from '../domain/commission-plan.entity';
import { hasTypeChangeInMonth } from './commission-calculator.service';

export interface UpdateCommissionInput {
  commissionType?: CommissionType;
  commissionPercentage?: number;
  /** Plan escalonado: un id lo asigna, null lo quita y undefined no lo toca. */
  commissionPlanId?: string | null;
  /** Motivo del cambio; queda en el historial. */
  reason: string;
  /** Administrador que hace el cambio. */
  changedByUserId: string;
}

/**
 * UpdateCommissionCompleteService
 *
 * Use case: cambiar el tipo y/o el porcentaje de comisión de un vendedor, de forma atómica.
 * Cada cambio queda registrado en commission_changes con autor y motivo, y rige desde ese momento:
 * el cálculo de comisiones usa la regla vigente en la fecha de cada documento.
 * El tipo solo puede cambiarse una vez por mes calendario (hora de Santiago).
 */
@Injectable()
export class UpdateCommissionCompleteService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(sellerId: string, input: UpdateCommissionInput): Promise<Seller> {
    const { commissionType, commissionPercentage, commissionPlanId, reason, changedByUserId } = input;

    if (!commissionType && commissionPercentage === undefined && commissionPlanId === undefined) {
      throw new BadRequestException('Indica el tipo, el porcentaje o el plan de comisión a cambiar');
    }
    if (commissionType && !Object.values(CommissionType).includes(commissionType)) {
      throw new BadRequestException(`Invalid commission type: ${commissionType}`);
    }
    if (commissionPercentage !== undefined && (commissionPercentage < 0 || commissionPercentage > 100)) {
      throw new BadRequestException('Commission percentage must be between 0 and 100');
    }
    const trimmedReason = reason?.trim();
    if (!trimmedReason || trimmedReason.length < 3) {
      throw new BadRequestException('Debes indicar el motivo del cambio');
    }

    const outcome = await this.dataSource.transaction(async (manager) => {
      // Bloqueo para que dos cambios simultáneos no se pisen ni salten la regla mensual.
      const locked = await manager
        .getRepository(Seller)
        .createQueryBuilder('s')
        .setLock('pessimistic_write')
        .where('s.id = :sellerId', { sellerId })
        .getOne();
      if (!locked) throw new NotFoundException('Seller not found');

      const seller = await manager.getRepository(Seller).findOne({
        where: { id: sellerId },
        relations: ['user', 'user.person'],
      });
      if (!seller) throw new NotFoundException('Seller not found');

      // commissionPercentage es decimal: la base lo devuelve como texto ("1.50"), por eso se compara como número.
      const currentPercentage = Number(seller.commissionPercentage) || 0;
      const currentType = seller.commissionType;
      const typeChanged = !!commissionType && currentType !== commissionType;
      const percentageChanged = commissionPercentage !== undefined && currentPercentage !== commissionPercentage;
      const currentPlanId = seller.commissionPlanId ?? null;
      const planChanged = commissionPlanId !== undefined && commissionPlanId !== currentPlanId;
      if (!typeChanged && !percentageChanged && !planChanged) return { seller, change: null, planNames: {} };

      if (planChanged && commissionPlanId) {
        const exists = await manager.getRepository(CommissionPlan).exist({ where: { id: commissionPlanId } });
        if (!exists) throw new NotFoundException('El plan de comisión no existe');
      }

      if (typeChanged) {
        const previous = await manager.getRepository(CommissionChange).find({ where: { sellerId } });
        if (hasTypeChangeInMonth(previous)) {
          throw new BadRequestException(
            'El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje.',
          );
        }
      }

      const change = await manager.getRepository(CommissionChange).save(
        manager.getRepository(CommissionChange).create({
          sellerId,
          oldType: currentType,
          newType: typeChanged ? commissionType! : currentType,
          oldPercentage: currentPercentage,
          newPercentage: percentageChanged ? commissionPercentage! : currentPercentage,
          oldPlanId: currentPlanId,
          newPlanId: planChanged ? commissionPlanId ?? null : currentPlanId,
          changedByUserId,
          reason: trimmedReason,
        }),
      );

      if (typeChanged) seller.commissionType = commissionType!;
      if (percentageChanged) seller.commissionPercentage = commissionPercentage!;
      if (planChanged) {
        seller.commissionPlanId = commissionPlanId ?? null;
        seller.commissionPlan = null;
      }
      const saved = await manager.getRepository(Seller).save(seller);

      const planIds = [change.oldPlanId, change.newPlanId].filter((id): id is string => !!id);
      const planRows = planIds.length ? await manager.getRepository(CommissionPlan).find({ where: { id: In(planIds) } }) : [];
      const planNames = Object.fromEntries(planRows.map((p) => [p.id, p.name]));
      return { seller: saved, change, planNames };
    });

    const { seller, change, planNames } = outcome;
    if (change && seller.user?.id) {
      const person = seller.user.person;
      const sellerName = person
        ? `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim()
        : seller.user.userName ?? 'Vendedor';
      const typeChanged = change.oldType !== change.newType;

      // Fire-and-forget: el aviso al vendedor no debe bloquear ni deshacer el cambio.
      this.eventEmitter.emit('seller.commission-updated', {
        userId: seller.user.id,
        sellerId: seller.id,
        sellerName,
        oldCommissionType: typeChanged ? change.oldType : undefined,
        newCommissionType: typeChanged ? change.newType : undefined,
        oldCommissionPercentage: change.oldPercentage,
        newCommissionPercentage: change.newPercentage,
        ...(change.oldPlanId !== change.newPlanId
          ? {
              oldPlanName: change.oldPlanId ? planNames[change.oldPlanId] : undefined,
              newPlanName: change.newPlanId ? planNames[change.newPlanId] : undefined,
              planChanged: true,
            }
          : {}),
      });
    }

    return seller;
  }
}
