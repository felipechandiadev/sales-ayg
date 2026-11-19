import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CommissionChange } from '../domain/commission-change.entity';
import { CommissionType } from '../domain/seller.entity';
import { User } from '../../user/domain/user.entity';

export interface CommissionHistoryItem {
  date: string;
  oldCommission: number;
  newCommission: number;
  /** Solo presentes cuando el tipo cambió. */
  oldCommissionType?: CommissionType;
  newCommissionType?: CommissionType;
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

    for (const change of changes) {
      const typeChanged = change.oldType !== change.newType;
      const item: CommissionHistoryItem = {
        date: change.changedAt.toISOString(),
        oldCommission: change.oldPercentage,
        newCommission: change.newPercentage,
        ...(typeChanged ? { oldCommissionType: change.oldType, newCommissionType: change.newType } : {}),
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
