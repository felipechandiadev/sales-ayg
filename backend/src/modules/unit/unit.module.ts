import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Unit } from './domain/unit.entity';
import { UnitService } from './application/unit.service';
import { UnitRepository } from './infrastructure/unit.repository';
import { UnitController } from './presentation/unit.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Unit])],
  controllers: [UnitController],
  providers: [UnitService, UnitRepository],
  exports: [UnitService, UnitRepository],
})
export class UnitModule {}
