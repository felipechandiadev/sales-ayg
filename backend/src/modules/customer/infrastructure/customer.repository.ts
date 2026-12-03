import { Repository , FindOneOptions } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from '../domain/customer.entity';

@Injectable()
export class CustomerRepository {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
  ) {}

  async findAllBySeller(sellerId: string) {
    return this.repo.find({
      where: { assignedSeller: { id: sellerId } },
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'],
    });
  }

  async findWithStatement(customerId: string) {
    return this.repo.findOne({
      where: { id: customerId },
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'],
    });
  }

  create(customer: Partial<Customer>): Customer {
    return this.repo.create(customer);
  }

  async save(customer: Customer): Promise<Customer> {
    return this.repo.save(customer);
  }

  async findOne(options: FindOneOptions<Customer>): Promise<Customer | null> {
    return this.repo.findOne(options);
  }
}
