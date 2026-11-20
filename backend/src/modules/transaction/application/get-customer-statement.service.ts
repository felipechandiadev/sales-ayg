import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { AccountCodes } from '@shared/constants/account-codes';

/**
 * Use Case: Get customer statement/account statement
 * Responsible for retrieving customer's ledger movements and balance
 */
@Injectable()
export class GetCustomerStatementService {
  constructor(
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(customerId: string) {
    const customer = await this.customerRepo.findOne({ where: { id: customerId } });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const ledgerEntries = await this.ledgerRepo.find({
      where: {
        accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
        customerId,
      },
      relations: ['transaction'],
      order: { createdAt: 'ASC' },
    });

    let runningBalance = 0;
    const movements = ledgerEntries.map((entry) => {
      runningBalance += entry.debit - entry.credit;
      return {
        date: entry.createdAt,
        // Los asientos de cuenta corriente siempre nacen de una transacción; el respaldo cubre solo datos antiguos.
        documentNumber: entry.transaction?.documentNumber ?? '',
        type: entry.transaction?.type,
        debit: entry.debit,
        credit: entry.credit,
        balance: runningBalance,
      };
    });

    return {
      customer,
      balance: runningBalance,
      movements,
    };
  }
}
