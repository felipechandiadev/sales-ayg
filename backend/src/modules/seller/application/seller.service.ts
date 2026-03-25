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

    return query.getMany();
  }

  async findOne(id: string): Promise<any> {
    const seller = await this.sellerRepository.findOne({
      where: { id },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${id} not found`);
    }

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
      commissionPercentage: seller.commissionPercentage,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        oldCommission: entry.oldCommission,
        newCommission: entry.newCommission,
        date: entry.date,
      })),
      bankAccounts: seller.user.person?.bankAccounts || [],
      createdAt: seller.createdAt,
      updatedAt: seller.updatedAt,
    };
  }
}