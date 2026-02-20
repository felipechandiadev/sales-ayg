import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './domain/customer.entity';
import { CustomerService } from './application/customer.service';
import { CustomerController } from './presentation/customer.controller';
import { CustomerRepository } from './infrastructure/customer.repository';
import { PersonModule } from '../person/person.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [TypeOrmModule.forFeature([Customer]), PersonModule, UserModule],
  controllers: [CustomerController],
  providers: [CustomerService, CustomerRepository],
  exports: [CustomerService, CustomerRepository],
})
export class CustomerModule {}
