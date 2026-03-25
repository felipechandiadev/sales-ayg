import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../domain/company.entity';

@Injectable()
export class CompanyRepository extends Repository<Company> {
  constructor(
    @InjectRepository(Company)
    private readonly repo: Repository<Company>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByRut(rut: string): Promise<Company | null> {
    return this.repo.findOne({ where: { rut } });
  }

  async findByRazonSocial(razonSocial: string): Promise<Company | null> {
    return this.repo.findOne({ where: { razonSocial } });
  }

  async findActive(): Promise<Company[]> {
    return this.repo.find({
      where: { deletedAt: null as any },
      order: { razonSocial: 'ASC' },
    });
  }

  async findByEmail(emailCorporativo: string): Promise<Company | null> {
    return this.repo.findOne({ where: { emailCorporativo } });
  }
}
