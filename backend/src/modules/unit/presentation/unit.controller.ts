import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { UnitService } from '../application/unit.service';
import { CreateUnitDto } from '../application/dto/create-unit.dto';
import { UpdateUnitDto } from '../application/dto/update-unit.dto';

@Controller('units')
export class UnitController {
  constructor(private readonly svc: UnitService) {}

  @Post()
  create(@Body() data: CreateUnitDto) {
    return this.svc.create(data);
  }

  @Get()
  findAll() {
    return this.svc.findAll();
  }

  @Get('base')
  findBase() {
    return this.svc.findBase();
  }

  @Get('active')
  findActive() {
    return this.svc.findActive();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdateUnitDto) {
    return this.svc.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
