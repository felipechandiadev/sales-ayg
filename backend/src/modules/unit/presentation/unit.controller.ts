import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { UnitService } from '../application/unit.service';
import { CreateUnitDto } from '../application/dto/create-unit.dto';
import { UpdateUnitDto } from '../application/dto/update-unit.dto';

@Controller('units')
export class UnitController {
  constructor(private readonly svc: UnitService) {}

  @Post()
  async create(@Body() data: CreateUnitDto) {
    return {
      data: await this.svc.create(data),
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async findAll() {
    return {
      data: await this.svc.findAll(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('base')
  async findBase() {
    return {
      data: await this.svc.findBase(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('active')
  async findActive() {
    return {
      data: await this.svc.findActive(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      data: await this.svc.findOne(id),
      timestamp: new Date().toISOString(),
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: UpdateUnitDto) {
    return {
      data: await this.svc.update(id, data),
      timestamp: new Date().toISOString(),
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.svc.remove(id);
    return {
      data: { id, message: 'Unidad eliminada exitosamente' },
      timestamp: new Date().toISOString(),
    };
  }
}
