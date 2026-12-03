import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository , FindOneOptions } from 'typeorm';
import { Product } from '../domain/product.entity';

@Injectable()
export class ProductRepository {
    constructor(
        @InjectRepository(Product)
        private readonly repo: Repository<Product>,
    ) {}

    create(data: Partial<Product>): Product {
        return this.repo.create(data);
    }

    save(entity: Product): Promise<Product> {
        return this.repo.save(entity);
    }

    find(): Promise<Product[]> {
        return this.repo.find({ relations: ['unit'] });
    }

    findOne(options: FindOneOptions<Product>): Promise<Product | null> {
        return this.repo.findOne(options);
    }

    async update(id: string, data: Partial<Product>): Promise<Product> {
        const existing = await this.repo.findOne({ where: { id } });
        if (existing) {
            Object.assign(existing, data);
            return this.repo.save(existing);
        }
        throw new Error('Product not found');
    }

    softDelete(id: string): Promise<unknown> {
        return this.repo.softDelete(id);
    }

    remove(entity: Product): Promise<Product> {
        return this.repo.remove(entity);
    }
}
