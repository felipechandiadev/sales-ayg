import { Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { DataSource } from 'typeorm';

/**
 * GetSellerByIdService
 *
 * Use case: Retrieve detailed seller information by ID.
 * Includes personal data, commission history, assigned customers, and bank accounts.
 * Enriches assigned customers with relationship information.
 *
 * @implements execute
 */
@Injectable()
export class GetSellerByIdService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly dataSource: DataSource,
  ) {}

  async execute(id: string): Promise<any> {
    const seller = await this.sellerRepository.findOne({
      where: { id },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${id} not found`);
    }

    const customers = await this.dataSource.getRepository('Customer').find({
      where: { assignedSeller: { id: seller.user.id } },
      relations: ['person'],
    });

    const assignedCustomers = customers.map((c: any) => ({
      id: c.id,
      name: c.person?.businessName || `${c.person?.firstName || ''} ${c.person?.lastName || ''}`.trim() || 'N/A',
      totalSales: 0,
      lastSaleDate: null,
    }));

    return {
      id: seller.id,
      person: {
        firstName: seller.user.person?.firstName || '',
        lastName: seller.user.person?.lastName || '',
        businessName: seller.user.person?.businessName || '',
        documentType: seller.user.person?.documentType,
        documentNumber: seller.user.person?.documentNumber,
        email: seller.user.person?.email || seller.user.mail,
        phoneNumber: seller.user.person?.phone,
        region: seller.user.person?.region,
        commune: seller.user.person?.commune,
        address: seller.user.person?.address,
      },
      userName: seller.user.userName,
      commissionType: seller.commissionType || 'SALES',
      commissionPercentage: Number(seller.commissionPercentage) || 0,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        oldCommission: Number(entry.oldCommission) || 0,
        newCommission: Number(entry.newCommission) || 0,
        oldCommissionType: entry.oldCommissionType,
        newCommissionType: entry.newCommissionType,
        date: entry.date,
      })),
      bankAccounts: seller.user.person?.bankAccounts || [],
      assignedCustomers,
      monthlyVentas: 0, // TODO: Calcular desde transacciones del mes
      monthlyCollected: 0, // TODO: Calcular desde pagos del mes
      monthlySalesCount: 0, // TODO: Calcular número de transacciones del mes
      createdAt: seller.createdAt,
      updatedAt: seller.updatedAt,
    };
  }
}
