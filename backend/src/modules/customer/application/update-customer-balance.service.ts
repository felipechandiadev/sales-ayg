import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Customer } from '../domain/customer.entity';

/**
 * UpdateCustomerBalanceService
 *
 * Use case: Update customer current balance (for payments/sales).
 * Used internally by transaction/payment services.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCustomerBalanceService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(
    customerId: string,
    amount: number,
    entityManager?: EntityManager,
  ) {
    const manager = entityManager || this.customerRepo.manager;

    const customer = await manager.findOne(Customer, {
      where: { id: customerId },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    customer.currentBalance = Number(customer.currentBalance) + amount;
    return manager.save(customer);
  }
}
