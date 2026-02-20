import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from '../domain/customer.entity';

@Injectable()
export class CustomerRepository extends Repository<Customer> {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findAllBySeller(sellerId: string) {
    return this.repo.find({
      where: { assignedSeller: { id: sellerId } },
      relations: ['person', 'assignedSeller'],
    });
  }

  async findWithStatement(customerId: string) {
    return this.repo.findOne({
      where: { id: customerId },
      relations: ['person', 'assignedSeller'],
    });
  }
}
