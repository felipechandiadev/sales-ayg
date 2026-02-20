import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ledger } from '../domain/ledger.entity';

@Injectable()
export class LedgerRepository {
    constructor(
        @InjectRepository(Ledger)
        private readonly repo: Repository<Ledger>,
    ) {}

    async findAll(): Promise<Ledger[]> {
        return this.repo.find({ relations: ['transaction'] });
    }

    async findOne(id: string): Promise<Ledger | null> {
        return this.repo.findOne({
            where: { id },
            relations: ['transaction'],
        });
    }

    async findByAccount(accountCode: string): Promise<Ledger[]> {
        return this.repo.find({
            where: { accountCode },
            relations: ['transaction'],
            order: { createdAt: 'ASC' },
        });
    }

    async findByCustomer(customerId: string): Promise<Ledger[]> {
        return this.repo.find({
            where: { customerId },
            relations: ['transaction'],
            order: { createdAt: 'ASC' },
        });
    }

    async create(data: Partial<Ledger>): Promise<Ledger> {
        const entity = this.repo.create(data);
        return this.repo.save(entity);
    }

    async save(entity: Ledger): Promise<Ledger> {
        return this.repo.save(entity);
    }
}
