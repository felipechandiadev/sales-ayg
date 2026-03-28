import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './domain/category.entity';
import { CreateCategoryService } from './application/create-category.service';
import { UpdateCategoryService } from './application/update-category.service';
import { DeleteCategoryService } from './application/delete-category.service';
import { ListCategoriesService } from './application/list-categories.service';
import { GetCategoryByIdService } from './application/get-category-by-id.service';
import { CategoryController } from './presentation/category.controller';

/**
 * CategoryModule
 *
 * Feature module for product category management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - CreateCategoryService
 * - UpdateCategoryService
 * - DeleteCategoryService
 * - ListCategoriesService
 * - GetCategoryByIdService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Category])],
  providers: [
    CreateCategoryService,
    UpdateCategoryService,
    DeleteCategoryService,
    ListCategoriesService,
    GetCategoryByIdService,
  ],
  controllers: [CategoryController],
  exports: [
    CreateCategoryService,
    UpdateCategoryService,
    DeleteCategoryService,
    ListCategoriesService,
    GetCategoryByIdService,
  ],
})
export class CategoryModule {}
