import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../domain/company.entity';
import { GetCompanyByIdService } from './get-company-by-id.service';

@Injectable()
export class UpdateCompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
    private readonly getCompanyByIdService: GetCompanyByIdService,
  ) {}

  async execute(id: string, data: Partial<Company>) {
    const existing = await this.getCompanyByIdService.execute(id);
    Object.assign(existing, data);
    return this.repo.save(existing);
  }
}
