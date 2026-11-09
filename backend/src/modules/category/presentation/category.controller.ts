import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CreateCategoryService } from '../application/create-category.service';
import { UpdateCategoryService } from '../application/update-category.service';
import { DeleteCategoryService } from '../application/delete-category.service';
import { ListCategoriesService } from '../application/list-categories.service';
import { GetCategoryByIdService } from '../application/get-category-by-id.service';
import { CreateCategoryDto } from '../application/dto/create-category.dto';
import { UpdateCategoryDto } from '../application/dto/update-category.dto';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('categories')
export class CategoryController {
  constructor(
    private readonly createCategoryService: CreateCategoryService,
    private readonly updateCategoryService: UpdateCategoryService,
    private readonly deleteCategoryService: DeleteCategoryService,
    private readonly listCategoriesService: ListCategoriesService,
    private readonly getCategoryByIdService: GetCategoryByIdService,
  ) {}

  @Roles(UserRole.ADMIN)

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return {
      data: await this.createCategoryService.execute(createCategoryDto),
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async findAll() {
    return {
      data: await this.listCategoriesService.execute(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      data: await this.getCategoryByIdService.execute(id),
      timestamp: new Date().toISOString(),
    };
  }

  @Roles(UserRole.ADMIN)

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return {
      data: await this.updateCategoryService.execute(id, updateCategoryDto),
      timestamp: new Date().toISOString(),
    };
  }

  @Roles(UserRole.ADMIN)

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string) {
    await this.deleteCategoryService.execute(id);
    return {
      data: { id, message: 'Categoría eliminada exitosamente' },
      timestamp: new Date().toISOString(),
    };
  }
}
