import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { CustomerReadService } from './customer-read.service';
import { CustomerWriteService } from './customer-write.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerService {
  constructor(
    private readonly read: CustomerReadService,
    private readonly write: CustomerWriteService,
  ) {}

  createCustomer(data: CreateCustomerDto) {
    return this.write.createCustomer(data);
  }

  findAll(params?: Record<string, any>) {
    return this.read.findAll(params);
  }

  findOne(id: string) {
    return this.read.findOne(id);
  }

  update(id: string, data: UpdateCustomerDto) {
    return this.write.update(id, data);
  }

  remove(id: string) {
    return this.write.remove(id);
  }

  updateBalance(customerId: string, amount: number, entityManager?: EntityManager) {
    return this.write.updateBalance(customerId, amount, entityManager);
  }

  checkCreditAvailability(customerId: string, requestedAmount: number) {
    return this.read.checkCreditAvailability(customerId, requestedAmount);
  }

  getStatement(customerId: string) {
    return this.read.getStatement(customerId);
  }

  findAllBySeller(sellerId: string) {
    return this.read.findAllBySeller(sellerId);
  }
}
