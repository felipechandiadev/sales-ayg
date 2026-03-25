import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../domain/category.entity';

@Injectable()
export class CategoryRepository extends Repository<Category> {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByName(name: string): Promise<Category | null> {
    return this.repo.findOne({ where: { name } });
  }

  async findParentCategories(): Promise<Category[]> {
    return this.repo.find({
      where: { parentId: null as any },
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
      where: { isActive: true, deletedAt: null as any },
      order: { name: 'ASC' },
    });
  }

  async findWithChildren(id: string): Promise<Category | null> {
    return this.repo.findOne({
      where: { id },
      relations: ['parent', 'children', 'products'],
    });
  }
}
