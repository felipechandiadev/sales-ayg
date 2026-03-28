import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Unit } from './domain/unit.entity';
import { CreateUnitService } from './application/create-unit.service';
import { ListUnitsService } from './application/list-units.service';
import { ListBaseUnitsService } from './application/list-base-units.service';
import { ListActiveUnitsService } from './application/list-active-units.service';
import { GetUnitByIdService } from './application/get-unit-by-id.service';
import { UpdateUnitService } from './application/update-unit.service';
import { DeleteUnitService } from './application/delete-unit.service';
import { UnitController } from './presentation/unit.controller';

/**
 * UnitModule
 *
 * Feature module for measurement unit management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - CreateUnitService
 * - ListUnitsService
 * - ListBaseUnitsService
 * - ListActiveUnitsService
 * - GetUnitByIdService
 * - UpdateUnitService
 * - DeleteUnitService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Unit])],
  controllers: [UnitController],
  providers: [
    CreateUnitService,
    ListUnitsService,
    ListBaseUnitsService,
    ListActiveUnitsService,
    GetUnitByIdService,
    UpdateUnitService,
    DeleteUnitService,
  ],
  exports: [
    CreateUnitService,
    ListUnitsService,
    ListBaseUnitsService,
    ListActiveUnitsService,
    GetUnitByIdService,
    UpdateUnitService,
    DeleteUnitService,
  ],
})
export class UnitModule {}
