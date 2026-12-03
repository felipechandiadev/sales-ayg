import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOneOptions } from 'typeorm';
import { Unit, UnitDimension } from '../domain/unit.entity';

@Injectable()
export class UnitRepository {
  constructor(
    @InjectRepository(Unit)
    private readonly repo: Repository<Unit>,
  ) {}

  async findBySymbol(symbol: string): Promise<Unit | null> {
    return this.repo.findOne({ where: { symbol } });
  }

  async findByDimension(dimension: 'MASS' | 'VOLUME' | 'COUNT'): Promise<Unit[]> {
    return this.repo.find({
      where: { dimension: dimension as UnitDimension },
      order: { name: 'ASC' },
    });
  }

  async findActive(): Promise<Unit[]> {
    return this.repo.find({
      where: { deletedAt: IsNull() },
      order: { name: 'ASC' },
    });
  }

  async findCommonUnits(): Promise<Unit[]> {
    return this.repo.find({
      where: { isBase: true, deletedAt: IsNull() },
      order: { name: 'ASC' },
    });
  }

  create(unit: Partial<Unit>): Unit {
    return this.repo.create(unit);
  }

  async save(unit: Unit): Promise<Unit> {
    return this.repo.save(unit);
  }

  async findOne(options: FindOneOptions<Unit>): Promise<Unit | null> {
    return this.repo.findOne(options);
  }
}
