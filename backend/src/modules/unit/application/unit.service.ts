import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../domain/unit.entity';

@Injectable()
export class UnitService {
  constructor(
    @InjectRepository(Unit)
    private readonly repo: Repository<Unit>,
  ) {}

  create(data: Partial<Unit>) {
    const ent = this.repo.create(data as any);
    return this.repo.save(ent);
  }

  findAll() {
    return this.repo.find({ relations: ['baseUnit', 'derivedUnits'] });
  }

  findBase() {
    return this.repo.find({
      where: { isBase: true } as any,
      relations: ['baseUnit', 'derivedUnits'],
    });
  }

  findActive() {
    return this.repo.find({
      where: { active: true } as any,
      relations: ['baseUnit', 'derivedUnits'],
    });
  }

  async findOne(id: string) {
    const r = await this.repo.findOne({ where: { id } as any, relations: ['baseUnit', 'derivedUnits'] });
    if (!r) throw new NotFoundException('Unit not found');
    return r;
  }

  async update(id: string, data: Partial<Unit>) {
    const existing = await this.findOne(id);
    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
