import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';
import { CreatePersonDto } from './dto/create-person.dto';

@Injectable()
export class CreatePersonService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async execute(data: CreatePersonDto): Promise<Person> {
    const person = this.repo.create(data as any);
    return this.repo.save(person) as unknown as Promise<Person>;
  }
}
