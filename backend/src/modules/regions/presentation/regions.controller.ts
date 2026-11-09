import { Controller, Get, Param } from '@nestjs/common';
import { GetRegionsService } from '../application/get-regions.service';
import { GetCommunesByRegionService } from '../application/get-communes-by-region.service';
import { Public } from '@shared/decorators/public.decorator';

@Controller('regions')
export class RegionsController {
  constructor(
    private readonly getRegionsService: GetRegionsService,
    private readonly getCommunesByRegionService: GetCommunesByRegionService,
  ) {}

  @Public()

  @Get()
  listRegions() {
    return this.getRegionsService.execute();
  }

  @Public()

  @Get(':regionKey/communes')
  getCommunes(@Param('regionKey') regionKey: string) {
    return this.getCommunesByRegionService.execute(regionKey);
  }
}
