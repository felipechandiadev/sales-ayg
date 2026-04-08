import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';

@Injectable()
export class CustomerReadService {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
  ) {}

  async findAll(params?: Record<string, any>) {
    const qb = this.repo.createQueryBuilder('customer')
      .leftJoinAndSelect('customer.person', 'person')
      .leftJoinAndSelect('customer.assignedSeller', 'assignedSeller')
      .leftJoinAndSelect('assignedSeller.user', 'seller_user')
      .leftJoinAndSelect('seller_user.person', 'seller_person');

    if (params) {
      if (params.search) {
        const s = `%${String(params.search).toLowerCase()}%`;
        qb.andWhere(
          '(LOWER(person.firstName) LIKE :s OR LOWER(person.lastName) LIKE :s OR LOWER(person.businessName) LIKE :s OR LOWER(person.documentNumber) LIKE :s)',
          { s },
        );
      }
      if (params.sellerId) {
        qb.andWhere('assignedSeller.id = :sellerId', { sellerId: String(params.sellerId) });
      }
      if (params.limit) {
        const l = Number(params.limit);
        if (!isNaN(l)) qb.limit(l);
      }
      if (params.offset) {
        const o = Number(params.offset);
        if (!isNaN(o)) qb.offset(o);
      }
    }

    return qb.getMany();
  }

  async findOne(id: string) {
    const customer = await this.repo.findOne({ 
      where: { id }, 
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'] 
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async findAllBySeller(sellerId: string) {
    return this.repo.find({ 
      where: { assignedSeller: { id: sellerId } }, 
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'] 
    });
  }

  async getStatement(customerId: string) {
    const customer = await this.findOne(customerId);
    const availableCredit = Number(customer.creditLimit) - Number(customer.currentBalance);

    return {
      personData: customer.person,
      creditLimit: customer.creditLimit,
      currentBalance: customer.currentBalance,
      availableCredit,
      paymentTermsDays: customer.paymentTermsDays,
      assignedSeller: customer.assignedSeller,
    };
  }

  async checkCreditAvailability(customerId: string, requestedAmount: number): Promise<boolean> {
    const customer = await this.findOne(customerId);
    const projectedBalance = Number(customer.currentBalance) + requestedAmount;
    return projectedBalance <= Number(customer.creditLimit);
  }
}
