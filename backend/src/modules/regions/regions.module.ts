import { Module } from '@nestjs/common';
import { GetRegionsService } from './application/get-regions.service';
import { GetCommunesByRegionService } from './application/get-communes-by-region.service';
import { RegionsController } from './presentation/regions.controller';

/**
 * RegionsModule
 *
 * Feature module for region/commune management (read-only).
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - GetRegionsService
 * - GetCommunesByRegionService
 */
@Module({
  providers: [GetRegionsService, GetCommunesByRegionService],
  controllers: [RegionsController],
  exports: [GetRegionsService, GetCommunesByRegionService],
})
export class RegionsModule {}
