import { Injectable, NotFoundException } from '@nestjs/common';
import { RegionEnum } from '../../../shared/enums/regions.enum';
import { REGION_COMMUNES } from './regions.data';

/**
 * GetCommunesByRegionService
 *
 * Use case: Retrieve communes for a specific region.
 * Throws NotFoundException if region not found.
 *
 * @implements execute
 */
@Injectable()
export class GetCommunesByRegionService {
  execute(regionKey: string) {
    const name = (RegionEnum as Record<string, string>)[regionKey];
    if (!name) {
      throw new NotFoundException('Region not found');
    }
    const communes = (REGION_COMMUNES as Record<string, string[]>)[name];
    return communes || [];
  }
}
