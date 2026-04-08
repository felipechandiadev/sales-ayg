import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';

/**
 * GetCustomerByIdService
 *
 * Use case: Retrieve a customer by ID with person and seller relations.
 * Throws NotFoundException if customer not found.
 *
 * @implements execute
 */
@Injectable()
export class GetCustomerByIdService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(id: string): Promise<Customer> {
    const customer = await this.customerRepo.findOne({
      where: { id },
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'],
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }
}
