import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './domain/customer.entity';
import { User } from '../user/domain/user.entity';
import { Seller } from '../seller/domain/seller.entity';
import { CustomerController } from './presentation/customer.controller';
import { CustomerRepository } from './infrastructure/customer.repository';
import { CreateCustomerService } from './application/create-customer.service';
import { UpdateCustomerService } from './application/update-customer.service';
import { DeleteCustomerService } from './application/delete-customer.service';
import { ListCustomersService } from './application/list-customers.service';
import { GetCustomerByIdService } from './application/get-customer-by-id.service';
import { UpdateCustomerBalanceService } from './application/update-customer-balance.service';
import { CheckCreditAvailabilityService } from './application/check-credit-availability.service';
import { GetStatementService } from './application/get-statement.service';
import { ListCustomersBySellerService } from './application/list-customers-by-seller.service';
import { GetCustomerSummaryService } from './application/get-customer-summary.service';
import { DebtCommitment } from '../transaction/domain/debt-commitment.entity';
import { Transaction } from '../transaction/domain/transaction.entity';
import { PersonModule } from '../person/person.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [TypeOrmModule.forFeature([Customer, User, Seller, DebtCommitment, Transaction]), PersonModule, UserModule],
  controllers: [CustomerController],
  providers: [
    CustomerRepository,
    CreateCustomerService,
    UpdateCustomerService,
    DeleteCustomerService,
    ListCustomersService,
    GetCustomerByIdService,
    UpdateCustomerBalanceService,
    CheckCreditAvailabilityService,
    GetStatementService,
    GetCustomerSummaryService,
    ListCustomersBySellerService,
  ],
  exports: [
    CreateCustomerService,
    UpdateCustomerService,
    DeleteCustomerService,
    ListCustomersService,
    GetCustomerByIdService,
    UpdateCustomerBalanceService,
    CheckCreditAvailabilityService,
    GetStatementService,
    ListCustomersBySellerService,
  ],
})
export class CustomerModule {}
