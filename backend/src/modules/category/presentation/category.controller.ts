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
import { CategoryService } from '../application/category.service';
import { CreateCategoryDto } from '../application/dto/create-category.dto';
import { UpdateCategoryDto } from '../application/dto/update-category.dto';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return {
      data: await this.categoryService.create(createCategoryDto),
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async findAll(@Query('includeInactive') includeInactive: boolean = false) {
    return {
      data: await this.categoryService.findAll(includeInactive),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('search')
  async search(@Query('q') query: string) {
    if (!query || query.trim().length === 0) {
      return {
        data: await this.categoryService.findAll(),
        timestamp: new Date().toISOString(),
      };
    }

    return {
      data: await this.categoryService.search(query),
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      data: await this.categoryService.findById(id),
      timestamp: new Date().toISOString(),
    };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return {
      data: await this.categoryService.update(id, updateCategoryDto),
      timestamp: new Date().toISOString(),
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string) {
    await this.categoryService.remove(id);
    return {
      data: { id, message: 'Categoría eliminada exitosamente' },
      timestamp: new Date().toISOString(),
    };
  }
}
