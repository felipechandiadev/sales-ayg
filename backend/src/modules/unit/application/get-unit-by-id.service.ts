import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

/**
 * GetUnitByIdService
 *
 * Use case: Retrieve a unit by its ID with relations.
 * Throws NotFoundException if unit not found.
 *
 * @implements execute
 */
@Injectable()
export class GetUnitByIdService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
  ) {}

  async execute(id: string): Promise<Unit> {
    const unit = await this.unitRepo.findOne({
      where: { id } as any,
      relations: ['baseUnit', 'derivedUnits'],
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    return unit;
  }
}
