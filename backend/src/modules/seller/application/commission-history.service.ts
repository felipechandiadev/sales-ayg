import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CommissionChange } from '../domain/commission-change.entity';
import { CommissionType } from '../domain/seller.entity';
import { CommissionPlan } from '../domain/commission-plan.entity';
import { User } from '../../user/domain/user.entity';

export interface CommissionHistoryItem {
  date: string;
  oldCommission: number;
  newCommission: number;
  /** Solo presentes cuando el tipo cambió. */
  oldCommissionType?: CommissionType;
  newCommissionType?: CommissionType;
  /** Solo presentes cuando cambió el plan; null = sin plan. */
  oldPlanName?: string | null;
  newPlanName?: string | null;
  reason: string | null;
  changedByUserId: string | null;
  changedByName: string | null;
}

/** Historial de cambios de comisión de los vendedores, del más reciente al más antiguo. */
@Injectable()
export class CommissionHistoryService {
  constructor(private readonly dataSource: DataSource) {}

  async forSellers(sellerIds: string[]): Promise<Map<string, CommissionHistoryItem[]>> {
    const result = new Map<string, CommissionHistoryItem[]>();
    if (sellerIds.length === 0) return result;

    const changes = await this.dataSource.getRepository(CommissionChange).find({
      where: { sellerId: In(sellerIds) },
      order: { changedAt: 'DESC' },
    });

    const authorIds = [...new Set(changes.map((c) => c.changedByUserId).filter((id): id is string => !!id))];
    const authors = authorIds.length
      ? await this.dataSource.getRepository(User).find({ where: { id: In(authorIds) }, relations: ['person'], withDeleted: true })
      : [];
    const nameOf = new Map(
      authors.map((u) => {
        const person = u.person;
        const full = person ? `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim() : '';
        return [u.id, full || u.userName];
      }),
    );

    const planIds = [...new Set(changes.flatMap((c) => [c.oldPlanId, c.newPlanId]).filter((id): id is string => !!id))];
    const planRows = planIds.length ? await this.dataSource.getRepository(CommissionPlan).find({ where: { id: In(planIds) } }) : [];
    const planName = new Map(planRows.map((p) => [p.id, p.name]));

    for (const change of changes) {
      const planChanged = (change.oldPlanId ?? null) !== (change.newPlanId ?? null);
      const typeChanged = change.oldType !== change.newType;
      const item: CommissionHistoryItem = {
        date: change.changedAt.toISOString(),
        oldCommission: change.oldPercentage,
        newCommission: change.newPercentage,
        ...(typeChanged ? { oldCommissionType: change.oldType, newCommissionType: change.newType } : {}),
        ...(planChanged
          ? {
              oldPlanName: change.oldPlanId ? planName.get(change.oldPlanId) ?? 'Plan eliminado' : null,
              newPlanName: change.newPlanId ? planName.get(change.newPlanId) ?? 'Plan eliminado' : null,
            }
          : {}),
        reason: change.reason ?? null,
        changedByUserId: change.changedByUserId ?? null,
        changedByName: change.changedByUserId ? nameOf.get(change.changedByUserId) ?? null : null,
      };
      const list = result.get(change.sellerId) ?? [];
      list.push(item);
      result.set(change.sellerId, list);
    }
    return result;
  }
}
