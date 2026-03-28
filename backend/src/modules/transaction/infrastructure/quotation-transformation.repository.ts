import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuotationTransformation } from '../domain/quotation-transformation.entity';

@Injectable()
export class QuotationTransformationRepository {
    constructor(
        @InjectRepository(QuotationTransformation)
        private readonly repo: Repository<QuotationTransformation>,
    ) {}

    async findAll(): Promise<QuotationTransformation[]> {
        return this.repo.find();
    }

    async findByQuotationId(quotationId: string): Promise<QuotationTransformation | null> {
        return this.repo.findOne({
            where: { quotationId },
        });
    }

    async findByNewSaleId(newSaleId: string): Promise<QuotationTransformation | null> {
        return this.repo.findOne({
            where: { newSaleId },
        });
    }

    async create(data: Partial<QuotationTransformation>): Promise<QuotationTransformation> {
        const entity = this.repo.create(data);
        return this.repo.save(entity);
    }

    async save(entity: QuotationTransformation): Promise<QuotationTransformation> {
        return this.repo.save(entity);
    }
}
