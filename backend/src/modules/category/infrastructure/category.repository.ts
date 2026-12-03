import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOneOptions } from 'typeorm';
import { Category } from '../domain/category.entity';

@Injectable()
export class CategoryRepository {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {}

  async findByName(name: string): Promise<Category | null> {
    return this.repo.findOne({ where: { name } });
  }

  async findParentCategories(): Promise<Category[]> {
    return this.repo.find({
      where: { parentId: IsNull() },
      order: { name: 'ASC' },
    });
  }

  async findChildCategories(parentId: string): Promise<Category[]> {
    return this.repo.find({
      where: { parentId },
      order: { name: 'ASC' },
    });
  }

  async findActive(): Promise<Category[]> {
    return this.repo.find({
      where: { isActive: true, deletedAt: IsNull() },
      order: { name: 'ASC' },
    });
  }

  async findWithChildren(id: string): Promise<Category | null> {
    return this.repo.findOne({
      where: { id },
      relations: ['parent', 'children', 'products'],
    });
  }

  create(category: Partial<Category>): Category {
    return this.repo.create(category);
  }

  async save(category: Category): Promise<Category> {
    return this.repo.save(category);
  }

  async findOne(options: FindOneOptions<Category>): Promise<Category | null> {
    return this.repo.findOne(options);
  }
}
