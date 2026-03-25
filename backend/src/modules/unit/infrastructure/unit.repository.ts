import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

@Injectable()
export class UnitRepository extends Repository<Unit> {
  constructor(
    @InjectRepository(Unit)
    private readonly repo: Repository<Unit>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findBySymbol(symbol: string): Promise<Unit | null> {
    return this.repo.findOne({ where: { symbol } });
  }

  async findByDimension(dimension: 'MASS' | 'VOLUME' | 'COUNT'): Promise<Unit[]> {
    return this.repo.find({
      where: { dimension: dimension as any },
      order: { name: 'ASC' },
    });
  }

  async findActive(): Promise<Unit[]> {
    return this.repo.find({
      where: { deletedAt: null as any },
      order: { name: 'ASC' },
    });
  }

  async findCommonUnits(): Promise<Unit[]> {
    return this.repo.find({
      where: { isBase: true as any, deletedAt: null as any },
      order: { name: 'ASC' },
    });
  }
}
