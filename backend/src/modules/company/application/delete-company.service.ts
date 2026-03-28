import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../domain/company.entity';
import { GetCompanyByIdService } from './get-company-by-id.service';

@Injectable()
export class DeleteCompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
    private readonly getCompanyByIdService: GetCompanyByIdService,
  ) {}

  async execute(id: string) {
    // Validate company exists before attempting delete
    await this.getCompanyByIdService.execute(id);
    return this.repo.delete(id);
  }
}
