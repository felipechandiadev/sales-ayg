import { Controller, Get, Param } from '@nestjs/common';
import { RegionsService } from '../application/regions.service';

@Controller('regions')
export class RegionsController {
  constructor(private readonly svc: RegionsService) {}

  @Get()
  listRegions() {
    return this.svc.getRegions();
  }

  @Get(':regionKey/communes')
  getCommunes(@Param('regionKey') regionKey: string) {
    return this.svc.getCommunesByRegionKey(regionKey);
  }
}
