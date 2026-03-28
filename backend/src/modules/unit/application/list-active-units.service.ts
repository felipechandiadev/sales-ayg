import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

/**
 * ListActiveUnitsService
 *
 * Use case: Retrieve active units (active=true).
 *
 * @implements execute
 */
@Injectable()
export class ListActiveUnitsService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
  ) {}

  async execute(): Promise<Unit[]> {
    return this.unitRepo.find({
      where: { active: true } as any,
      relations: ['baseUnit', 'derivedUnits'],
    });
  }
}
