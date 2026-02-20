import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';

@Injectable()
export class TransactionRepository {
    constructor(
        @InjectRepository(Transaction)
        private readonly repo: Repository<Transaction>,
    ) {}

    async findAll(): Promise<Transaction[]> {
        return this.repo.find({
            relations: ['customer', 'user', 'debtCommitments', 'ledgerEntries'],
        });
    }

    async findOne(id: string): Promise<Transaction | null> {
        return this.repo.findOne({
            where: { id },
            relations: ['customer', 'user', 'debtCommitments', 'ledgerEntries'],
        });
    }

    async create(data: Partial<Transaction>): Promise<Transaction> {
        const entity = this.repo.create(data);
        return this.repo.save(entity);
    }

    async save(entity: Transaction): Promise<Transaction> {
        return this.repo.save(entity);
    }
}
