import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Category } from '../domain/category.entity';
import { UpdateCategoryDto } from './dto/update-category.dto';

/**
 * UpdateCategoryService
 *
 * Use case: Update an existing product category.
 * Validates parent category change, prevents self-reference and duplicate names.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async execute(id: string, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    if (updateDto.parentId && updateDto.parentId !== category.parentId) {
      if (updateDto.parentId === id) {
        throw new BadRequestException(
          'Una categoría no puede ser padre de sí misma',
        );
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
        if (
          error.driverError?.code === 'ER_DUP_ENTRY' ||
          error.message.includes('Duplicate entry')
        ) {
          throw new ConflictException(
            `Ya existe una categoría con el nombre "${updateDto.name}"`,
          );
        }
      }
      throw error;
    }
  }
}
