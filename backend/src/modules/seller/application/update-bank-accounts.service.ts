import type { PersonBankAccount } from '@modules/person/domain/person.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { DataSource } from 'typeorm';

/**
 * UpdateBankAccountsService
 *
 * Use case: Update bank account information for a seller.
 * Updates person's bank account records through the user relationship.
 *
 * @implements execute
 */
@Injectable()
export class UpdateBankAccountsService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly dataSource: DataSource,
  ) {}

  async execute(sellerId: string, bankAccounts: PersonBankAccount[]): Promise<unknown> {
    const seller = await this.sellerRepository.findOne({
      where: { id: sellerId },
      relations: ['user', 'user.person'],
    });

    if (!seller) throw new NotFoundException(`Seller with ID ${sellerId} not found`);
    if (!seller.user.person) throw new NotFoundException(`Person not found for seller ${sellerId}`);

    seller.user.person.bankAccounts = bankAccounts;
    await this.dataSource.getRepository('Person').save(seller.user.person);

    return { id: seller.id, bankAccounts };
  }
}
