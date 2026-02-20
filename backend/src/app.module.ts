import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Person } from './modules/person/domain/person.entity';
import { User } from './modules/user/domain/user.entity';
import { Company } from './modules/company/domain/company.entity';
import { Unit } from './modules/unit/domain/unit.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Product } from './modules/product/domain/product.entity';
import { Category } from './modules/category/domain/category.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';
import { PersonModule } from './modules/person/person.module';
import { UserModule } from './modules/user/user.module';
import { RegionsModule } from './modules/regions/regions.module';
import { CompanyModule } from './modules/company/company.module';
import { UnitModule } from './modules/unit/unit.module';
import { CustomerModule } from './modules/customer/customer.module';
import { ProductModule } from './modules/product/product.module';
import { CategoryModule } from './modules/category/category.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { AuthModule } from './modules/auth/auth.module';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'redbull90',
      database: 'sales-ayg',
      entities: [Person, User, Company, Unit, Customer, Product, Category, Transaction, DebtCommitment, Ledger],
      synchronize: true,
    }),
    SharedModule,
    PersonModule,
    UserModule,
    RegionsModule,
    CompanyModule,
    UnitModule,
    CustomerModule,
    ProductModule,
    CategoryModule,
    TransactionModule,
    AuthModule,
  ],
})
export class AppModule {}
