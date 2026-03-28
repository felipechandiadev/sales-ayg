import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';

/**
 * DeleteCustomerService
 *
 * Use case: Delete a customer by ID.
 *
 * @implements execute
 */
@Injectable()
export class DeleteCustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(id: string): Promise<void> {
    const result = await this.customerRepo.delete(id);
    if (result.affected === 0) {
      throw new BadRequestException('Customer not found');
    }
  }
}
