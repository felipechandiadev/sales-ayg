import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../domain/company.entity';

@Injectable()
export class CreateCompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
  ) {}

  async execute(data: Partial<Company>) {
    const company = this.repo.create(data as any);
    return this.repo.save(company);
  }
}
