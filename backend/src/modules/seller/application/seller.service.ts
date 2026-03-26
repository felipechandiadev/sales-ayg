import { Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';
import { User } from '../../user/domain/user.entity';
import { DataSource } from 'typeorm';

@Injectable()
export class SellerService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly dataSource: DataSource,
  ) {}

  async createSeller(user: User): Promise<Seller> {
    const seller = this.sellerRepository.create({
      user,
      commissionPercentage: 0,
      commissionHistory: [],
    });
    return this.sellerRepository.save(seller);
  }

  async updateCommission(sellerId: string, newCommission: number): Promise<Seller> {
    const seller = await this.sellerRepository.findOneBy({ id: sellerId });
    if (!seller) {
      throw new Error('Seller not found');
    }
    seller.commissionHistory = seller.commissionHistory || [];
    seller.commissionHistory.push({
      date: new Date().toISOString(),
      oldCommission: seller.commissionPercentage,
      newCommission,
    });
    seller.commissionPercentage = newCommission;
    return this.sellerRepository.save(seller);
  }

  async findAll(limit?: number, offset?: number): Promise<Seller[]> {
    const query = this.sellerRepository.createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user')
      .leftJoinAndSelect('user.person', 'person');

    if (limit) {
      query.take(limit);
    }

    if (offset) {
      query.skip(offset);
    }

    const sellers = await query.getMany();

    // Convert decimal commissionPercentage and history values to numbers
    return sellers.map(seller => ({
      ...seller,
      commissionPercentage: Number(seller.commissionPercentage) || 0,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        ...entry,
        oldCommission: Number(entry.oldCommission) || 0,
        newCommission: Number(entry.newCommission) || 0,
      })),
    }));
  }

  async findOne(id: string): Promise<any> {
    const seller = await this.sellerRepository.findOne({
      where: { id },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${id} not found`);
    }

    // Get assigned customers
    const customers = await this.dataSource.getRepository('Customer').find({
      where: { assignedSeller: { id: seller.user.id } },
      relations: ['person'],
    });

    const assignedCustomers = customers.map((c: any) => ({
      id: c.id,
      name: c.person?.businessName || `${c.person?.firstName || ''} ${c.person?.lastName || ''}`.trim() || 'N/A',
      totalSales: 0, // This would need to come from transaction data
      lastSaleDate: null,
    }));

    // Return seller details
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
      commissionPercentage: Number(seller.commissionPercentage) || 0,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        oldCommission: Number(entry.oldCommission) || 0,
        newCommission: Number(entry.newCommission) || 0,
        date: entry.date,
      })),
      bankAccounts: seller.user.person?.bankAccounts || [],
      assignedCustomers, // ← Agregar clientes asignados
      createdAt: seller.createdAt,
      updatedAt: seller.updatedAt,
    };
  }

  async updateBankAccounts(sellerId: string, bankAccounts: any[]): Promise<any> {
    const seller = await this.sellerRepository.findOne({
      where: { id: sellerId },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${sellerId} not found`);
    }

    if (!seller.user.person) {
      throw new NotFoundException(`Person not found for seller ${sellerId}`);
    }

    // Update the person's bank accounts
    seller.user.person.bankAccounts = bankAccounts;
    await this.dataSource.getRepository('Person').save(seller.user.person);

    // Return updated seller with bank accounts
    return {
      id: seller.id,
      bankAccounts: bankAccounts,
    };
  }
}