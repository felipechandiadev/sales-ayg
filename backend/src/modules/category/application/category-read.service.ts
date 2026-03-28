import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../domain/category.entity';

@Injectable()
export class CategoryReadService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async findAll(includeInactive: boolean = false): Promise<Category[]> {
    const query = this.categoryRepo.createQueryBuilder('category')
      .leftJoinAndSelect('category.parent', 'parent')
      .leftJoinAndSelect('category.children', 'children');

    if (!includeInactive) {
      query.where('category.isActive = :isActive', { isActive: true });
    }

    return await query.getMany();
  }

  async findById(id: string): Promise<Category> {
    const category = await this.categoryRepo.findOne({
      where: { id },
      relations: ['parent', 'children', 'products'],
    });

    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    return category;
  }

  async search(query: string, includeInactive: boolean = false): Promise<Category[]> {
    const qb = this.categoryRepo.createQueryBuilder('category')
      .leftJoinAndSelect('category.parent', 'parent')
      .leftJoinAndSelect('category.children', 'children')
      .where('category.name ILIKE :query', { query: `%${query}%` })
      .orWhere('category.description ILIKE :query', { query: `%${query}%` });

    if (!includeInactive) {
      qb.andWhere('category.isActive = :isActive', { isActive: true });
    }

    return await qb.getMany();
  }
}
