import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Person } from '../domain/person.entity';
import { CreatePersonDto } from './dto/create-person.dto';
import { UpdatePersonDto } from './dto/update-person.dto';

@Injectable()
export class PersonWriteService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async create(data: CreatePersonDto | Partial<Person>): Promise<Person> {
    const ent = this.repo.create(data as DeepPartial<Person>);
    return this.repo.save(ent) as unknown as Promise<Person>;
  }

  async update(id: string, data: UpdatePersonDto | Partial<Person>): Promise<Person> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new Error('Person not found');
    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
