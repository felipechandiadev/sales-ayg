import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';
import { CreatePersonDto } from './dto/create-person.dto';
import { UpdatePersonDto } from './dto/update-person.dto';

@Injectable()
export class PersonService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async create(data: CreatePersonDto | Partial<Person>): Promise<Person> {
    const ent = this.repo.create(data as any);
    return this.repo.save(ent) as unknown as Promise<Person>;
  }

  findAll(): Promise<Person[]> {
    return this.repo.find();
  }

  async findOne(id: string): Promise<Person> {
    const r = await this.repo.findOne({ where: { id } as any });
    if (!r) throw new NotFoundException('Person not found');
    return r;
  }

  async update(id: string, data: UpdatePersonDto | Partial<Person>): Promise<Person> {
    const existing = await this.findOne(id);
    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
