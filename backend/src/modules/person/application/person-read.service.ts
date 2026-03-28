import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';

@Injectable()
export class PersonReadService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  findAll(): Promise<Person[]> {
    return this.repo.find();
  }

  async findOne(id: string): Promise<Person> {
    const r = await this.repo.findOne({ where: { id } as any });
    if (!r) throw new NotFoundException('Person not found');
    return r;
  }
}
