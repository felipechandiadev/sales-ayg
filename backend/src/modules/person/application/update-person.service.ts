import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../domain/person.entity';
import { UpdatePersonDto } from './dto/update-person.dto';
import { GetPersonByIdService } from './get-person-by-id.service';

@Injectable()
export class UpdatePersonService {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
    private readonly getPersonByIdService: GetPersonByIdService,
  ) {}

  async execute(id: string, data: UpdatePersonDto): Promise<Person> {
    const existing = await this.getPersonByIdService.execute(id);
    Object.assign(existing, data);
    return this.repo.save(existing);
  }
}
