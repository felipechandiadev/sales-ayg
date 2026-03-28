import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Category } from '../domain/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryWriteService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async create(createDto: CreateCategoryDto): Promise<Category> {
    if (createDto.parentId) {
      const parentCategory = await this.categoryRepo.findOne({ where: { id: createDto.parentId } });
      if (!parentCategory) throw new NotFoundException('Categoría padre no encontrada');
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

  async update(id: string, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) throw new NotFoundException('Categoría no encontrada');

    if (updateDto.parentId && updateDto.parentId !== category.parentId) {
      if (updateDto.parentId === id) {
        throw new BadRequestException('Una categoría no puede ser padre de sí misma');
      }

      const parentCategory = await this.categoryRepo.findOne({ where: { id: updateDto.parentId } });
      if (!parentCategory) throw new NotFoundException('Categoría padre no encontrada');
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
    await this.categoryRepo.softDelete(id);
  }

  async hardDelete(id: string): Promise<void> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    await this.categoryRepo.remove(category);
  }
}
