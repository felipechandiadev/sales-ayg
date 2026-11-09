import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { UserRole } from '@modules/user/domain/user.entity';
import { Transaction } from '@modules/transaction/domain/transaction.entity';
import { Customer } from '@modules/customer/domain/customer.entity';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Entity types that belong to a sale order or a confirmed sale. */
const SALE_ENTITY_TYPES = new Set(['sale_order', 'sale-order', 'sale']);

/**
 * Who may read or upload media, by the entity it is attached to.
 *
 * Media rows have no uploader column, so ownership is resolved through the
 * attached entity:
 * - product images: any authenticated user can read; only ADMIN can upload.
 * - sale orders and sales: the transaction's creator, or the seller assigned
 *   to the customer while the upload is still keyed by the customer.
 * - anything else: ADMIN only, until the entity can be resolved.
 */
@Injectable()
export class MediaAccessService {
  constructor(private readonly dataSource: DataSource) {}

  async canRead(entityType: string, entityId: string, user: AuthContext): Promise<boolean> {
    if (user.role === UserRole.ADMIN) return true;
    if (entityType === 'product') return true;
    if (!UUID.test(entityId) || !SALE_ENTITY_TYPES.has(entityType)) return false;

    const transaction = await this.dataSource.getRepository(Transaction).findOne({ where: { id: entityId } });
    if (transaction) return transaction.userId === user.userId;
    return this.isCustomerAssignedTo(entityId, user.userId);
  }

  async canUpload(entityType: string, entityId: string, user: AuthContext): Promise<boolean> {
    if (user.role === UserRole.ADMIN) return true;
    if (entityType === 'product') return false;
    return this.canRead(entityType, entityId, user);
  }

  async assertCanRead(entityType: string, entityId: string, user: AuthContext): Promise<void> {
    if (!(await this.canRead(entityType, entityId, user))) {
      throw new NotFoundException('Archivo no encontrado');
    }
  }

  async assertCanUpload(entityType: string, entityId: string, user: AuthContext): Promise<void> {
    if (!(await this.canUpload(entityType, entityId, user))) {
      throw new NotFoundException('Entidad no encontrada');
    }
  }

  private async isCustomerAssignedTo(customerId: string, userId: string): Promise<boolean> {
    const customer = await this.dataSource.getRepository(Customer).findOne({
      where: { id: customerId },
      relations: ['assignedSeller', 'assignedSeller.user'],
    });
    return customer?.assignedSeller?.user?.id === userId;
  }
}
