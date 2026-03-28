import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from './domain/company.entity';
import { CompanyAccount } from './domain/company-account.entity';
import { CompanyAccountService } from './application/company-account.service';
import { CompanyRepository } from './infrastructure/company.repository';
import { CompanyAccountRepository } from './infrastructure/company-account.repository';
import { CompanyController } from './presentation/company.controller';
import { CompanyAccountController } from './presentation/company-account.controller';
import { CreateCompanyService } from './application/create-company.service';
import { UpdateCompanyService } from './application/update-company.service';
import { DeleteCompanyService } from './application/delete-company.service';
import { ListCompaniesService } from './application/list-companies.service';
import { GetCompanyByIdService } from './application/get-company-by-id.service';

@Module({
  imports: [TypeOrmModule.forFeature([Company, CompanyAccount])],
  controllers: [CompanyController, CompanyAccountController],
  providers: [
    CompanyRepository,
    CreateCompanyService,
    UpdateCompanyService,
    DeleteCompanyService,
    ListCompaniesService,
    GetCompanyByIdService,
    CompanyAccountService,
    CompanyAccountRepository,
  ],
  exports: [
    CreateCompanyService,
    UpdateCompanyService,
    DeleteCompanyService,
    ListCompaniesService,
    GetCompanyByIdService,
    CompanyAccountService,
    CompanyAccountRepository,
  ],
})
export class CompanyModule {}
