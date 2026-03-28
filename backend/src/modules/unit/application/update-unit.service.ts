import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';
import { GetUnitByIdService } from './get-unit-by-id.service';

/**
 * UpdateUnitService
 *
 * Use case: Update an existing measurement unit.
 *
 * @implements execute
 */
@Injectable()
export class UpdateUnitService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
    private readonly getUnitByIdService: GetUnitByIdService,
  ) {}

  async execute(id: string, data: Partial<Unit>): Promise<Unit> {
    const unit = await this.getUnitByIdService.execute(id);
    Object.assign(unit, data);
    return this.unitRepo.save(unit);
  }
}
