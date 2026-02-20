import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, QueryFailedError } from 'typeorm';
import { Category } from '../domain/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async create(createDto: CreateCategoryDto): Promise<Category> {
    // Verify parent category exists if parentId is provided
    if (createDto.parentId) {
      const parentCategory = await this.categoryRepo.findOne({
        where: { id: createDto.parentId },
      });
      if (!parentCategory) {
        throw new NotFoundException('Categoría padre no encontrada');
      }
    }

    try {
      const category = this.categoryRepo.create(createDto);
      return await this.categoryRepo.save(category);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        if (error.driverError?.code === 'ER_DUP_ENTRY' || error.message.includes('Duplicate entry')) {
          throw new ConflictException(`Ya existe una categoría con el nombre "${createDto.name}"`);
        }
      }
      throw error;
    }
  }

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

  async update(id: string, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findById(id);

    // Verify parent category exists if parentId is provided
    if (updateDto.parentId && updateDto.parentId !== category.parentId) {
      // Prevent circular dependencies
      if (updateDto.parentId === id) {
        throw new BadRequestException('Una categoría no puede ser padre de sí misma');
      }

      const parentCategory = await this.categoryRepo.findOne({
        where: { id: updateDto.parentId },
      });
      if (!parentCategory) {
        throw new NotFoundException('Categoría padre no encontrada');
      }
    }

    try {
      Object.assign(category, updateDto);
      return await this.categoryRepo.save(category);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        if (error.driverError?.code === 'ER_DUP_ENTRY' || error.message.includes('Duplicate entry')) {
          throw new ConflictException(`Ya existe una categoría con el nombre "${updateDto.name}"`);
        }
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const category = await this.findById(id);

    // Soft delete
    await this.categoryRepo.softDelete(id);
  }

  async hardDelete(id: string): Promise<void> {
    const category = await this.findById(id);

    // Hard delete
    await this.categoryRepo.remove(category);
  }
}
