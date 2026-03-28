import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../domain/category.entity';

/**
 * DeleteCategoryService
 *
 * Use case: Delete a product category (soft delete).
 * Throws NotFoundException if category not found.
 *
 * @implements execute
 */
@Injectable()
export class DeleteCategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async execute(id: string): Promise<void> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    await this.categoryRepo.softDelete(id);
  }
}
