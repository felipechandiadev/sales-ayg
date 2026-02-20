import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';

@Injectable()
export class DebtCommitmentRepository {
    constructor(
        @InjectRepository(DebtCommitment)
        private readonly repo: Repository<DebtCommitment>,
    ) {}

    async findAll(): Promise<DebtCommitment[]> {
        return this.repo.find({ relations: ['transaction'] });
    }

    async findOne(id: string): Promise<DebtCommitment | null> {
        return this.repo.findOne({
            where: { id },
            relations: ['transaction'],
        });
    }

    async create(data: Partial<DebtCommitment>): Promise<DebtCommitment> {
        const entity = this.repo.create(data);
        return this.repo.save(entity);
    }

    async save(entity: DebtCommitment): Promise<DebtCommitment> {
        return this.repo.save(entity);
    }
}
