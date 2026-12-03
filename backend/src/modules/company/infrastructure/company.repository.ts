import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, FindOneOptions } from 'typeorm';
import { Company } from '../domain/company.entity';

@Injectable()
export class CompanyRepository {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
  ) {}

  async findByRut(rut: string): Promise<Company | null> {
    return this.repo.findOne({ where: { rut } });
  }

  async findByRazonSocial(razonSocial: string): Promise<Company | null> {
    return this.repo.findOne({ where: { razonSocial } });
  }

  async findActive(): Promise<Company[]> {
    return this.repo.find({
      where: { deletedAt: IsNull() },
      order: { razonSocial: 'ASC' },
    });
  }

  async findByEmail(emailCorporativo: string): Promise<Company | null> {
    return this.repo.findOne({ where: { emailCorporativo } });
  }

  create(company: Partial<Company>): Company {
    return this.repo.create(company);
  }

  async save(company: Company): Promise<Company> {
    return this.repo.save(company);
  }

  async findOne(options: FindOneOptions<Company>): Promise<Company | null> {
    return this.repo.findOne(options);
  }
}
