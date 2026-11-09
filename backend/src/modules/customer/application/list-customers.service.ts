import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { resolveCustomerPagination } from './customer-list-pagination';

/**
 * ListCustomersService
 *
 * Use case: Retrieve all customers with optional search/pagination.
 *
 * @implements execute
 */
@Injectable()
export class ListCustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  /** Forma de arreglo (compatibilidad): limit/offset se aplican tal cual. */
  async execute(params?: Record<string, unknown>): Promise<Customer[]> {
    const qb = this.buildQuery(params);
    if (params?.limit) {
      const l = Number(params.limit);
      if (!isNaN(l)) qb.limit(l);
    }
    if (params?.offset) {
      const o = Number(params.offset);
      if (!isNaN(o)) qb.offset(o);
    }
    return qb.getMany();
  }

  /** Forma paginada para la tabla de clientes: { data, total, limit, offset }. Solo si paged=1. */
  async executePaged(params: Record<string, unknown>): Promise<{ data: Customer[]; total: number; limit: number; offset: number }> {
    const { limit, offset } = resolveCustomerPagination(params);
    const [data, total] = await this.buildQuery(params).skip(offset).take(limit).getManyAndCount();
    return { data, total, limit, offset };
  }

  private buildQuery(params?: Record<string, unknown>) {
    const qb = this.customerRepo
      .createQueryBuilder('customer')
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
      // Accept either sellerId (Seller.id) or userId (User.id)
      if (params.sellerId) {
        qb.andWhere('assignedSeller.id = :sellerId', {
          sellerId: String(params.sellerId),
        });
      }
      if (params.userId) {
        // Find customers assigned to the seller whose user.id matches userId
        qb.andWhere('seller_user.id = :userId', {
          userId: String(params.userId),
        });
      }
    }

    return qb;
  }
}
