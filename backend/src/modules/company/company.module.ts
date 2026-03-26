import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from './domain/company.entity';
import { CompanyAccount } from './domain/company-account.entity';
import { CompanyService } from './application/company.service';
import { CompanyAccountService } from './application/company-account.service';
import { CompanyRepository } from './infrastructure/company.repository';
import { CompanyAccountRepository } from './infrastructure/company-account.repository';
import { CompanyController } from './presentation/company.controller';
import { CompanyAccountController } from './presentation/company-account.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Company, CompanyAccount])],
  controllers: [CompanyController, CompanyAccountController],
  providers: [
    CompanyService,
    CompanyRepository,
    CompanyAccountService,
    CompanyAccountRepository,
  ],
  exports: [
    CompanyService,
    CompanyRepository,
    CompanyAccountService,
    CompanyAccountRepository,
  ],
})
export class CompanyModule {}
