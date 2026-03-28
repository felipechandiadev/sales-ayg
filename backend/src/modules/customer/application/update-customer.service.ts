import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { UpdateCustomerDto } from './dto/update-customer.dto';

/**
 * UpdateCustomerService
 *
 * Use case: Update customer information.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(id: string, data: UpdateCustomerDto) {
    const customer = await this.customerRepo.findOne({
      where: { id },
      relations: ['person', 'assignedSeller'],
    });
    if (!customer) throw new BadRequestException('Customer not found');
    Object.assign(customer, data);
    return this.customerRepo.save(customer);
  }
}
