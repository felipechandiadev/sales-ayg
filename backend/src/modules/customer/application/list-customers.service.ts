import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { resolveCustomerPagination } from './customer-list-pagination';
import { resolveCustomerOrder } from './customer-list-sort';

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

  /**
   * Forma de arreglo (compatibilidad). limit/offset van directos a SQL: todos los joins del listado son
   * 1:1 o muchos-a-uno, así que no multiplican filas. take/skip con un ORDER BY de expresión cruda falla en TypeORM.
   */
  async execute(params?: Record<string, unknown>): Promise<Customer[]> {
    const qb = this.buildQuery(params);
    const limit = Number(params?.limit);
    const offset = Number(params?.offset);
    if (params?.limit && Number.isFinite(limit)) qb.limit(limit);
    if (params?.offset && Number.isFinite(offset)) qb.offset(offset);
    return qb.getMany();
  }

  /** Forma paginada para la tabla de clientes: { data, total, limit, offset }. Solo si paged=1. */
  async executePaged(params: Record<string, unknown>): Promise<{ data: Customer[]; total: number; limit: number; offset: number }> {
    const { limit, offset } = resolveCustomerPagination(params);
    const total = await this.buildQuery(params).getCount();
    const data = await this.buildQuery(params).limit(limit).offset(offset).getMany();
    return { data, total, limit, offset };
  }

  private buildQuery(params?: Record<string, unknown>) {
    const order = resolveCustomerOrder(params);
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

    qb.addOrderBy(order.expression, order.direction).addOrderBy('customer.id', 'ASC');
    return qb;
  }
}
