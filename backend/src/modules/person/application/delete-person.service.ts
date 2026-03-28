import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';
import { GetPersonByIdService } from './get-person-by-id.service';

@Injectable()
export class DeletePersonService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
    private readonly getPersonByIdService: GetPersonByIdService,
  ) {}

  async execute(id: string) {
    // Validate person exists before attempting delete
    await this.getPersonByIdService.execute(id);
    return this.repo.delete(id);
  }
}
