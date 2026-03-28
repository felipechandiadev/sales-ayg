import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';

@Injectable()
export class GetPersonByIdService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async execute(id: string): Promise<Person> {
    const person = await this.repo.findOne({ where: { id } as any });
    if (!person) throw new NotFoundException('Person not found');
    return person;
  }
}
