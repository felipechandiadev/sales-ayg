import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../domain/product.entity';

@Injectable()
export class ProductReadService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
    ) {}

    async findAll(): Promise<Product[]> {
        return this.productRepo.find({ relations: ['unit', 'category'] });
    }

    async findByBarcode(barcode: string): Promise<Product | null> {
        return this.productRepo.findOne({
            where: { barcode, active: true },
            relations: ['unit', 'category'],
        });
    }

    async findOne(id: string): Promise<Product> {
        const product = await this.productRepo.findOne({
            where: { id },
            relations: ['unit', 'category'],
        });
        if (!product) {
            throw new NotFoundException('Producto no encontrado');
        }
        return product;
    }
}
