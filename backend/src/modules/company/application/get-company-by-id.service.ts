import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../domain/company.entity';

@Injectable()
export class GetCompanyByIdService {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
  ) {}

  async execute(id: string) {
    const company = await this.repo.findOne({ where: { id } as any });
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }
}
