import { Controller, Get, Param } from '@nestjs/common';
import { GetRegionsService } from '../application/get-regions.service';
import { GetCommunesByRegionService } from '../application/get-communes-by-region.service';

@Controller('regions')
export class RegionsController {
  constructor(
    private readonly getRegionsService: GetRegionsService,
    private readonly getCommunesByRegionService: GetCommunesByRegionService,
  ) {}

  @Get()
  listRegions() {
    return this.getRegionsService.execute();
  }

  @Get(':regionKey/communes')
  getCommunes(@Param('regionKey') regionKey: string) {
    return this.getCommunesByRegionService.execute(regionKey);
  }
}
