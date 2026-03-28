import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

/**
 * ListBaseUnitsService
 *
 * Use case: Retrieve base units (isBase=true).
 *
 * @implements execute
 */
@Injectable()
export class ListBaseUnitsService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
  ) {}

  async execute(): Promise<Unit[]> {
    return this.unitRepo.find({
      where: { isBase: true } as any,
      relations: ['baseUnit', 'derivedUnits'],
    });
  }
}
