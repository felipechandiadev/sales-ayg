import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CommissionPlan, CommissionTier } from '../domain/commission-plan.entity';
import { Seller } from '../domain/seller.entity';
import { computeTiered, validateTiers } from './commission-plan';
import { PreviewPlanDto, SavePlanDto } from './dto/commission-plan.dto';

export interface CommissionPlanView {
  id: string;
  name: string;
  description: string | null;
  bonusAmount: number;
  tiers: Array<{ fromPercent: number; percentage: number }>;
  /** Vendedores que tienen asignado el plan. */
  sellersCount: number;
}

/** Alta, edición, baja y simulación de planes de comisión escalonados. */
@Injectable()
export class CommissionPlanService {
  constructor(private readonly dataSource: DataSource) {}

  async list(): Promise<CommissionPlanView[]> {
    const plans = await this.dataSource.getRepository(CommissionPlan).find({ relations: ['tiers'], order: { name: 'ASC' } });
    const counts = await this.dataSource
      .getRepository(Seller)
      .createQueryBuilder('s')
      .select('s.commissionPlanId', 'planId')
      .addSelect('COUNT(*)', 'total')
      .where('s.commissionPlanId IS NOT NULL')
      .groupBy('s.commissionPlanId')
      .getRawMany<{ planId: string; total: string }>();
    const countOf = new Map(counts.map((c) => [c.planId, Number(c.total)]));
    return plans.map((p) => this.view(p, countOf.get(p.id) ?? 0));
  }

  async create(dto: SavePlanDto): Promise<CommissionPlanView> {
    this.assertValid(dto);
    await this.assertNameFree(dto.name.trim());
    const repo = this.dataSource.getRepository(CommissionPlan);
    const saved = await repo.save(
      repo.create({
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        bonusAmount: dto.bonusAmount,
        tiers: dto.tiers.map((t) => Object.assign(new CommissionTier(), { fromPercent: t.fromPercent, percentage: t.percentage })),
      }),
    );
    return this.view(saved, 0);
  }

  /** Reemplaza nombre, bono y tramos. Los vendedores con el plan lo usan con los valores nuevos desde ya. */
  async update(id: string, dto: SavePlanDto): Promise<CommissionPlanView> {
    this.assertValid(dto);
    const name = dto.name.trim();
    const updated = await this.dataSource.transaction(async (manager) => {
      const plan = await manager.getRepository(CommissionPlan).findOne({ where: { id }, relations: ['tiers'] });
      if (!plan) throw new NotFoundException('Plan no encontrado');
      if (name.toLowerCase() !== plan.name.toLowerCase()) await this.assertNameFree(name, manager.getRepository(CommissionPlan));

      await manager.getRepository(CommissionTier).delete({ planId: id });
      plan.name = name;
      plan.description = dto.description?.trim() || null;
      plan.bonusAmount = dto.bonusAmount;
      plan.tiers = dto.tiers.map((t) => Object.assign(new CommissionTier(), { planId: id, fromPercent: t.fromPercent, percentage: t.percentage }));
      return manager.getRepository(CommissionPlan).save(plan);
    });
    const sellersCount = await this.dataSource.getRepository(Seller).count({ where: { commissionPlanId: id } });
    return this.view(updated, sellersCount);
  }

  async remove(id: string): Promise<void> {
    const repo = this.dataSource.getRepository(CommissionPlan);
    if (!(await repo.exist({ where: { id } }))) throw new NotFoundException('Plan no encontrado');
    const sellersCount = await this.dataSource.getRepository(Seller).count({ where: { commissionPlanId: id } });
    if (sellersCount > 0) {
      throw new ConflictException(`El plan está asignado a ${sellersCount} vendedor(es). Cámbiales el plan antes de eliminarlo.`);
    }
    await repo.delete({ id });
  }

  /** Cuánto pagaría un plan (aún sin guardar) para una meta de ejemplo en distintos cumplimientos. */
  preview(dto: PreviewPlanDto): Array<{ attainmentPercent: number; base: number; amount: number; bonusApplied: boolean }> {
    const error = validateTiers(dto.tiers);
    if (error) throw new BadRequestException(error);
    const attainments = dto.attainments?.length ? dto.attainments : [50, 80, 100, 120];
    return attainments.map((attainment) => {
      const base = Math.round((dto.target * attainment) / 100);
      const result = computeTiered({ base, target: dto.target, tiers: dto.tiers, bonusAmount: dto.bonusAmount });
      return { attainmentPercent: attainment, base, amount: result.amount, bonusApplied: result.bonusApplied };
    });
  }

  private assertValid(dto: SavePlanDto): void {
    const error = validateTiers(dto.tiers);
    if (error) throw new BadRequestException(error);
  }

  private async assertNameFree(name: string, repo = this.dataSource.getRepository(CommissionPlan)): Promise<void> {
    const taken = await repo
      .createQueryBuilder('p')
      .where('LOWER(p.name) = LOWER(:name)', { name })
      .getExists();
    if (taken) throw new ConflictException('Ya existe un plan con ese nombre');
  }

  private view(plan: CommissionPlan, sellersCount: number): CommissionPlanView {
    return {
      id: plan.id,
      name: plan.name,
      description: plan.description ?? null,
      bonusAmount: plan.bonusAmount,
      tiers: [...plan.tiers]
        .map((t) => ({ fromPercent: Number(t.fromPercent), percentage: Number(t.percentage) }))
        .sort((a, b) => a.fromPercent - b.fromPercent),
      sellersCount,
    };
  }
}
