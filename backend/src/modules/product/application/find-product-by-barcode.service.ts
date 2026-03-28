import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../domain/product.entity';

/**
 * FindProductByBarcodeService
 *
 * Use case: Find a product by its barcode.
 * Returns product with unit and category if found, otherwise null.
 *
 * @implements execute
 */
@Injectable()
export class FindProductByBarcodeService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  async execute(barcode: string): Promise<Product | null> {
    return this.productRepo.findOne({
      where: { barcode },
      relations: ['unit', 'category'],
    });
  }
}
