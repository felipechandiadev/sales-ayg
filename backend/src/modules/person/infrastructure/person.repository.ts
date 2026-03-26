import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';

@Injectable()
export class PersonRepository {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async findByDocument(documentNumber: string): Promise<Person | null> {
    return this.repo.findOne({ where: { documentNumber } });
  }

  async findByType(type: 'NATURAL' | 'COMPANY'): Promise<Person[]> {
    return this.repo.find({ where: { type: type as any } });
  }

  async findByRegion(region: string): Promise<Person[]> {
    return this.repo.find({ where: { region: region as any } });
  }

  async findActive(): Promise<Person[]> {
    return this.repo.find({ where: { deletedAt: null as any } });
  }

  create(person: Partial<Person>): Person {
    return this.repo.create(person);
  }

  async save(person: Person): Promise<Person> {
    return this.repo.save(person);
  }

  async findOne(options: any): Promise<Person | null> {
    return this.repo.findOne(options);
  }
}
