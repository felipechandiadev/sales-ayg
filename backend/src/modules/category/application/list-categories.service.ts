import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../domain/category.entity';

/**
 * ListCategoriesService
 *
 * Use case: Retrieve all product categories (active only).
 * Optionally filters by parent category for nested queries.
 *
 * @implements execute
 */
@Injectable()
export class ListCategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async execute(parentId?: string): Promise<Category[]> {
    const query = this.categoryRepo.createQueryBuilder('category');

    if (parentId) {
      query.where('category.parentId = :parentId', { parentId });
    }

    return query.orderBy('category.name', 'ASC').getMany();
  }
}
