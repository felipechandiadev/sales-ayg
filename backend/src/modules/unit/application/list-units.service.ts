import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

/**
 * ListUnitsService
 *
 * Use case: Retrieve all measurement units with relations.
 *
 * @implements execute
 */
@Injectable()
export class ListUnitsService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
  ) {}

  async execute(): Promise<Unit[]> {
    return this.unitRepo.find({ relations: ['baseUnit', 'derivedUnits'] });
  }
}
