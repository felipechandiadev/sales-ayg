import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CreateUnitService } from '../application/create-unit.service';
import { ListUnitsService } from '../application/list-units.service';
import { ListBaseUnitsService } from '../application/list-base-units.service';
import { ListActiveUnitsService } from '../application/list-active-units.service';
import { GetUnitByIdService } from '../application/get-unit-by-id.service';
import { UpdateUnitService } from '../application/update-unit.service';
import { DeleteUnitService } from '../application/delete-unit.service';
import { CreateUnitDto } from '../application/dto/create-unit.dto';
import { UpdateUnitDto } from '../application/dto/update-unit.dto';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('units')
export class UnitController {
  constructor(
    private readonly createUnitService: CreateUnitService,
    private readonly listUnitsService: ListUnitsService,
    private readonly listBaseUnitsService: ListBaseUnitsService,
    private readonly listActiveUnitsService: ListActiveUnitsService,
    private readonly getUnitByIdService: GetUnitByIdService,
    private readonly updateUnitService: UpdateUnitService,
    private readonly deleteUnitService: DeleteUnitService,
  ) {}

  @Roles(UserRole.ADMIN)

  @Post()
  async create(@Body() data: CreateUnitDto) {
    return {
      data: await this.createUnitService.execute(data),
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async findAll() {
    return {
      data: await this.listUnitsService.execute(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('base')
  async findBase() {
    return {
      data: await this.listBaseUnitsService.execute(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('active')
  async findActive() {
    return {
      data: await this.listActiveUnitsService.execute(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      data: await this.getUnitByIdService.execute(id),
      timestamp: new Date().toISOString(),
    };
  }

  @Roles(UserRole.ADMIN)

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: UpdateUnitDto) {
    return {
      data: await this.updateUnitService.execute(id, data),
      timestamp: new Date().toISOString(),
    };
  }

  @Roles(UserRole.ADMIN)

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.deleteUnitService.execute(id);
    return {
      data: { id, message: 'Unidad eliminada exitosamente' },
      timestamp: new Date().toISOString(),
    };
  }
}
