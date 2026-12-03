import { Injectable, NotFoundException } from '@nestjs/common';
import { RegionEnum } from '../../../shared/enums/regions.enum';
import { REGION_COMMUNES } from './regions.data';

@Injectable()
export class RegionsService {
  getRegions() {
    return Object.entries(RegionEnum).map(([key, name]) => ({ key, name }));
  }

  getCommunesByRegionKey(regionKey: string) {
    const name = (RegionEnum as Record<string, string>)[regionKey];
    if (!name) throw new NotFoundException('Region not found');
    const communes = (REGION_COMMUNES as Record<string, string[]>)[name];
    if (!communes) return [];
    return communes;
  }
}
