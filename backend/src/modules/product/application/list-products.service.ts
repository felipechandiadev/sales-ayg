import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../domain/product.entity';

/**
 * ListProductsService
 *
 * Use case: Retrieve all products with relations.
 * Returns products with unit and category information.
 *
 * @implements execute
 */
@Injectable()
export class ListProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  async execute(): Promise<Product[]> {
    return this.productRepo.find({ relations: ['unit', 'category'] });
  }
}
