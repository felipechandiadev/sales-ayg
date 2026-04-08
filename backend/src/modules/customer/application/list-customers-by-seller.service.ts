import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';

@Injectable()
export class ListCustomersBySellerService {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
  ) {}

  async execute(sellerId: string) {
    return this.repo.find({
      where: { assignedSeller: { id: sellerId } },
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'],
    });
  }
}
