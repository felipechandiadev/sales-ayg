import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../domain/product.entity';

/**
 * GetProductByIdService
 *
 * Use case: Retrieve a product by its ID.
 * Throws NotFoundException if product not found.
 * Returns product with unit and category information.
 *
 * @implements execute
 */
@Injectable()
export class GetProductByIdService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  async execute(id: string): Promise<Product> {
    const product = await this.productRepo.findOne({
      where: { id },
      relations: ['unit', 'category'],
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }
}
