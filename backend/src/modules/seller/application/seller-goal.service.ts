import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Seller } from '../domain/seller.entity';
import { SellerGoal } from '../domain/seller-goal.entity';
import { GoalProgress, GoalProgressService, assertPeriod, currentPeriod } from './goal-progress.service';
import { GoalMilestoneService } from './goal-milestone.service';
import { BulkGoalsDto, CopyGoalsDto, GoalItemDto, UpsertGoalDto } from './dto/seller-goal.dto';

export interface SellerGoalsView {
  sellerId: string;
  sellerName: string;
  goals: GoalProgress[];
}

/** Nombre para mostrar de un vendedor. */
export function sellerDisplayName(seller: Seller): string {
  const person = seller.user?.person;
  const full = person ? `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim() : '';
  return full || seller.user?.userName || 'Sin nombre';
}

/**
 * SellerGoalService
 *
 * Alta, edición y consulta de metas mensuales por vendedor. Solo se pueden crear, cambiar o borrar metas del
 * mes en curso o futuras: modificar un mes cerrado reescribiría su evaluación.
 */
@Injectable()
export class SellerGoalService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly progress: GoalProgressService,
    private readonly milestones: GoalMilestoneService,
  ) {}

  /** Todos los vendedores con las metas del mes y su avance (los que no tienen metas aparecen vacíos). */
  async listForPeriod(periodInput: unknown): Promise<{ period: string; sellers: SellerGoalsView[] }> {
    const period = assertPeriod(periodInput);
    const sellers = await this.dataSource
      .getRepository(Seller)
      .find({ relations: ['user', 'user.person'] });
    const goals = await this.dataSource.getRepository(SellerGoal).find({ where: { period } });
    const progress = await this.progress.progressFor(goals);

    const views = sellers
      .map((seller) => ({
        sellerId: seller.id,
        sellerName: sellerDisplayName(seller),
        goals: progress.filter((p) => p.sellerId === seller.id).sort((a, b) => a.metric.localeCompare(b.metric)),
      }))
      .sort((a, b) => a.sellerName.localeCompare(b.sellerName, 'es'));
    return { period, sellers: views };
  }

  /** Metas de un vendedor en un mes. */
  async listForSeller(sellerId: string, periodInput: unknown): Promise<{ period: string; goals: GoalProgress[] }> {
    const period = assertPeriod(periodInput);
    const goals = await this.dataSource.getRepository(SellerGoal).find({ where: { sellerId, period } });
    const progress = await this.progress.progressFor(goals);
    return { period, goals: progress.sort((a, b) => a.metric.localeCompare(b.metric)) };
  }

  /** Metas del vendedor autenticado en un mes. */
  async listForUser(userId: string, periodInput: unknown): Promise<{ period: string; goals: GoalProgress[] }> {
    const seller = await this.dataSource.getRepository(Seller).findOne({ where: { user: { id: userId } } });
    if (!seller) throw new NotFoundException('No tienes un perfil de vendedor');
    return this.listForSeller(seller.id, periodInput);
  }

  async upsert(dto: UpsertGoalDto, adminUserId: string): Promise<GoalProgress> {
    const goal = await this.save(dto.period, [dto], adminUserId).then((saved) => saved[0]);
    await this.milestones.resync([goal]);
    return (await this.progress.progressFor([goal]))[0];
  }

  async bulk(dto: BulkGoalsDto, adminUserId: string): Promise<GoalProgress[]> {
    const seen = new Set<string>();
    for (const g of dto.goals) {
      const key = `${g.sellerId}:${g.metric}`;
      if (seen.has(key)) throw new BadRequestException('Hay metas repetidas para el mismo vendedor y métrica');
      seen.add(key);
    }
    const saved = await this.save(dto.period, dto.goals, adminUserId);
    await this.milestones.resync(saved);
    return this.progress.progressFor(saved);
  }

  /** Copia las metas de un mes a otro, sin pisar las que el mes destino ya tenga. */
  async copy(dto: CopyGoalsDto, adminUserId: string): Promise<{ created: number }> {
    this.assertEditable(dto.toPeriod);
    if (dto.fromPeriod === dto.toPeriod) throw new BadRequestException('El mes de origen y el de destino son el mismo');

    const repo = this.dataSource.getRepository(SellerGoal);
    const source = await repo.find({ where: { period: dto.fromPeriod } });
    const existing = await repo.find({ where: { period: dto.toPeriod } });
    const taken = new Set(existing.map((g) => `${g.sellerId}:${g.metric}`));
    const missing = source.filter((g) => !taken.has(`${g.sellerId}:${g.metric}`));
    if (missing.length === 0) return { created: 0 };

    const created = await repo.save(
      missing.map((g) =>
        repo.create({
          sellerId: g.sellerId,
          period: dto.toPeriod,
          metric: g.metric,
          targetAmount: g.targetAmount,
          updatedByUserId: adminUserId,
        }),
      ),
    );
    await this.milestones.resync(created);
    return { created: created.length };
  }

  async remove(id: string): Promise<void> {
    const repo = this.dataSource.getRepository(SellerGoal);
    const goal = await repo.findOne({ where: { id } });
    if (!goal) throw new NotFoundException('Meta no encontrada');
    this.assertEditable(goal.period);
    await repo.delete({ id });
  }

  private assertEditable(period: string): void {
    assertPeriod(period);
    if (period < currentPeriod()) {
      throw new BadRequestException('No se pueden modificar metas de meses anteriores');
    }
  }

  private async save(period: string, items: GoalItemDto[], adminUserId: string): Promise<SellerGoal[]> {
    this.assertEditable(period);
    return this.dataSource.transaction(async (manager) => {
      const sellerIds = [...new Set(items.map((i) => i.sellerId))];
      const found = await manager.getRepository(Seller).createQueryBuilder('s').where('s.id IN (:...sellerIds)', { sellerIds }).getCount();
      if (found !== sellerIds.length) throw new NotFoundException('Algún vendedor no existe');

      const repo = manager.getRepository(SellerGoal);
      const saved: SellerGoal[] = [];
      for (const item of items) {
        const existing = await repo.findOne({ where: { sellerId: item.sellerId, period, metric: item.metric } });
        const goal = existing ?? repo.create({ sellerId: item.sellerId, period, metric: item.metric });
        goal.targetAmount = item.targetAmount;
        goal.updatedByUserId = adminUserId;
        saved.push(await repo.save(goal));
      }
      return saved;
    });
  }
}
