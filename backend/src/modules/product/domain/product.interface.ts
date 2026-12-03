import { DeepPartial, FindOneOptions } from 'typeorm';
import { Product } from './product.entity';

export interface IProductRepository {
    create(data: DeepPartial<Product>): Product;
    save(entity: Product): Promise<Product>;
    find(): Promise<Product[]>;
    findOne(options: FindOneOptions<Product>): Promise<Product | null>;
    update(id: string, data: DeepPartial<Product>): Promise<unknown>;
    softDelete(id: string): Promise<unknown>;
}
