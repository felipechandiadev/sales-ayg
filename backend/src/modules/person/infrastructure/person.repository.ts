import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOneOptions } from 'typeorm';
import { Person, PersonType } from '../domain/person.entity';
import { RegionEnum } from '@shared/enums/regions.enum';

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
    return this.repo.find({ where: { type: type as PersonType } });
  }

  async findByRegion(region: string): Promise<Person[]> {
    return this.repo.find({ where: { region: region as RegionEnum } });
  }

  async findActive(): Promise<Person[]> {
    return this.repo.find({ where: { deletedAt: IsNull() } });
  }

  create(person: Partial<Person>): Person {
    return this.repo.create(person);
  }

  async save(person: Person): Promise<Person> {
    return this.repo.save(person);
  }

  async findOne(options: FindOneOptions<Person>): Promise<Person | null> {
    return this.repo.findOne(options);
  }
}
