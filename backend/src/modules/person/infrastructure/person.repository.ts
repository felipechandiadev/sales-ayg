import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';

@Injectable()
export class PersonRepository extends Repository<Person> {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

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
}
