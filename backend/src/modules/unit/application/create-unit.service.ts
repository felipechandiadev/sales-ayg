import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

/**
 * CreateUnitService
 *
 * Use case: Create a new measurement unit.
 *
 * @implements execute
 */
@Injectable()
export class CreateUnitService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
  ) {}

  async execute(data: Partial<Unit>): Promise<Unit> {
    const unit = this.unitRepo.create(data);
    return this.unitRepo.save(unit);
  }
}
