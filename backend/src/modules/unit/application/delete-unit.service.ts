import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';
import { GetUnitByIdService } from './get-unit-by-id.service';

/**
 * DeleteUnitService
 *
 * Use case: Delete a measurement unit.
 *
 * @implements execute
 */
@Injectable()
export class DeleteUnitService {
  constructor(
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
    private readonly getUnitByIdService: GetUnitByIdService,
  ) {}

  async execute(id: string): Promise<void> {
    await this.getUnitByIdService.execute(id);
    await this.unitRepo.delete(id);
  }
}
