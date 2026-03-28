import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Category } from '../domain/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';

/**
 * CreateCategoryService
 *
 * Use case: Create a new product category.
 * Validates parent category if provided, prevents duplicate names.
 *
 * @implements execute
 */
@Injectable()
export class CreateCategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async execute(createDto: CreateCategoryDto): Promise<Category> {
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
        if (
          error.driverError?.code === 'ER_DUP_ENTRY' ||
          error.message.includes('Duplicate entry')
        ) {
          throw new ConflictException(
            `Ya existe una categoría con el nombre "${createDto.name}"`,
          );
        }
      }
      throw error;
    }
  }
}
